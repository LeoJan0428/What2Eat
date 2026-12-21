import type {
  CuisineType,
  DietaryTag,
  DiningFeature,
  FoodCategory,
  MealSlot,
  OpeningWindow,
  PeakCrowdSlot,
  PriceRange,
  RestaurantCardDTO,
  SensoryProfile,
} from '../types/restaurant.dto';

interface ShowcaseSeedInput {
  id: string;
  name: string;
  priceRange: PriceRange;
  priceMinTwd: number;
  priceMaxTwd: number;
  rating: number;
  reviewCount: number;
  tags: string[];
  cuisines: CuisineType[];
  categories: FoodCategory[];
  dietaryTags: DietaryTag[];
  diningFeatures: DiningFeature[];
  mealSlots: MealSlot[];
  isSpicy: boolean;
  avgDiningMinutes: number;
  deliverySupported: boolean;
  sensoryProfile: SensoryProfile;
  address: string;
  latitude: number;
  longitude: number;
  peakLevel?: 'low' | 'medium' | 'high';
  closedDays?: number[];
}

function buildDailyWindows(
  mealSlots: readonly MealSlot[],
  closedDays: readonly number[] = [],
): OpeningWindow[] {
  const openMinute = mealSlots.includes('breakfast')
    ? 390
    : mealSlots.includes('brunch')
      ? 540
      : 630;
  const closeMinute = mealSlots.includes('late_night') ? 1380 : 1260;
  const windows: OpeningWindow[] = [];
  for (let day = 0; day < 7; day += 1) {
    if (!closedDays.includes(day)) {
      windows.push({ dayOfWeek: day, openMinute, closeMinute });
    }
  }
  return windows;
}

function buildPeakSlots(level: 'low' | 'medium' | 'high'): PeakCrowdSlot[] {
  return [
    { startMinute: 720, endMinute: 755, level },
    { startMinute: 1080, endMinute: 1140, level: level === 'high' ? 'medium' : level },
  ];
}

function createShowcaseItem(input: ShowcaseSeedInput): RestaurantCardDTO {
  return {
    id: input.id,
    name: input.name,
    walkingTimeMinutes: 5,
    priceRange: input.priceRange,
    priceMinTwd: input.priceMinTwd,
    priceMaxTwd: input.priceMaxTwd,
    rating: input.rating,
    reviewCount: input.reviewCount,
    tags: input.tags,
    cuisines: input.cuisines,
    categories: input.categories,
    dietaryTags: input.dietaryTags,
    diningFeatures: input.diningFeatures,
    mealSlots: input.mealSlots,
    isSpicy: input.isSpicy,
    openWindows: buildDailyWindows(input.mealSlots, input.closedDays),
    peakCrowdSlots: buildPeakSlots(input.peakLevel ?? 'medium'),
    avgDiningMinutes: input.avgDiningMinutes,
    deliverySupported: input.deliverySupported,
    imageUrl: null,
    sensoryProfile: input.sensoryProfile,
    dataSource: 'curated',
    dietaryConfidence: 'verified',
    address: input.address,
    latitude: input.latitude,
    longitude: input.longitude,
  };
}

const RAW_SEEDS: readonly ShowcaseSeedInput[] = [
  {
    id: 'yt-01', name: '肉嘞', priceRange: '$', priceMinTwd: 110, priceMaxTwd: 180,
    rating: 4.5, reviewCount: 420, tags: ['炙燒燒肉飯', '龍潭路名店'],
    cuisines: ['taiwanese', 'japanese'], categories: ['rice', 'bento'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 25, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 4 },
    address: '雲林縣斗六市龍潭路1-5號', latitude: 23.6966, longitude: 120.5342, peakLevel: 'high',
  },
  {
    id: 'yt-02', name: '蔬心早食 斗六店', priceRange: '$', priceMinTwd: 55, priceMaxTwd: 110,
    rating: 4.6, reviewCount: 240, tags: ['純素早午餐', '減脂輕食'],
    cuisines: ['taiwanese'], categories: ['breakfast', 'light'],
    dietaryTags: ['vegetarian', 'low_fat', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['breakfast', 'brunch', 'lunch'], isSpicy: false, avgDiningMinutes: 20, deliverySupported: true,
    sensoryProfile: { warmth: 3, richness: 1, portion: 3 },
    address: '雲林縣斗六市鎮南路172號', latitude: 23.6998, longitude: 120.5388, peakLevel: 'low',
  },
  {
    id: 'yt-03', name: '秧漾 yum yum 健康御便當', priceRange: '$', priceMinTwd: 95, priceMaxTwd: 150,
    rating: 4.6, reviewCount: 310, tags: ['少油健康盒', '素食可選'],
    cuisines: ['taiwanese'], categories: ['bento', 'light', 'rice'],
    dietaryTags: ['vegetarian', 'low_fat', 'gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 22, deliverySupported: true,
    sensoryProfile: { warmth: 3, richness: 1, portion: 3 },
    address: '雲林縣斗六市太平路199號', latitude: 23.7068, longitude: 120.5425, peakLevel: 'medium',
  },
  {
    id: 'yt-04', name: '雲拉麵', priceRange: '$$', priceMinTwd: 140, priceMaxTwd: 220,
    rating: 4.6, reviewCount: 480, tags: ['免費加麵飯', '濃郁熱湯'],
    cuisines: ['japanese'], categories: ['noodle', 'soup'], dietaryTags: [],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'group_seating', 'dine_in', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 30, deliverySupported: false,
    sensoryProfile: { warmth: 5, richness: 4, portion: 5 },
    address: '雲林縣斗六市成功路39號', latitude: 23.7042, longitude: 120.5378, peakLevel: 'high', closedDays: [1],
  },
  {
    id: 'yt-05', name: '九湯屋日式拉麵 雲林斗六店', priceRange: '$', priceMinTwd: 119, priceMaxTwd: 175,
    rating: 4.3, reviewCount: 390, tags: ['平價拉麵', '多款湯頭'],
    cuisines: ['japanese'], categories: ['noodle', 'soup'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 25, deliverySupported: true,
    sensoryProfile: { warmth: 5, richness: 4, portion: 4 },
    address: '雲林縣斗六市民生路165號', latitude: 23.7098, longitude: 120.5416, peakLevel: 'medium',
  },
  {
    id: 'yt-06', name: '韓手作廚房', priceRange: '$$', priceMinTwd: 140, priceMaxTwd: 220,
    rating: 4.5, reviewCount: 510, tags: ['白飯湯無限', '石鍋拌飯'],
    cuisines: ['korean'], categories: ['rice', 'hotpot'], dietaryTags: [],
    diningFeatures: ['air_conditioned', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: true, avgDiningMinutes: 35, deliverySupported: true,
    sensoryProfile: { warmth: 5, richness: 4, portion: 5 },
    address: '雲林縣斗六市府文路121號', latitude: 23.6958, longitude: 120.5318, peakLevel: 'medium',
  },
  {
    id: 'yt-07', name: '灰色維度早午餐咖啡廳', priceRange: '$$', priceMinTwd: 110, priceMaxTwd: 230,
    rating: 4.5, reviewCount: 340, tags: ['龍潭路早午餐', '冷氣舒適'],
    cuisines: ['american', 'italian', 'korean'], categories: ['breakfast', 'light', 'noodle'], dietaryTags: [],
    diningFeatures: ['air_conditioned', 'group_seating', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['breakfast', 'brunch', 'lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 35, deliverySupported: true,
    sensoryProfile: { warmth: 3, richness: 3, portion: 4 },
    address: '雲林縣斗六市龍潭路1-28號', latitude: 23.6969, longitude: 120.5337, peakLevel: 'low',
  },
  {
    id: 'yt-08', name: '原食煮藝', priceRange: '$', priceMinTwd: 120, priceMaxTwd: 185,
    rating: 4.6, reviewCount: 265, tags: ['原型減脂餐', '水煮舒肥'],
    cuisines: ['american', 'taiwanese'], categories: ['light', 'bento'],
    dietaryTags: ['low_fat', 'gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 25, deliverySupported: true,
    sensoryProfile: { warmth: 2, richness: 1, portion: 3 },
    address: '雲林縣斗六市漢口路96號', latitude: 23.7045, longitude: 120.5359, peakLevel: 'low',
  },
  {
    id: 'yt-09', name: 'O PASTA義大利麵專賣', priceRange: '$$', priceMinTwd: 130, priceMaxTwd: 210,
    rating: 4.5, reviewCount: 440, tags: ['雲科旁平價', '免服務費'],
    cuisines: ['italian'], categories: ['noodle', 'rice'], dietaryTags: ['vegetarian', 'no_beef'],
    diningFeatures: ['air_conditioned', 'group_seating', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 35, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 4 },
    address: '雲林縣斗六市四維路62號', latitude: 23.6949, longitude: 120.5367, peakLevel: 'medium',
  },
  {
    id: 'yt-10', name: 'See Tea 戲。茶', priceRange: '$$', priceMinTwd: 210, priceMaxTwd: 360,
    rating: 4.6, reviewCount: 380, tags: ['義式燉飯', '聚餐質感店'],
    cuisines: ['italian'], categories: ['noodle', 'rice'], dietaryTags: ['vegetarian'],
    diningFeatures: ['air_conditioned', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 45, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 4 },
    address: '雲林縣斗六市八德路78號', latitude: 23.6962, longitude: 120.5369, peakLevel: 'low',
  },
  {
    id: 'yt-11', name: '雲科大越南料理', priceRange: '$', priceMinTwd: 70, priceMaxTwd: 130,
    rating: 4.4, reviewCount: 360, tags: ['龍潭路人氣', '河粉炒飯'],
    cuisines: ['southeast_asian'], categories: ['noodle', 'rice'], dietaryTags: ['gluten_free', 'no_pork'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 22, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 2, portion: 4 },
    address: '雲林縣斗六市龍潭路5號', latitude: 23.6967, longitude: 120.534, peakLevel: 'high',
  },
  {
    id: 'yt-12', name: '泰·食 Thai Food', priceRange: '$', priceMinTwd: 110, priceMaxTwd: 180,
    rating: 4.5, reviewCount: 320, tags: ['酸辣開胃', '雲科周邊'],
    cuisines: ['southeast_asian'], categories: ['rice', 'soup'], dietaryTags: ['gluten_free', 'no_beef'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: true, avgDiningMinutes: 28, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 3, portion: 4 },
    address: '雲林縣斗六市中堅東路140號', latitude: 23.7009, longitude: 120.5357, peakLevel: 'medium',
  },
  {
    id: 'yt-13', name: '好味屋港式點心', priceRange: '$', priceMinTwd: 105, priceMaxTwd: 185,
    rating: 4.4, reviewCount: 295, tags: ['港式點心', '蘿蔔糕燒賣'],
    cuisines: ['hong_kong'], categories: ['rice', 'noodle'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'group_seating', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 28, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 3, portion: 3 },
    address: '雲林縣斗六市文化路178號', latitude: 23.7112, longitude: 120.5468, peakLevel: 'medium',
  },
  {
    id: 'yt-14', name: '叮叮車港式早午餐', priceRange: '$', priceMinTwd: 95, priceMaxTwd: 165,
    rating: 4.3, reviewCount: 270, tags: ['公仔麵波羅包', '站前早午餐'],
    cuisines: ['hong_kong'], categories: ['breakfast', 'noodle'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['breakfast', 'brunch', 'lunch'], isSpicy: false, avgDiningMinutes: 25, deliverySupported: true,
    sensoryProfile: { warmth: 3, richness: 4, portion: 3 },
    address: '雲林縣斗六市大同路80之2號', latitude: 23.7105, longitude: 120.5422, peakLevel: 'low',
  },
  {
    id: 'yt-15', name: '輕蔬食早午餐', priceRange: '$', priceMinTwd: 60, priceMaxTwd: 125,
    rating: 4.6, reviewCount: 215, tags: ['全素奶素', '大份量漢堡'],
    cuisines: ['taiwanese', 'american'], categories: ['breakfast', 'light'],
    dietaryTags: ['vegetarian', 'low_fat', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['breakfast', 'brunch', 'lunch'], isSpicy: false, avgDiningMinutes: 22, deliverySupported: false,
    sensoryProfile: { warmth: 3, richness: 2, portion: 3 },
    address: '雲林縣斗六市六合街15-2號', latitude: 23.7024, longitude: 120.5382, peakLevel: 'low',
  },
  {
    id: 'yt-16', name: '奇香妙草蔬食館 斗六旗艦店', priceRange: '$$', priceMinTwd: 140, priceMaxTwd: 240,
    rating: 4.5, reviewCount: 380, tags: ['養生蔬食鍋', '無蛋無加工'],
    cuisines: ['taiwanese', 'other'], categories: ['hotpot', 'soup', 'light'],
    dietaryTags: ['vegetarian', 'low_fat', 'gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'group_seating', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 38, deliverySupported: false,
    sensoryProfile: { warmth: 5, richness: 2, portion: 4 },
    address: '雲林縣斗六市慶生路10號', latitude: 23.7051, longitude: 120.5362, peakLevel: 'medium',
  },
  {
    id: 'yt-17', name: '阿龍炒麵炒飯', priceRange: '$', priceMinTwd: 65, priceMaxTwd: 110,
    rating: 4.2, reviewCount: 250, tags: ['龍潭路平價', '份量飽足'],
    cuisines: ['taiwanese'], categories: ['rice', 'noodle'], dietaryTags: ['no_beef'],
    diningFeatures: ['quick_service', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 18, deliverySupported: false,
    sensoryProfile: { warmth: 4, richness: 4, portion: 5 },
    address: '雲林縣斗六市龍潭路13號', latitude: 23.697, longitude: 120.5338, peakLevel: 'high',
  },
  {
    id: 'yt-18', name: '一村香家的味道', priceRange: '$', priceMinTwd: 70, priceMaxTwd: 130,
    rating: 4.4, reviewCount: 280, tags: ['冷氣家常味', '龍潭路飯麵'],
    cuisines: ['taiwanese'], categories: ['rice', 'noodle', 'soup'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 22, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 3, portion: 4 },
    address: '雲林縣斗六市龍潭路14-12號', latitude: 23.6972, longitude: 120.5335, peakLevel: 'medium',
  },
  {
    id: 'yt-19', name: '阿國獅嘴大王魷魚羹', priceRange: '$', priceMinTwd: 55, priceMaxTwd: 110,
    rating: 4.3, reviewCount: 3800, tags: ['斗六必吃老店', '魷魚嘴滷肉飯'],
    cuisines: ['taiwanese'], categories: ['rice', 'soup'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'group_seating', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 22, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 3, portion: 4 },
    address: '雲林縣斗六市大同路112號', latitude: 23.7102, longitude: 120.5419, peakLevel: 'high',
  },
  {
    id: 'yt-20', name: '溫度咖哩', priceRange: '$$', priceMinTwd: 140, priceMaxTwd: 210,
    rating: 4.7, reviewCount: 410, tags: ['香料咖哩', '唐揚雞排'],
    cuisines: ['japanese'], categories: ['rice', 'fried'], dietaryTags: [],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 30, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 4 },
    address: '雲林縣斗六市鎮南路166號', latitude: 23.6997, longitude: 120.5386, peakLevel: 'low',
  },
  {
    id: 'yt-21', name: '隱の咖哩丼', priceRange: '$$', priceMinTwd: 135, priceMaxTwd: 205,
    rating: 4.5, reviewCount: 350, tags: ['日式小木屋', '酥脆炸豬排'],
    cuisines: ['japanese'], categories: ['rice', 'fried'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 30, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 4 },
    address: '雲林縣斗六市上海路90號', latitude: 23.7089, longitude: 120.5376, peakLevel: 'low',
  },
  {
    id: 'yt-22', name: '日劇裡的燒餃子', priceRange: '$', priceMinTwd: 75, priceMaxTwd: 135,
    rating: 4.5, reviewCount: 520, tags: ['冰花煎餃', '府前街排隊店'],
    cuisines: ['chinese', 'japanese'], categories: ['noodle', 'fried'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 25, deliverySupported: false,
    sensoryProfile: { warmth: 4, richness: 4, portion: 3 },
    address: '雲林縣斗六市府前街4號', latitude: 23.7085, longitude: 120.5432, peakLevel: 'high',
  },
  {
    id: 'yt-23', name: '林董鍋貼', priceRange: '$', priceMinTwd: 60, priceMaxTwd: 115,
    rating: 4.3, reviewCount: 430, tags: ['斗六宵夜首選', '現煎鍋貼'],
    cuisines: ['chinese', 'taiwanese'], categories: ['noodle', 'soup'], dietaryTags: ['no_beef'],
    diningFeatures: ['quick_service', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['dinner', 'late_night'], isSpicy: false, avgDiningMinutes: 20, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 4 },
    address: '雲林縣斗六市中山路169號', latitude: 23.7064, longitude: 120.5408, peakLevel: 'medium',
  },
  {
    id: 'yt-24', name: '番薯仔炊仔飯', priceRange: '$', priceMinTwd: 50, priceMaxTwd: 95,
    rating: 4.2, reviewCount: 1650, tags: ['斗六傳統炊飯', '銅板古早味'],
    cuisines: ['taiwanese'], categories: ['rice', 'soup'], dietaryTags: ['no_beef'],
    diningFeatures: ['quick_service', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 20, deliverySupported: false,
    sensoryProfile: { warmth: 4, richness: 3, portion: 3 },
    address: '雲林縣斗六市中正路89號', latitude: 23.7091, longitude: 120.5439, peakLevel: 'medium',
  },
  {
    id: 'yt-25', name: '老街碗粿', priceRange: '$', priceMinTwd: 45, priceMaxTwd: 90,
    rating: 4.4, reviewCount: 2400, tags: ['太平老街名店', '招牌蛋飯'],
    cuisines: ['taiwanese'], categories: ['rice', 'soup'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['breakfast', 'lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 20, deliverySupported: false,
    sensoryProfile: { warmth: 4, richness: 3, portion: 3 },
    address: '雲林縣斗六市太平路122號', latitude: 23.7081, longitude: 120.5426, peakLevel: 'medium',
  },
  {
    id: 'yt-26', name: '鄧肉圓 中山店', priceRange: '$', priceMinTwd: 50, priceMaxTwd: 100,
    rating: 4.4, reviewCount: 680, tags: ['中山路文青店', '川麻脆皮肉圓'],
    cuisines: ['taiwanese'], categories: ['fried', 'soup'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: true, avgDiningMinutes: 20, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 3 },
    address: '雲林縣斗六市中山路316號', latitude: 23.6996, longitude: 120.5364, peakLevel: 'medium',
  },
  {
    id: 'yt-27', name: '翔美蔬食養生素食', priceRange: '$', priceMinTwd: 90, priceMaxTwd: 160,
    rating: 4.4, reviewCount: 210, tags: ['藥膳素食鍋', '暖胃熱湯'],
    cuisines: ['taiwanese'], categories: ['hotpot', 'soup'],
    dietaryTags: ['vegetarian', 'low_fat', 'gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 30, deliverySupported: false,
    sensoryProfile: { warmth: 5, richness: 2, portion: 4 },
    address: '雲林縣斗六市成功路201-1號', latitude: 23.7026, longitude: 120.5365, peakLevel: 'low',
  },
  {
    id: 'yt-28', name: '吳記肉圓', priceRange: '$', priceMinTwd: 45, priceMaxTwd: 90,
    rating: 4.5, reviewCount: 1850, tags: ['70年巷弄老店', '獨門米醬'],
    cuisines: ['taiwanese'], categories: ['fried', 'soup'], dietaryTags: ['no_beef'],
    diningFeatures: ['quick_service', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['breakfast', 'lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 18, deliverySupported: false,
    sensoryProfile: { warmth: 4, richness: 3, portion: 3 },
    address: '雲林縣斗六市愛國街21巷10號', latitude: 23.7088, longitude: 120.5413, peakLevel: 'medium',
  },
];

export const YUNTECH_SHOWCASE_RESTAURANTS: readonly RestaurantCardDTO[] =
  RAW_SEEDS.map(createShowcaseItem);
