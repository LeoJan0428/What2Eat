import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_AUDIO_PREFERENCES,
  normalizeAudioPreferences,
} from '../audio';
import { YUNTECH_CENTER } from '../engine/geo';
import type { RestaurantCardDTO } from '../types/restaurant.dto';
import type {
  FavoriteStampRecord,
  RecentVisitRecord,
  UserPrefsPersistedState,
  UserPrefsStore,
} from './types';

export const RECENT_VISIT_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
export const STAMP_MILESTONE_TARGET = 5;

export function pruneRecentVisits(
  visits: readonly RecentVisitRecord[],
  now: number = Date.now(),
): RecentVisitRecord[] {
  return visits.filter((item) => now - item.visitedAt <= RECENT_VISIT_WINDOW_MS);
}

export function computeNextFavoriteStamp(
  existing: FavoriteStampRecord | undefined,
  restaurant: RestaurantCardDTO,
  now: number = Date.now(),
): FavoriteStampRecord {
  if (!existing) {
    return {
      restaurant,
      selectedCount: 1,
      favorited: false,
      lastSelectedAt: now,
    };
  }
  return {
    restaurant,
    selectedCount: existing.selectedCount + 1,
    favorited: existing.favorited,
    lastSelectedAt: now,
  };
}

export function isStampUnlocked(selectedCount: number): boolean {
  return selectedCount >= STAMP_MILESTONE_TARGET;
}

export function buildInitialUserPrefs(): UserPrefsPersistedState {
  return {
    savedOrigin: YUNTECH_CENTER,
    travelMode: 'walk',
    recentVisits: [],
    blockedRestaurants: [],
    favoriteStamps: {},
    audioPreferences: DEFAULT_AUDIO_PREFERENCES,
  };
}

export const useUserPrefsStore = create<UserPrefsStore>()(
  persist(
    (set, get) => ({
      ...buildInitialUserPrefs(),

      setSavedOrigin: (origin) => set({ savedOrigin: origin }),

      setTravelMode: (mode) => set({ travelMode: mode }),

      recordSelection: (restaurant, now = Date.now()) =>
        set((state) => {
          const filteredVisits = pruneRecentVisits(state.recentVisits, now).filter(
            (item) => item.restaurantId !== restaurant.id,
          );
          const nextVisits: RecentVisitRecord[] = [
            { restaurantId: restaurant.id, visitedAt: now },
            ...filteredVisits,
          ];
          const nextStamp = computeNextFavoriteStamp(
            state.favoriteStamps[restaurant.id],
            restaurant,
            now,
          );

          return {
            recentVisits: nextVisits,
            favoriteStamps: {
              ...state.favoriteStamps,
              [restaurant.id]: nextStamp,
            },
          };
        }),

      revertSelection: (restaurantId) =>
        set((state) => {
          const nextVisits = state.recentVisits.filter(
            (item) => item.restaurantId !== restaurantId,
          );
          const existing = state.favoriteStamps[restaurantId];
          if (!existing) {
            return { recentVisits: nextVisits };
          }
          const nextCount = Math.max(0, existing.selectedCount - 1);
          const nextStamps = { ...state.favoriteStamps };
          if (nextCount === 0 && !existing.favorited) {
            delete nextStamps[restaurantId];
          } else {
            nextStamps[restaurantId] = {
              ...existing,
              selectedCount: nextCount,
            };
          }
          return {
            recentVisits: nextVisits,
            favoriteStamps: nextStamps,
          };
        }),

      toggleFavorite: (restaurant, now = Date.now()) =>
        set((state) => {
          const existing = state.favoriteStamps[restaurant.id];
          const nextRecord: FavoriteStampRecord = existing
            ? {
                ...existing,
                restaurant,
                favorited: !existing.favorited,
              }
            : {
                restaurant,
                selectedCount: 0,
                favorited: true,
                lastSelectedAt: now,
              };
          return {
            favoriteStamps: {
              ...state.favoriteStamps,
              [restaurant.id]: nextRecord,
            },
          };
        }),

      blockRestaurant: (restaurant, now = Date.now()) =>
        set((state) => {
          const alreadyBlocked = state.blockedRestaurants.some(
            (item) => item.id === restaurant.id,
          );
          const existingStamp = state.favoriteStamps[restaurant.id];
          const nextStamps =
            existingStamp && existingStamp.favorited
              ? {
                  ...state.favoriteStamps,
                  [restaurant.id]: { ...existingStamp, favorited: false },
                }
              : state.favoriteStamps;

          if (alreadyBlocked) {
            return { favoriteStamps: nextStamps };
          }
          return {
            blockedRestaurants: [
              { id: restaurant.id, name: restaurant.name, blockedAt: now },
              ...state.blockedRestaurants,
            ],
            favoriteStamps: nextStamps,
          };
        }),

      unblockRestaurant: (restaurantId) =>
        set((state) => ({
          blockedRestaurants: state.blockedRestaurants.filter(
            (item) => item.id !== restaurantId,
          ),
        })),

      getRecentRestaurantIds: (now = Date.now()) =>
        pruneRecentVisits(get().recentVisits, now).map(
          (item) => item.restaurantId,
        ),

      getBlockedIds: () => get().blockedRestaurants.map((item) => item.id),

      updateAudioPreferences: (patch) =>
        set((state) => ({
          audioPreferences: normalizeAudioPreferences({
            ...state.audioPreferences,
            ...patch,
          }),
        })),
    }),
    {
      name: 'what2eat-user-prefs-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        savedOrigin: state.savedOrigin,
        travelMode: state.travelMode,
        recentVisits: state.recentVisits,
        blockedRestaurants: state.blockedRestaurants,
        favoriteStamps: state.favoriteStamps,
        audioPreferences: state.audioPreferences,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<UserPrefsPersistedState> | undefined;
        return {
          ...currentState,
          ...persisted,
          audioPreferences: normalizeAudioPreferences(persisted?.audioPreferences),
        };
      },
    },
  ),
);
