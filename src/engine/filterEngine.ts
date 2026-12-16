import type {
  CrowdLevel,
  CuisineType,
  DietaryTag,
  DiningFeature,
  FilterCriteria,
  FilterResult,
  FoodCategory,
  MealSlot,
  PeakCrowdSlot,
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
    !criteria.priceRanges.includes(restaurant.priceRange)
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
  if (criteria.availableMinutes !== undefined) {
    const totalNeeded = restaurant.walkingTimeMinutes * 2 + restaurant.avgDiningMinutes;
    if (totalNeeded > criteria.availableMinutes) {
      const overflow = totalNeeded - criteria.availableMinutes;
      timeFitScore = Math.max(0, 1 - overflow / 20);
    }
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
  if (criteria.availableMinutes !== undefined) {
    const totalNeeded = restaurant.walkingTimeMinutes * 2 + restaurant.avgDiningMinutes;
    if (totalNeeded > criteria.availableMinutes + extraMinutes) {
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
    relaxedNotes.push('通勤或可用時間限制較嚴格，已自動放寬 10 分鐘以確保選擇空間。');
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

export interface InferredOsmMetadata {
  cuisines: CuisineType[];
  categories: FoodCategory[];
  dietaryTags: DietaryTag[];
  diningFeatures: DiningFeature[];
  mealSlots: MealSlot[];
  isSpicy: boolean;
  priceRange: PriceRange;
  priceMinTwd: number;
  priceMaxTwd: number;
  avgDiningMinutes: number;
  peakCrowdSlots: PeakCrowdSlot[];
  sensoryProfile: SensoryProfile;
  tags: string[];
}

export function inferOsmRestaurantMetadata(
  name: string,
  osmTags: Readonly<Record<string, string>>,
): InferredOsmMetadata {
  const lowerName = name.toLowerCase();
  const osmCuisine = (osmTags.cuisine ?? '').toLowerCase();
  const amenity = (osmTags.amenity ?? '').toLowerCase();
  const combined = `${lowerName} ${osmCuisine} ${amenity}`;

  const cuisines: CuisineType[] = [];
  if (/japanese|ramen|sushi|donburi|udon|izakaya|日|拉麵|壽司|丼|烏龍|定食/.test(combined)) {
    cuisines.push('japanese');
  }
  if (/korean|bibimbap|kimchi|韓|泡菜|石鍋|韓式|部隊鍋/.test(combined)) {
    cuisines.push('korean');
  }
  if (/american|burger|steak|sandwich|bbq|美式|漢堡|牛排|炸雞|三明治/.test(combined)) {
    cuisines.push('american');
  }
  if (/italian|pizza|pasta|risotto|義式|義大利麵|披薩|燉飯/.test(combined)) {
    cuisines.push('italian');
  }
  if (/thai|vietnamese|vietnam|pho|curry|泰|越|河粉|南洋|東南亞|打拋/.test(combined)) {
    cuisines.push('southeast_asian');
  }
  if (/hong_kong|cantonese|dim_sum|港|茶餐廳|燒臘|冰室/.test(combined)) {
    cuisines.push('hong_kong');
  }
  if (/chinese|sichuan|dumpling|川|北方|水餃|牛肉麵|炒飯|館/.test(combined)) {
    cuisines.push('chinese');
  }
  if (cuisines.length === 0 || /taiwan|bento|luwei|台|便當|滷味|麵線|飯糰|小吃/.test(combined)) {
    cuisines.push('taiwanese');
  }

  const categories: FoodCategory[] = [];
  if (/noodle|ramen|udon|pasta|pho|麵|拉麵|河粉/.test(combined)) {
    categories.push('noodle');
  }
  if (/bento|便當|池上|排骨飯/.test(combined)) {
    categories.push('bento');
  }
  if (/hotpot|鍋|涮涮|麻辣燙/.test(combined)) {
    categories.push('hotpot');
  }
  if (/fried|chicken|炸|鹽酥雞|炸雞/.test(combined)) {
    categories.push('fried');
  }
  if (/salad|poke|light|healthy|健康|舒肥|沙拉|水煮/.test(combined)) {
    categories.push('light');
  }
  if (/breakfast|brunch|早|豆漿|蛋餅/.test(combined)) {
    categories.push('breakfast');
  }
  if (/cafe|coffee|tea|beverage|飲|茶|咖啡/.test(combined)) {
    categories.push('beverage');
  }
  if (categories.length === 0) {
    categories.push('rice');
  }

  const dietaryTags: DietaryTag[] = [];
  if (
    osmTags['diet:vegetarian'] === 'yes' ||
    osmTags['diet:vegan'] === 'yes' ||
    /素|蔬食|vegetarian|vegan/.test(combined)
  ) {
    dietaryTags.push('vegetarian');
  }
  if (/健康|舒肥|沙拉|poke|輕食|水煮/.test(combined)) {
    dietaryTags.push('low_fat');
  }
  if (osmTags['diet:gluten_free'] === 'yes' || /無麩質|米食|舒肥/.test(combined)) {
    dietaryTags.push('gluten_free');
  }
  if (/素|雞|豬|魚|素食/.test(combined) && !/牛|steak|burger|beef/.test(combined)) {
    dietaryTags.push('no_beef');
  }
  if (/素|牛|雞|海鮮/.test(combined) && !/豬|滷肉|控肉|排骨|pork/.test(combined)) {
    dietaryTags.push('no_pork');
  }

  const diningFeatures: DiningFeature[] = ['dine_in', 'takeout'];
  if (amenity === 'fast_food' || /便當|小吃|麵/.test(combined)) {
    diningFeatures.push('quick_service', 'solo_friendly');
  } else {
    diningFeatures.push('air_conditioned', 'group_seating');
  }

  const isSpicy = /辣|麻辣|川|泰|泡菜|spicy|sichuan|thai/.test(combined);
  const mealSlots: MealSlot[] = categories.includes('breakfast')
    ? ['breakfast', 'lunch']
    : /宵夜|鹽酥雞|永和豆漿|居酒屋/.test(combined)
      ? ['dinner', 'late_night']
      : ['lunch', 'dinner'];

  const isBudget = amenity === 'fast_food' || /便當|小吃|早|麵/.test(combined);
  const priceRange: PriceRange = isBudget ? '$' : '$$';

  return {
    cuisines,
    categories,
    dietaryTags,
    diningFeatures,
    mealSlots,
    isSpicy,
    priceRange,
    priceMinTwd: isBudget ? 65 : 120,
    priceMaxTwd: isBudget ? 120 : 240,
    avgDiningMinutes: isBudget ? 22 : 35,
    peakCrowdSlots: [
      { startMinute: 720, endMinute: 770, level: 'high' },
      { startMinute: 1090, endMinute: 1160, level: 'medium' },
    ],
    sensoryProfile: {
      warmth: categories.includes('hotpot') ? 5 : categories.includes('light') ? 2 : 3,
      richness: categories.includes('fried') ? 5 : categories.includes('light') ? 1 : 3,
      portion: isBudget ? 3 : 4,
    },
    tags: [
      isBudget ? '平價快吃' : '內用舒適',
      cuisines[0] === 'taiwanese' ? '台式日常' : '異國風味',
    ],
  };
}
