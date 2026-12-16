import type { AudioPreferences } from '../audio';
import type {
  GeoPoint,
  RestaurantCardDTO,
  TravelMode,
} from '../types/restaurant.dto';

export interface RecentVisitRecord {
  restaurantId: string;
  visitedAt: number;
}

export interface FavoriteStampRecord {
  restaurant: RestaurantCardDTO;
  selectedCount: number;
  favorited: boolean;
  lastSelectedAt: number;
}

export interface BlockedRestaurantRecord {
  id: string;
  name: string;
  blockedAt: number;
}

export interface UserPrefsPersistedState {
  savedOrigin: GeoPoint;
  travelMode: TravelMode;
  recentVisits: RecentVisitRecord[];
  blockedRestaurants: BlockedRestaurantRecord[];
  favoriteStamps: Record<string, FavoriteStampRecord>;
  audioPreferences: AudioPreferences;
}

export interface UserPrefsActions {
  setSavedOrigin: (origin: GeoPoint) => void;
  setTravelMode: (mode: TravelMode) => void;
  recordSelection: (restaurant: RestaurantCardDTO, now?: number) => void;
  revertSelection: (restaurantId: string) => void;
  toggleFavorite: (restaurant: RestaurantCardDTO, now?: number) => void;
  blockRestaurant: (restaurant: RestaurantCardDTO, now?: number) => void;
  unblockRestaurant: (restaurantId: string) => void;
  getRecentRestaurantIds: (now?: number) => string[];
  getBlockedIds: () => string[];
  updateAudioPreferences: (patch: Partial<AudioPreferences>) => void;
}

export type UserPrefsStore = UserPrefsPersistedState & UserPrefsActions;
