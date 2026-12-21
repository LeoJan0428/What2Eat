import type {
  CrowdLevel,
  CuisineType,
  DiningFeature,
  FilterCriteria,
  FilterResult,
  PriceRange,
  RestaurantCardDTO,
  SensoryProfile,
} from '../types/restaurant.dto';
import {
  estimateTravelMinutes,
  haversineDistanceMeters,
  YUNTECH_CENTER,
  YUNTECH_LANDMARKS,
} from './geo';
export { inferOsmRestaurantMetadata, type InferredOsmMetadata } from './osmMetadata';

export function matchesPriceRangeTier(
  restaurant: RestaurantCardDTO,
  tier: PriceRange,
): boolean {
  if (tier === '$') {
    return restaurant.priceMinTwd <= 200;
  }
  if (tier === '$$') {
    return restaurant.priceMaxTwd >= 200 && restaurant.priceMinTwd <= 400;
  }
  return restaurant.priceMaxTwd >= 400;
}

export function resolveWaitLimitMinutes(
  criteria: FilterCriteria,
): number | undefined {
  return criteria.maxWaitMinutes ?? criteria.availableMinutes;
}

export function createDefaultFilterCriteria(): FilterCriteria {
  return {
    requiredDietary: [],
    excludedCategories: [],
    excludedCuisines: [],
    preferredCuisines: [],
    blockedRestaurantIds: [],
    requiredFeatures: [],
    origin: YUNTECH_CENTER,
    campusOrigin: 'main_gate',
    travelMode: 'walk',
    avoidPeakCrowd: true,
    recentRestaurantIds: [],
    preferredTags: [],
    spicePreference: 'any',
  };
}

export function isRestaurantOpenAt(
  restaurant: RestaurantCardDTO,
  dayOfWeek: number,
  minuteOfDay: number,
): boolean {
  if (restaurant.openWindows.length === 0) {
    return true;
  }
  return restaurant.openWindows.some((win) => {
    if (win.dayOfWeek !== dayOfWeek) {
      return false;
    }
    if (win.closeMinute >= win.openMinute) {
      return minuteOfDay >= win.openMinute && minuteOfDay <= win.closeMinute;
    }
    return minuteOfDay >= win.openMinute || minuteOfDay <= win.closeMinute;
  });
}

export function getCrowdLevelAt(
  restaurant: RestaurantCardDTO,
  minuteOfDay: number,
): CrowdLevel {
  for (const slot of restaurant.peakCrowdSlots) {
    if (minuteOfDay >= slot.startMinute && minuteOfDay <= slot.endMinute) {
      return slot.level;
    }
  }
  const inLunchPeak = minuteOfDay >= 720 && minuteOfDay <= 780;
  const inDinnerPeak = minuteOfDay >= 1080 && minuteOfDay <= 1170;
  if (inLunchPeak || inDinnerPeak) {
    return 'medium';
  }
  return 'low';
}

function resolveOrigin(criteria: FilterCriteria) {
  if (criteria.origin) {
    return criteria.origin;
  }
  if (criteria.campusOrigin) {
    return YUNTECH_LANDMARKS[criteria.campusOrigin];
  }
  return YUNTECH_CENTER;
}

function passesHardFilters(
  restaurant: RestaurantCardDTO,
  criteria: FilterCriteria,
): boolean {
  if (criteria.blockedRestaurantIds.includes(restaurant.id)) {
    return false;
  }
  if (
    criteria.openAtMinute !== undefined &&
    criteria.dayOfWeek !== undefined &&
    !isRestaurantOpenAt(restaurant, criteria.dayOfWeek, criteria.openAtMinute)
  ) {
    return false;
  }
  for (const tag of criteria.requiredDietary) {
    if (!restaurant.dietaryTags.includes(tag)) {
      return false;
    }
  }
  for (const cat of criteria.excludedCategories) {
    if (restaurant.categories.includes(cat)) {
      return false;
    }
  }
  if (criteria.excludedCuisines && criteria.excludedCuisines.length > 0) {
    for (const cuisine of criteria.excludedCuisines) {
      if (restaurant.cuisines.includes(cuisine)) {
        return false;
      }
    }
  }
  if (
    criteria.maxPriceTwd !== undefined &&
    restaurant.priceMinTwd > criteria.maxPriceTwd
  ) {
    return false;
  }
  if (
    criteria.priceRanges &&
    criteria.priceRanges.length > 0 &&
    !criteria.priceRanges.some((tier) => matchesPriceRangeTier(restaurant, tier))
  ) {
    return false;
  }
  if (criteria.spicePreference === 'no_spicy' && restaurant.isSpicy) {
    return false;
  }
  if (criteria.spicePreference === 'spicy_only' && !restaurant.isSpicy) {
    return false;
  }
  if (
    criteria.mealSlot !== undefined &&
    restaurant.mealSlots.length > 0 &&
    !restaurant.mealSlots.includes(criteria.mealSlot)
  ) {
    return false;
  }
  return true;
}

function matchesPreferredCuisines(
  restaurant: RestaurantCardDTO,
  preferredCuisines?: readonly CuisineType[],
): boolean {
  if (!preferredCuisines || preferredCuisines.length === 0) {
    return true;
  }
  return preferredCuisines.some((cuisine) => restaurant.cuisines.includes(cuisine));
}

function matchesRequiredFeatures(
  restaurant: RestaurantCardDTO,
  requiredFeatures?: readonly DiningFeature[],
): boolean {
  if (!requiredFeatures || requiredFeatures.length === 0) {
    return true;
  }
  return requiredFeatures.every((feat) =>
    restaurant.diningFeatures.includes(feat),
  );
}

function computeSensoryMatch(
  profile: SensoryProfile,
  target?: Partial<SensoryProfile>,
): number {
  if (!target) {
    return 1;
  }
  let checks = 0;
  let scoreSum = 0;
  const keys: ReadonlyArray<keyof SensoryProfile> = ['warmth', 'richness', 'portion'];
  for (const key of keys) {
    const val = target[key];
    if (val !== undefined) {
      checks += 1;
      scoreSum += 1 - Math.abs(profile[key] - val) / 4;
    }
  }
  return checks === 0 ? 1 : scoreSum / checks;
}

function computeScore(
  restaurant: RestaurantCardDTO,
  criteria: FilterCriteria,
): number {
  const distanceScore = Math.max(0, 1 - restaurant.walkingTimeMinutes / 20);

  let crowdScore = 1;
  if (criteria.avoidPeakCrowd && criteria.openAtMinute !== undefined) {
    const level = getCrowdLevelAt(restaurant, criteria.openAtMinute);
    crowdScore = level === 'low' ? 1 : level === 'medium' ? 0.55 : 0.15;
  }

  const freshnessScore = criteria.recentRestaurantIds.includes(restaurant.id)
    ? 0.2
    : 1;

  let timeFitScore = 1;
  const waitLimit = resolveWaitLimitMinutes(criteria);
  if (waitLimit !== undefined && restaurant.avgDiningMinutes > waitLimit) {
    const overflow = restaurant.avgDiningMinutes - waitLimit;
    timeFitScore = Math.max(0, 1 - overflow / 20);
  }

  let tagMatchScore = 1;
  if (criteria.preferredTags.length > 0) {
    const hits = criteria.preferredTags.filter((t) =>
      restaurant.tags.includes(t),
    ).length;
    tagMatchScore = hits / criteria.preferredTags.length;
  } else if (criteria.sensoryTarget) {
    tagMatchScore = computeSensoryMatch(
      restaurant.sensoryProfile,
      criteria.sensoryTarget,
    );
  }

  let baseScore =
    30 * distanceScore +
    25 * crowdScore +
    20 * freshnessScore +
    15 * timeFitScore +
    10 * tagMatchScore;

  if (
    criteria.preferredCuisines &&
    criteria.preferredCuisines.length > 0 &&
    matchesPreferredCuisines(restaurant, criteria.preferredCuisines)
  ) {
    baseScore += 18;
  }
  if (
    criteria.requiredFeatures &&
    criteria.requiredFeatures.length > 0 &&
    matchesRequiredFeatures(restaurant, criteria.requiredFeatures)
  ) {
    baseScore += 12;
  }

  const isPureDessertOrDrink =
    !restaurant.categories.includes('rice') &&
    !restaurant.categories.includes('noodle') &&
    !restaurant.categories.includes('bento') &&
    !restaurant.categories.includes('hotpot') &&
    !restaurant.categories.includes('light') &&
    !restaurant.categories.includes('breakfast') &&
    restaurant.categories.some(
      (cat) => cat === 'dessert' || cat === 'beverage',
    );
  const explicitlyLookingForSweet =
    criteria.mealSlot === 'late_night' ||
    Boolean(criteria.preferredCuisines?.includes('other'));
  if (isPureDessertOrDrink && !explicitlyLookingForSweet) {
    baseScore -= 22;
  }

  return Number(baseScore.toFixed(2));
}

function passesSoftTravelAndTime(
  restaurant: RestaurantCardDTO,
  criteria: FilterCriteria,
  extraMinutes: number,
): boolean {
  if (criteria.maxTravelMinutes !== undefined) {
    if (restaurant.walkingTimeMinutes > criteria.maxTravelMinutes + extraMinutes) {
      return false;
    }
  }
  const waitLimit = resolveWaitLimitMinutes(criteria);
  if (waitLimit !== undefined) {
    if (restaurant.avgDiningMinutes > waitLimit + extraMinutes) {
      return false;
    }
  }
  return true;
}

export const NEAREST_POOL_LIMIT = 20;
export const MIN_CANDIDATE_COUNT = 3;

export function clampCandidateCount(count?: number): number {
  if (typeof count !== 'number' || !Number.isFinite(count)) {
    return 5;
  }
  return Math.min(NEAREST_POOL_LIMIT, Math.max(MIN_CANDIDATE_COUNT, Math.round(count)));
}

export function sliceWrappedCandidates(
  pool: readonly RestaurantCardDTO[],
  offset: number,
  count: number,
): RestaurantCardDTO[] {
  if (pool.length === 0) {
    return [];
  }
  const actualCount = Math.min(Math.max(1, Math.round(count)), pool.length);
  const start = ((offset % pool.length) + pool.length) % pool.length;
  const result: RestaurantCardDTO[] = [];
  for (let i = 0; i < actualCount; i += 1) {
    result.push(pool[(start + i) % pool.length]);
  }
  return result;
}

interface DistanceWrappedItem {
  restaurant: RestaurantCardDTO;
  exactMeters: number;
}

export function filterAndRankRestaurants(
  restaurants: readonly RestaurantCardDTO[],
  criteria: FilterCriteria,
  maxCandidates: number = 5,
): FilterResult {
  const cap = Math.min(NEAREST_POOL_LIMIT, Math.max(1, maxCandidates));
  const origin = resolveOrigin(criteria);
  const travelMode = criteria.travelMode ?? 'walk';

  const withDistance: DistanceWrappedItem[] = restaurants.map((item) => {
    const meters = haversineDistanceMeters(origin, {
      latitude: item.latitude,
      longitude: item.longitude,
    });
    return {
      restaurant: {
        ...item,
        walkingTimeMinutes: estimateTravelMinutes(meters, travelMode),
      },
      exactMeters: meters,
    };
  });

  const hardPool = withDistance.filter((entry) =>
    passesHardFilters(entry.restaurant, criteria),
  );
  if (hardPool.length === 0) {
    return {
      candidates: [],
      eligiblePool: [],
      relaxedNotes: ['目前硬性條件過嚴，無符合餐廳，請放寬飲食禁忌、菜系排除或預算上限。'],
      totalMatchedBeforeCap: 0,
    };
  }

  const relaxedNotes: string[] = [];
  const hasCuisinePref = Boolean(
    criteria.preferredCuisines && criteria.preferredCuisines.length > 0,
  );
  const hasFeaturePref = Boolean(
    criteria.requiredFeatures && criteria.requiredFeatures.length > 0,
  );

  const exactPool = hardPool.filter(
    (entry) =>
      matchesPreferredCuisines(entry.restaurant, criteria.preferredCuisines) &&
      matchesRequiredFeatures(entry.restaurant, criteria.requiredFeatures),
  );

  let activePool = exactPool;
  if (exactPool.length < 3 && hardPool.length > exactPool.length) {
    activePool = hardPool;
    if (hasCuisinePref || hasFeaturePref) {
      relaxedNotes.push('符合指定料理或環境條件的店家不足 3 家，已保留最接近選項並補齊相似店家。');
    }
  }

  let softFiltered = activePool.filter((entry) =>
    passesSoftTravelAndTime(entry.restaurant, criteria, 0),
  );

  if (softFiltered.length < 3 && activePool.length > softFiltered.length) {
    softFiltered = activePool.filter((entry) =>
      passesSoftTravelAndTime(entry.restaurant, criteria, 10),
    );
    relaxedNotes.push('通勤或等待時長限制較嚴格，已自動放寬 10 分鐘以確保選擇空間。');
  }

  if (softFiltered.length < 3 && activePool.length > softFiltered.length) {
    softFiltered = activePool;
    relaxedNotes.push('已放寬距離、時段尖峰與防膩權重，優先為你保留可吃選項。');
  }

  const sortedEntries = softFiltered
    .map((entry) => {
      const exactMatch =
        matchesPreferredCuisines(entry.restaurant, criteria.preferredCuisines) &&
        matchesRequiredFeatures(entry.restaurant, criteria.requiredFeatures);
      return {
        ...entry,
        exactMatch,
        score: computeScore(entry.restaurant, criteria),
      };
    })
    .sort((a, b) => {
      if ((hasCuisinePref || hasFeaturePref) && a.exactMatch !== b.exactMatch) {
        return a.exactMatch ? -1 : 1;
      }
      if (Math.abs(a.exactMeters - b.exactMeters) > 0.5) {
        return a.exactMeters - b.exactMeters;
      }
      return b.score - a.score;
    });

  const eligiblePool = sortedEntries
    .slice(0, NEAREST_POOL_LIMIT)
    .map((entry) => entry.restaurant);

  return {
    candidates: eligiblePool.slice(0, cap),
    eligiblePool,
    relaxedNotes,
    totalMatchedBeforeCap: activePool.length,
  };
}
