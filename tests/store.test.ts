jest.mock('@react-native-async-storage/async-storage', () => {
  const memory: Record<string, string> = {};
  return {
    setItem: jest.fn(async (key: string, value: string) => {
      memory[key] = value;
    }),
    getItem: jest.fn(async (key: string) => memory[key] ?? null),
    removeItem: jest.fn(async (key: string) => {
      delete memory[key];
    }),
    clear: jest.fn(async () => {
      for (const k of Object.keys(memory)) {
        delete memory[k];
      }
    }),
  };
});

import { YUNTECH_SHOWCASE_RESTAURANTS } from '../src/api/yuntechShowcase';
import {
  countActiveDrawerFilters,
  MEAL_SLOT_OPTIONS,
  PRICE_RANGE_OPTIONS,
  WAIT_MINUTES_OPTIONS,
} from '../src/components/composite/filterOptions';
import { createDefaultFilterCriteria } from '../src/engine/filterEngine';
import {
  buildInitialUserPrefs,
  computeNextFavoriteStamp,
  isStampUnlocked,
  pruneRecentVisits,
  RECENT_VISIT_WINDOW_MS,
  useUserPrefsStore,
} from '../src/store';

describe('Ticket-004 Zustand Store & Filter Metadata Tests', () => {
  const sampleA = YUNTECH_SHOWCASE_RESTAURANTS[0];
  const sampleB = YUNTECH_SHOWCASE_RESTAURANTS[1];

  beforeEach(() => {
    useUserPrefsStore.setState(buildInitialUserPrefs());
  });

  it('pruneRecentVisits 只保留 72 小時內的吃過紀錄', () => {
    const now = 1_700_000_000_000;
    const kept = pruneRecentVisits(
      [
        { restaurantId: 'fresh', visitedAt: now - 1_000 },
        { restaurantId: 'stale', visitedAt: now - RECENT_VISIT_WINDOW_MS - 1 },
      ],
      now,
    );
    expect(kept.map((item) => item.restaurantId)).toEqual(['fresh']);
  });

  it('computeNextFavoriteStamp 與 isStampUnlocked 正確累計 5 顆星里程碑', () => {
    let record = computeNextFavoriteStamp(undefined, sampleA, 100);
    expect(record.selectedCount).toBe(1);
    expect(isStampUnlocked(record.selectedCount)).toBe(false);

    for (let i = 2; i <= 5; i++) {
      record = computeNextFavoriteStamp(record, sampleA, 100 + i);
    }
    expect(record.selectedCount).toBe(5);
    expect(isStampUnlocked(record.selectedCount)).toBe(true);
  });

  it('useUserPrefsStore 支援選中計數、收藏切換與永久封印／解封', () => {
    const store = useUserPrefsStore.getState();
    store.recordSelection(sampleA, 1_000);
    store.recordSelection(sampleA, 2_000);
    store.toggleFavorite(sampleA, 2_000);
    store.blockRestaurant(sampleB, 3_000);

    const after = useUserPrefsStore.getState();
    expect(after.favoriteStamps[sampleA.id]?.selectedCount).toBe(2);
    expect(after.favoriteStamps[sampleA.id]?.favorited).toBe(true);
    expect(after.getRecentRestaurantIds(2_500)).toEqual([sampleA.id]);
    expect(after.getBlockedIds()).toEqual([sampleB.id]);

    after.unblockRestaurant(sampleB.id);
    expect(useUserPrefsStore.getState().getBlockedIds()).toEqual([]);
  });

  it('revertSelection 可回退反悔前的誤記星星，且 blockRestaurant 會同時取消收藏', () => {
    const store = useUserPrefsStore.getState();
    store.recordSelection(sampleA, 1_000);
    expect(useUserPrefsStore.getState().favoriteStamps[sampleA.id]?.selectedCount).toBe(1);

    store.revertSelection(sampleA.id);
    expect(useUserPrefsStore.getState().favoriteStamps[sampleA.id]).toBeUndefined();
    expect(useUserPrefsStore.getState().getRecentRestaurantIds(1_500)).toEqual([]);

    store.recordSelection(sampleB, 2_000);
    store.toggleFavorite(sampleB, 2_000);
    expect(useUserPrefsStore.getState().favoriteStamps[sampleB.id]?.favorited).toBe(true);

    store.blockRestaurant(sampleB, 3_000);
    expect(useUserPrefsStore.getState().favoriteStamps[sampleB.id]?.favorited).toBe(false);
    expect(useUserPrefsStore.getState().getBlockedIds()).toEqual([sampleB.id]);
  });

  it('新版篩選選項對齊 0-200$ / 200-400$ / 400~$、等待時長與早午餐餐期', () => {
    expect(PRICE_RANGE_OPTIONS.map((item) => item.label)).toEqual([
      '0-200$',
      '200-400$',
      '400~$',
    ]);
    expect(MEAL_SLOT_OPTIONS.map((item) => item.value)).toEqual([
      'breakfast',
      'brunch',
      'lunch',
      'dinner',
      'late_night',
    ]);
    expect(MEAL_SLOT_OPTIONS.find((item) => item.value === 'brunch')?.label).toBe(
      '早午餐',
    );
    expect(WAIT_MINUTES_OPTIONS.map((item) => item.value)).toEqual([20, 30, 45, 0]);
  });

  it('countActiveDrawerFilters 正確計算抽屜已啟用條件數（含早午餐與等待時長）', () => {
    const criteria = createDefaultFilterCriteria();
    expect(countActiveDrawerFilters(criteria)).toBe(0);

    expect(
      countActiveDrawerFilters({
        ...criteria,
        preferredCuisines: ['taiwanese', 'japanese'],
        requiredDietary: ['vegetarian'],
        excludedCategories: ['fried'],
        priceRanges: ['$'],
        mealSlot: 'brunch',
        maxWaitMinutes: 30,
        spicePreference: 'no_spicy',
        requiredFeatures: ['air_conditioned'],
      }),
    ).toBe(9);
  });
});
