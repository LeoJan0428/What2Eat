import type {
  CuisineType,
  DietaryTag,
  DiningFeature,
  FilterCriteria,
  FoodCategory,
  GeoPoint,
  MealSlot,
  PriceRange,
  SpicePreference,
} from '../../types/restaurant.dto';

export interface OptionItem<T extends string | number> {
  value: T;
  label: string;
}

export const CUISINE_OPTIONS: readonly OptionItem<CuisineType>[] = [
  { value: 'taiwanese', label: '台式' },
  { value: 'japanese', label: '日式' },
  { value: 'korean', label: '韓式' },
  { value: 'american', label: '美式' },
  { value: 'italian', label: '義式' },
  { value: 'southeast_asian', label: '東南亞' },
  { value: 'hong_kong', label: '港式' },
  { value: 'chinese', label: '中式' },
  { value: 'other', label: '其他' },
];

export const DIETARY_OPTIONS: readonly OptionItem<DietaryTag>[] = [
  { value: 'vegetarian', label: '素食' },
  { value: 'low_fat', label: '減脂' },
  { value: 'gluten_free', label: '無麩質' },
  { value: 'no_beef', label: '不吃牛' },
  { value: 'no_pork', label: '不吃豬' },
];

export const EXCLUDED_CATEGORY_OPTIONS: readonly OptionItem<FoodCategory>[] = [
  { value: 'noodle', label: '不要麵' },
  { value: 'rice', label: '不要飯' },
  { value: 'bento', label: '不要便當' },
  { value: 'fried', label: '不要炸物' },
  { value: 'hotpot', label: '不要火鍋' },
  { value: 'campus_canteen', label: '不要學餐' },
];

export const PRICE_RANGE_OPTIONS: readonly OptionItem<PriceRange>[] = [
  { value: '$', label: '0-200$' },
  { value: '$$', label: '200-400$' },
  { value: '$$$', label: '400~$' },
];

export const MEAL_SLOT_OPTIONS: readonly OptionItem<MealSlot>[] = [
  { value: 'breakfast', label: '早餐' },
  { value: 'brunch', label: '早午餐' },
  { value: 'lunch', label: '午餐' },
  { value: 'dinner', label: '晚餐' },
  { value: 'late_night', label: '宵夜' },
];

export const WAIT_MINUTES_OPTIONS: readonly OptionItem<number>[] = [
  { value: 20, label: '20分' },
  { value: 30, label: '30分' },
  { value: 45, label: '45分' },
  { value: 0, label: '不限' },
];

export const AVAILABLE_MINUTES_OPTIONS = WAIT_MINUTES_OPTIONS;

export const SPICE_OPTIONS: readonly OptionItem<SpicePreference>[] = [
  { value: 'no_spicy', label: '不吃辣' },
  { value: 'spicy_only', label: '想吃辣' },
];

export const FEATURE_OPTIONS: readonly OptionItem<DiningFeature>[] = [
  { value: 'air_conditioned', label: '冷氣開放' },
  { value: 'quick_service', label: '出餐快' },
  { value: 'solo_friendly', label: '一人友善' },
  { value: 'group_seating', label: '聚餐大桌' },
  { value: 'dine_in', label: '內用' },
  { value: 'takeout', label: '外帶' },
  { value: 'mobile_pay', label: '行動支付' },
];

const CUISINE_LABELS: Record<CuisineType, string> = {
  taiwanese: '台式小吃',
  japanese: '日式料理',
  korean: '韓式料理',
  american: '美式餐點',
  italian: '義式料理',
  southeast_asian: '東南亞',
  hong_kong: '港式料理',
  chinese: '中式料理',
  other: '特色美食',
};

const CATEGORY_LABELS: Record<FoodCategory, string> = {
  rice: '飯類',
  noodle: '麵食',
  bento: '便當',
  hotpot: '鍋物',
  light: '輕食減脂',
  fried: '炸物',
  soup: '湯品',
  breakfast: '早點',
  dessert: '甜湯冰品',
  beverage: '飲品',
  campus_canteen: '學餐',
};

export function formatCuisineLabel(cuisine: CuisineType): string {
  return CUISINE_LABELS[cuisine];
}

export function formatCategoryLabel(category: FoodCategory): string {
  return CATEGORY_LABELS[category];
}

export function formatRestaurantPriceTwd(
  priceMinTwd: number,
  priceMaxTwd: number,
): string {
  return `NT$ ${priceMinTwd}–${priceMaxTwd}`;
}

export function countActiveDrawerFilters(criteria: FilterCriteria): number {
  let count = 0;
  count += criteria.preferredCuisines?.length ?? 0;
  count += criteria.requiredDietary.length;
  count += criteria.excludedCategories.length;
  count += criteria.priceRanges?.length ?? 0;
  if (criteria.mealSlot) count += 1;
  const waitLimit = criteria.maxWaitMinutes ?? criteria.availableMinutes;
  if (waitLimit && waitLimit > 0) count += 1;
  if (criteria.spicePreference && criteria.spicePreference !== 'any') count += 1;
  count += criteria.requiredFeatures?.length ?? 0;
  return count;
}

export const DEMO_TAIWAN_LOCATIONS: readonly GeoPoint[] = [
  { latitude: 25.0478, longitude: 121.517, label: '台北車站' },
  { latitude: 24.1788, longitude: 120.6468, label: '台中逢甲夜市' },
  { latitude: 22.6662, longitude: 120.3031, label: '高雄巨蛋' },
];
