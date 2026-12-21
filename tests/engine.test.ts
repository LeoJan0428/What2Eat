import { YUNTECH_SHOWCASE_RESTAURANTS } from '../src/api/yuntechShowcase';
import {
  createDefaultFilterCriteria,
  createTournament,
  estimateTravelMinutes,
  filterAndRankRestaurants,
  getAlternativeBatch,
  getTopRecommendations,
  haversineDistanceMeters,
  isNearYunTech,
  pickTournamentWinner,
  rerollAfterRegret,
  spinScapegoatWheel,
  toGeoGridKey,
  YUNTECH_CENTER,
  YUNTECH_LANDMARKS,
} from '../src/engine';
import type { CuisineType, DietaryTag } from '../src/types/restaurant.dto';

describe('地理距離與交通換算引擎 (geo)', () => {
  it('正確計算兩點距離與步行／騎車通勤時間', () => {
    const meters = haversineDistanceMeters(
      YUNTECH_LANDMARKS.main_gate,
      YUNTECH_LANDMARKS.dorm,
    );
    expect(meters).toBeGreaterThan(200);
    expect(meters).toBeLessThan(600);

    const walkMin = estimateTravelMinutes(600, 'walk');
    const scooterMin = estimateTravelMinutes(1400, 'scooter');
    expect(walkMin).toBe(8);
    expect(scooterMin).toBe(4);
  });

  it('正確判斷是否位於雲科範圍並產生一致的地理格快取鍵', () => {
    expect(isNearYunTech(YUNTECH_CENTER)).toBe(true);
    expect(
      isNearYunTech({ latitude: 25.0478, longitude: 121.517 }),
    ).toBe(false);

    const keyA = toGeoGridKey({ latitude: 25.0478, longitude: 121.517 }, 1200);
    const keyB = toGeoGridKey({ latitude: 25.0481, longitude: 121.5172 }, 1200);
    expect(keyA).toBe(keyB);
  });
});

describe('雲科精裝示範庫完整性檢查', () => {
  it('包含 25~30 筆有效餐廳且覆蓋所有飲食標籤與主要各國料理', () => {
    expect(YUNTECH_SHOWCASE_RESTAURANTS.length).toBeGreaterThanOrEqual(25);
    expect(YUNTECH_SHOWCASE_RESTAURANTS.length).toBeLessThanOrEqual(30);

    const dietaryTargets: DietaryTag[] = [
      'vegetarian',
      'low_fat',
      'gluten_free',
      'no_beef',
      'no_pork',
    ];
    for (const tag of dietaryTargets) {
      const count = YUNTECH_SHOWCASE_RESTAURANTS.filter((r) =>
        r.dietaryTags.includes(tag),
      ).length;
      expect(count).toBeGreaterThanOrEqual(5);
    }

    const expectedCuisines: CuisineType[] = [
      'taiwanese',
      'japanese',
      'korean',
      'american',
      'italian',
      'southeast_asian',
      'hong_kong',
      'chinese',
    ];
    for (const cuisine of expectedCuisines) {
      const count = YUNTECH_SHOWCASE_RESTAURANTS.filter((r) =>
        r.cuisines.includes(cuisine),
      ).length;
      expect(count).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('第一層篩選、軟放寬與減法上限引擎 (filterEngine)', () => {
  it('預設篩選嚴格遵守 3~5 家輸出上限並依起點換算時間', () => {
    const criteria = createDefaultFilterCriteria();
    const result = filterAndRankRestaurants(YUNTECH_SHOWCASE_RESTAURANTS, criteria);
    expect(result.candidates.length).toBeGreaterThanOrEqual(3);
    expect(result.candidates.length).toBeLessThanOrEqual(5);
    expect(result.candidates[0].walkingTimeMinutes).toBeGreaterThanOrEqual(1);
    expect(result.eligiblePool).toHaveLength(20);

    for (let i = 0; i < result.eligiblePool.length - 1; i += 1) {
      const distA = haversineDistanceMeters(criteria.origin!, result.eligiblePool[i]);
      const distB = haversineDistanceMeters(criteria.origin!, result.eligiblePool[i + 1]);
      expect(distA).toBeLessThanOrEqual(distB + 0.5);
    }

    expect(filterAndRankRestaurants(YUNTECH_SHOWCASE_RESTAURANTS, criteria, 3).candidates).toHaveLength(3);
    expect(filterAndRankRestaurants(YUNTECH_SHOWCASE_RESTAURANTS, criteria, 10).candidates).toHaveLength(10);
    expect(filterAndRankRestaurants(YUNTECH_SHOWCASE_RESTAURANTS, criteria, 20).candidates).toHaveLength(20);
  });

  it('硬過濾嚴格遵守素食、減脂、不吃辣、預算與永久封印', () => {
    const criteria = createDefaultFilterCriteria();
    criteria.requiredDietary = ['vegetarian', 'low_fat'];
    criteria.spicePreference = 'no_spicy';
    criteria.maxPriceTwd = 120;
    criteria.blockedRestaurantIds = ['yt-02'];

    const result = filterAndRankRestaurants(YUNTECH_SHOWCASE_RESTAURANTS, criteria);
    expect(result.candidates.length).toBeGreaterThan(0);
    for (const item of result.candidates) {
      expect(item.id).not.toBe('yt-02');
      expect(item.dietaryTags).toContain('vegetarian');
      expect(item.dietaryTags).toContain('low_fat');
      expect(item.isSpicy).toBe(false);
      expect(item.priceMinTwd).toBeLessThanOrEqual(120);
    }
  });

  it('指定日式／韓式／義式等多國料理時優先回傳符合菜系', () => {
    const criteria = createDefaultFilterCriteria();
    criteria.preferredCuisines = ['japanese'];
    const result = filterAndRankRestaurants(YUNTECH_SHOWCASE_RESTAURANTS, criteria);
    expect(result.candidates.length).toBeGreaterThanOrEqual(3);
    expect(result.candidates[0].cuisines).toContain('japanese');
  });

  it('硬過濾條件無交集時誠實回傳空陣列與提示，絕不偷偷放寬飲食禁忌', () => {
    const criteria = createDefaultFilterCriteria();
    criteria.requiredDietary = ['vegetarian', 'gluten_free'];
    criteria.maxPriceTwd = 10;

    const result = filterAndRankRestaurants(YUNTECH_SHOWCASE_RESTAURANTS, criteria);
    expect(result.candidates).toEqual([]);
    expect(result.totalMatchedBeforeCap).toBe(0);
    expect(result.relaxedNotes.length).toBeGreaterThan(0);
  });

  it('軟性通勤時間過嚴時自動放寬並寫入 relaxedNotes', () => {
    const criteria = createDefaultFilterCriteria();
    criteria.origin = {
      latitude: 23.6948,
      longitude: 120.5349,
      label: '雲科大管院',
    };
    criteria.travelMode = 'walk';
    criteria.maxTravelMinutes = 1;
    criteria.availableMinutes = 10;

    const result = filterAndRankRestaurants(YUNTECH_SHOWCASE_RESTAURANTS, criteria);
    expect(result.candidates.length).toBeGreaterThanOrEqual(3);
    expect(result.relaxedNotes.length).toBeGreaterThan(0);
  });

  it('新版價格區間 0-200$ / 200-400$ / 400~$ 依實際價格上下限精準篩選', () => {
    const budgetCriteria = createDefaultFilterCriteria();
    budgetCriteria.priceRanges = ['$'];
    const budgetResult = filterAndRankRestaurants(
      YUNTECH_SHOWCASE_RESTAURANTS,
      budgetCriteria,
      20,
    );
    expect(budgetResult.eligiblePool.length).toBeGreaterThan(0);
    expect(budgetResult.eligiblePool.every((r) => r.priceMinTwd <= 200)).toBe(true);
    expect(budgetResult.eligiblePool.some((r) => r.id === 'yt-10')).toBe(false);

    const midCriteria = createDefaultFilterCriteria();
    midCriteria.priceRanges = ['$$'];
    const midResult = filterAndRankRestaurants(
      YUNTECH_SHOWCASE_RESTAURANTS,
      midCriteria,
      20,
    );
    expect(midResult.eligiblePool.some((r) => r.id === 'yt-10')).toBe(true);
    expect(midResult.eligiblePool.some((r) => r.id === 'yt-24')).toBe(false);

    const premiumSample = {
      ...YUNTECH_SHOWCASE_RESTAURANTS[0],
      id: 'yt-premium-test',
      name: '斗六高檔牛排',
      priceRange: '$$$' as const,
      priceMinTwd: 420,
      priceMaxTwd: 680,
    };
    const premiumCriteria = createDefaultFilterCriteria();
    premiumCriteria.priceRanges = ['$$$'];
    const premiumResult = filterAndRankRestaurants(
      [...YUNTECH_SHOWCASE_RESTAURANTS, premiumSample],
      premiumCriteria,
      20,
    );
    expect(premiumResult.eligiblePool.map((r) => r.id)).toEqual(['yt-premium-test']);
  });

  it('mealSlot 為 brunch 時精準篩出 4 家早午餐店', () => {
    const criteria = createDefaultFilterCriteria();
    criteria.mealSlot = 'brunch';
    const result = filterAndRankRestaurants(
      YUNTECH_SHOWCASE_RESTAURANTS,
      criteria,
      20,
    );
    const ids = result.eligiblePool.map((r) => r.id).sort();
    expect(ids).toEqual(['yt-02', 'yt-07', 'yt-14', 'yt-15']);
  });

  it('maxWaitMinutes 直接比對餐點等待時長，不計入來回步行時間', () => {
    const criteria = createDefaultFilterCriteria();
    criteria.origin = {
      latitude: 23.6948,
      longitude: 120.5349,
      label: '雲科大管院',
    };
    criteria.maxWaitMinutes = 20;
    const result = filterAndRankRestaurants(
      YUNTECH_SHOWCASE_RESTAURANTS,
      criteria,
      20,
    );
    expect(result.eligiblePool.length).toBeGreaterThanOrEqual(3);
    expect(result.eligiblePool.every((r) => r.avgDiningMinutes <= 20)).toBe(true);
    expect(result.relaxedNotes).toEqual([]);

    const tightCriteria = createDefaultFilterCriteria();
    tightCriteria.maxWaitMinutes = 10;
    const tightResult = filterAndRankRestaurants(
      YUNTECH_SHOWCASE_RESTAURANTS,
      tightCriteria,
    );
    expect(tightResult.candidates.length).toBeGreaterThanOrEqual(3);
    expect(tightResult.relaxedNotes.some((n) => n.includes('等待時長'))).toBe(true);
  });
});

describe('第二層單人決策引擎 (F5 二選一 / F7 輪盤 / F8 Top3 / F14 反悔)', () => {
  const samplePool = YUNTECH_SHOWCASE_RESTAURANTS.slice(0, 5);

  it('F8 Top 3 與換一批邏輯正確切出不重複推薦', () => {
    const firstBatch = getTopRecommendations(samplePool, 3);
    expect(firstBatch).toHaveLength(3);
    const secondBatch = getAlternativeBatch(
      samplePool,
      firstBatch.map((r) => r.id),
      3,
    );
    expect(secondBatch).toHaveLength(3);
    expect(secondBatch[0].id).toBe(samplePool[3].id);
  });

  it('F5 二選一淘汰賽支援 5 家奇數輪空並逐場遞增 completedMatches 絕不重複輪次', () => {
    let state = createTournament(samplePool);
    const seenMatches: number[] = [];
    while (!state.winner && state.currentMatch && seenMatches.length < 10) {
      seenMatches.push(state.completedMatches + 1);
      state = pickTournamentWinner(state, state.currentMatch.left.id);
    }
    expect(state.winner).not.toBeNull();
    expect(seenMatches).toEqual([1, 2, 3, 4]);
    expect(state.completedMatches).toBe(4);
  });

  it('F5 二選一淘汰賽支援切換至 10 家候選並完成 9 場對決', () => {
    let state = createTournament(YUNTECH_SHOWCASE_RESTAURANTS.slice(0, 10));
    let guard = 0;
    while (!state.winner && state.currentMatch && guard < 20) {
      state = pickTournamentWinner(state, state.currentMatch.left.id);
      guard += 1;
    }
    expect(state.winner).not.toBeNull();
    expect(state.completedMatches).toBe(9);
  });

  it('F7 代罪羔羊輪盤與 F14 反悔重抽可避開原本菜系', () => {
    const wheelResult = spinScapegoatWheel(samplePool, () => 0);
    expect(wheelResult).not.toBeNull();
    expect(wheelResult?.chosen.id).toBe(samplePool[0].id);

    if (wheelResult) {
      const reroll = rerollAfterRegret(samplePool, wheelResult.chosen, () => 0);
      expect(reroll).not.toBeNull();
      expect(reroll?.chosen.id).not.toBe(wheelResult.chosen.id);
      expect(reroll?.chosen.cuisines[0]).not.toBe(
        wheelResult.chosen.cuisines[0],
      );
    }
  });
});
