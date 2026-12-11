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
  const openMinute = mealSlots.includes('breakfast') ? 390 : 630;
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
    id: 'yt-01', name: '龍潭路阿嬤滷肉飯', priceRange: '$', priceMinTwd: 45, priceMaxTwd: 95,
    rating: 4.4, reviewCount: 380, tags: ['百元吃飽', '出餐快'],
    cuisines: ['taiwanese'], categories: ['rice', 'soup'], dietaryTags: ['no_beef'],
    diningFeatures: ['quick_service', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 20, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 4 },
    address: '雲林縣斗六市龍潭路 12 號', latitude: 23.6968, longitude: 120.5341, peakLevel: 'high',
  },
  {
    id: 'yt-02', name: '雲科素食自助健康餐', priceRange: '$', priceMinTwd: 65, priceMaxTwd: 115,
    rating: 4.5, reviewCount: 210, tags: ['純素友善', '少油減脂'],
    cuisines: ['taiwanese'], categories: ['bento', 'light'],
    dietaryTags: ['vegetarian', 'low_fat', 'gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 25, deliverySupported: false,
    sensoryProfile: { warmth: 3, richness: 1, portion: 3 },
    address: '雲林縣斗六市龍潭南路 36 號', latitude: 23.6955, longitude: 120.5328, peakLevel: 'medium',
  },
  {
    id: 'yt-03', name: '舒肥肌力輕食碗', priceRange: '$$', priceMinTwd: 115, priceMaxTwd: 175,
    rating: 4.6, reviewCount: 295, tags: ['高蛋白減脂', '冷氣開放'],
    cuisines: ['american', 'taiwanese'], categories: ['light', 'bento', 'rice'],
    dietaryTags: ['low_fat', 'gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 25, deliverySupported: true,
    sensoryProfile: { warmth: 2, richness: 1, portion: 3 },
    address: '雲林縣斗六市中山路 288 號', latitude: 23.6991, longitude: 120.5356, peakLevel: 'low',
  },
  {
    id: 'yt-04', name: '一町目博多豚骨拉麵', priceRange: '$$', priceMinTwd: 150, priceMaxTwd: 240,
    rating: 4.5, reviewCount: 510, tags: ['濃郁熱湯', '冷氣開放'],
    cuisines: ['japanese'], categories: ['noodle', 'soup'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'group_seating', 'dine_in', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 35, deliverySupported: true,
    sensoryProfile: { warmth: 5, richness: 4, portion: 4 },
    address: '雲林縣斗六市中山路 315 號', latitude: 23.6996, longitude: 120.5364, peakLevel: 'high', closedDays: [1],
  },
  {
    id: 'yt-05', name: '和風炭烤親子丼飯', priceRange: '$$', priceMinTwd: 110, priceMaxTwd: 165,
    rating: 4.3, reviewCount: 190, tags: ['不吃牛首選', '免排隊'],
    cuisines: ['japanese'], categories: ['rice', 'bento'], dietaryTags: ['no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 25, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 3, portion: 4 },
    address: '雲林縣斗六市龍潭北路 18 號', latitude: 23.6974, longitude: 120.5352, peakLevel: 'low',
  },
  {
    id: 'yt-06', name: '首爾歐巴韓式石鍋拌飯', priceRange: '$$', priceMinTwd: 130, priceMaxTwd: 195,
    rating: 4.4, reviewCount: 340, tags: ['韓式微辣', '聚餐舒適'],
    cuisines: ['korean'], categories: ['rice', 'hotpot'], dietaryTags: ['no_pork'],
    diningFeatures: ['air_conditioned', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: true, avgDiningMinutes: 35, deliverySupported: true,
    sensoryProfile: { warmth: 5, richness: 4, portion: 4 },
    address: '雲林縣斗六市中堅西路 85 號', latitude: 23.7012, longitude: 120.5322, peakLevel: 'medium',
  },
  {
    id: 'yt-07', name: '釜山雙拼韓式炸雞屋', priceRange: '$$', priceMinTwd: 135, priceMaxTwd: 220,
    rating: 4.3, reviewCount: 420, tags: ['宵夜炸物', '室友合點'],
    cuisines: ['korean'], categories: ['fried', 'rice'], dietaryTags: ['no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['dinner', 'late_night'], isSpicy: true, avgDiningMinutes: 35, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 5, portion: 5 },
    address: '雲林縣斗六市大同路 168 號', latitude: 23.7025, longitude: 120.5378, peakLevel: 'medium',
  },
  {
    id: 'yt-08', name: '老街美式厚牛漢堡', priceRange: '$$', priceMinTwd: 145, priceMaxTwd: 230,
    rating: 4.6, reviewCount: 465, tags: ['考完慰勞', '美式漢堡'],
    cuisines: ['american'], categories: ['fried', 'light'], dietaryTags: ['no_pork'],
    diningFeatures: ['air_conditioned', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 35, deliverySupported: true,
    sensoryProfile: { warmth: 3, richness: 5, portion: 5 },
    address: '雲林縣斗六市人文路 42 號', latitude: 23.6932, longitude: 120.5382, peakLevel: 'low',
  },
  {
    id: 'yt-09', name: '托斯卡尼義式紅白醬麵館', priceRange: '$$', priceMinTwd: 130, priceMaxTwd: 210,
    rating: 4.4, reviewCount: 280, tags: ['奶素可選', '冷氣聚餐'],
    cuisines: ['italian'], categories: ['noodle', 'rice'], dietaryTags: ['vegetarian', 'no_beef'],
    diningFeatures: ['air_conditioned', 'group_seating', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 35, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 4 },
    address: '雲林縣斗六市大學路三段 190 號', latitude: 23.6951, longitude: 120.5372, peakLevel: 'medium',
  },
  {
    id: 'yt-10', name: '拿坡里窯烤薄脆披薩', priceRange: '$$$', priceMinTwd: 210, priceMaxTwd: 360,
    rating: 4.7, reviewCount: 315, tags: ['小組慶功', '義式手作'],
    cuisines: ['italian'], categories: ['light', 'fried'], dietaryTags: ['vegetarian'],
    diningFeatures: ['air_conditioned', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 45, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 5 },
    address: '雲林縣斗六市中正路 112 號', latitude: 23.7041, longitude: 120.5391, peakLevel: 'low',
  },
  {
    id: 'yt-11', name: '清邁泰式打拋雞飯', priceRange: '$', priceMinTwd: 85, priceMaxTwd: 130,
    rating: 4.5, reviewCount: 390, tags: ['酸辣開胃', '無麩米食'],
    cuisines: ['southeast_asian'], categories: ['rice'], dietaryTags: ['gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: true, avgDiningMinutes: 25, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 3, portion: 4 },
    address: '雲林縣斗六市龍潭路 48 號', latitude: 23.6971, longitude: 120.5335, peakLevel: 'high',
  },
  {
    id: 'yt-12', name: '西貢清爽牛肉河粉', priceRange: '$', priceMinTwd: 95, priceMaxTwd: 145,
    rating: 4.4, reviewCount: 245, tags: ['無麩米線', '減脂清湯'],
    cuisines: ['southeast_asian'], categories: ['noodle', 'soup'], dietaryTags: ['low_fat', 'gluten_free', 'no_pork'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 25, deliverySupported: true,
    sensoryProfile: { warmth: 5, richness: 2, portion: 3 },
    address: '雲林縣斗六市中山路 254 號', latitude: 23.6987, longitude: 120.5349, peakLevel: 'medium',
  },
  {
    id: 'yt-13', name: '旺角脆皮燒臘茶餐廳', priceRange: '$$', priceMinTwd: 105, priceMaxTwd: 160,
    rating: 4.3, reviewCount: 330, tags: ['外帶快速', '港式燒鴨'],
    cuisines: ['hong_kong'], categories: ['rice', 'bento'], dietaryTags: ['no_beef'],
    diningFeatures: ['quick_service', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 22, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 4 },
    address: '雲林縣斗六市鎮南路 95 號', latitude: 23.7008, longitude: 120.5401, peakLevel: 'medium',
  },
  {
    id: 'yt-14', name: '川味紅油抄手牛肉麵', priceRange: '$$', priceMinTwd: 115, priceMaxTwd: 185,
    rating: 4.5, reviewCount: 410, tags: ['麻辣過癮', '不吃豬'],
    cuisines: ['chinese', 'taiwanese'], categories: ['noodle', 'soup'], dietaryTags: ['no_pork'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'group_seating', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: true, avgDiningMinutes: 28, deliverySupported: true,
    sensoryProfile: { warmth: 5, richness: 4, portion: 4 },
    address: '雲林縣斗六市大學路三段 118 號', latitude: 23.6946, longitude: 120.5361, peakLevel: 'medium',
  },
  {
    id: 'yt-15', name: '學餐一樓活力自助餐', priceRange: '$', priceMinTwd: 60, priceMaxTwd: 105,
    rating: 4.0, reviewCount: 155, tags: ['校內免走遠', '素食夾菜'],
    cuisines: ['taiwanese'], categories: ['bento', 'campus_canteen', 'rice'],
    dietaryTags: ['vegetarian', 'low_fat', 'gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 18, deliverySupported: false,
    sensoryProfile: { warmth: 3, richness: 2, portion: 4 },
    address: '雲林科技大學學生活動中心 1F', latitude: 23.6964, longitude: 120.5334, peakLevel: 'high', closedDays: [0, 6],
  },
  {
    id: 'yt-16', name: '大禮堂旁木盆鮮蔬沙拉', priceRange: '$$', priceMinTwd: 120, priceMaxTwd: 175,
    rating: 4.6, reviewCount: 175, tags: ['生酮減脂', '純素可調'],
    cuisines: ['american', 'other'], categories: ['light', 'beverage'],
    dietaryTags: ['vegetarian', 'low_fat', 'gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 22, deliverySupported: true,
    sensoryProfile: { warmth: 1, richness: 1, portion: 2 },
    address: '雲林縣斗六市龍潭路 72 號', latitude: 23.6959, longitude: 120.5324, peakLevel: 'low',
  },
  {
    id: 'yt-17', name: '龍潭脆皮雞腿便當專賣', priceRange: '$', priceMinTwd: 85, priceMaxTwd: 120,
    rating: 4.2, reviewCount: 310, tags: ['月底救星', '份量大'],
    cuisines: ['taiwanese'], categories: ['bento', 'rice', 'fried'], dietaryTags: ['no_beef', 'no_pork'],
    diningFeatures: ['quick_service', 'solo_friendly', 'takeout', 'dine_in'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 20, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 5 },
    address: '雲林縣斗六市龍潭路 31 號', latitude: 23.6969, longitude: 120.5339, peakLevel: 'high',
  },
  {
    id: 'yt-18', name: '金湯小鍋一人獨享涮涮鍋', priceRange: '$$', priceMinTwd: 150, priceMaxTwd: 220,
    rating: 4.4, reviewCount: 260, tags: ['熱湯暖胃', '無麩原肉'],
    cuisines: ['taiwanese', 'japanese'], categories: ['hotpot', 'soup'], dietaryTags: ['low_fat', 'gluten_free'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'group_seating', 'dine_in', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner', 'late_night'], isSpicy: false, avgDiningMinutes: 40, deliverySupported: false,
    sensoryProfile: { warmth: 5, richness: 2, portion: 4 },
    address: '雲林縣斗六市中山路 340 號', latitude: 23.7001, longitude: 120.5369, peakLevel: 'medium',
  },
  {
    id: 'yt-19', name: '雲科後門現煎粉漿蛋餅', priceRange: '$', priceMinTwd: 40, priceMaxTwd: 85,
    rating: 4.5, reviewCount: 270, tags: ['早八必吃', '銅板價'],
    cuisines: ['taiwanese'], categories: ['breakfast', 'beverage'], dietaryTags: ['vegetarian', 'no_beef'],
    diningFeatures: ['quick_service', 'solo_friendly', 'takeout', 'mobile_pay'],
    mealSlots: ['breakfast', 'lunch'], isSpicy: false, avgDiningMinutes: 15, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 3, portion: 2 },
    address: '雲林縣斗六市龍潭北路 6 號', latitude: 23.6976, longitude: 120.5345, peakLevel: 'low',
  },
  {
    id: 'yt-20', name: '昭和厚切炸豬排咖哩飯', priceRange: '$$', priceMinTwd: 135, priceMaxTwd: 195,
    rating: 4.5, reviewCount: 360, tags: ['日式咖哩', '免排隊'],
    cuisines: ['japanese'], categories: ['rice', 'fried'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 30, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 4 },
    address: '雲林縣斗六市中山路 272 號', latitude: 23.6989, longitude: 120.5353, peakLevel: 'low',
  },
  {
    id: 'yt-21', name: '北方手工高麗菜水餃館', priceRange: '$', priceMinTwd: 65, priceMaxTwd: 115,
    rating: 4.3, reviewCount: 230, tags: ['十顆飽足', '酸辣湯'],
    cuisines: ['chinese'], categories: ['noodle', 'soup'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 22, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 3, portion: 3 },
    address: '雲林縣斗六市中堅西路 55 號', latitude: 23.7009, longitude: 120.5333, peakLevel: 'medium',
  },
  {
    id: 'yt-22', name: '深夜龍潭鹽酥雞鹹水雞', priceRange: '$', priceMinTwd: 70, priceMaxTwd: 150,
    rating: 4.4, reviewCount: 305, tags: ['宵夜首選', '減脂鹹水雞'],
    cuisines: ['taiwanese'], categories: ['fried', 'light'],
    dietaryTags: ['low_fat', 'gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['quick_service', 'takeout', 'mobile_pay'],
    mealSlots: ['dinner', 'late_night'], isSpicy: true, avgDiningMinutes: 15, deliverySupported: true,
    sensoryProfile: { warmth: 2, richness: 3, portion: 3 },
    address: '雲林縣斗六市龍潭路 58 號', latitude: 23.6972, longitude: 120.5331, peakLevel: 'medium',
  },
  {
    id: 'yt-23', name: '大草原早午餐潛艇堡', priceRange: '$$', priceMinTwd: 95, priceMaxTwd: 155,
    rating: 4.4, reviewCount: 198, tags: ['清爽低卡', '早午餐'],
    cuisines: ['american'], categories: ['breakfast', 'light', 'beverage'],
    dietaryTags: ['low_fat', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['breakfast', 'lunch'], isSpicy: false, avgDiningMinutes: 25, deliverySupported: true,
    sensoryProfile: { warmth: 2, richness: 2, portion: 3 },
    address: '雲林縣斗六市成功二街 21 號', latitude: 23.6944, longitude: 120.5319, peakLevel: 'low',
  },
  {
    id: 'yt-24', name: '南洋綠咖哩椰香麵飯', priceRange: '$$', priceMinTwd: 120, priceMaxTwd: 180,
    rating: 4.5, reviewCount: 225, tags: ['香辣下飯', '無牛無豬'],
    cuisines: ['southeast_asian'], categories: ['rice', 'noodle'],
    dietaryTags: ['gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: true, avgDiningMinutes: 26, deliverySupported: true,
    sensoryProfile: { warmth: 4, richness: 4, portion: 4 },
    address: '雲林縣斗六市龍潭路 88 號', latitude: 23.6975, longitude: 120.5326, peakLevel: 'low',
  },
  {
    id: 'yt-25', name: '青禾蔬食拉麵湯屋', priceRange: '$$', priceMinTwd: 115, priceMaxTwd: 165,
    rating: 4.6, reviewCount: 185, tags: ['全素熱湯', '冷氣舒適'],
    cuisines: ['japanese', 'taiwanese'], categories: ['noodle', 'soup'],
    dietaryTags: ['vegetarian', 'low_fat', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 28, deliverySupported: false,
    sensoryProfile: { warmth: 5, richness: 2, portion: 3 },
    address: '雲林縣斗六市民生南路 142 號', latitude: 23.7019, longitude: 120.5359, peakLevel: 'low',
  },
  {
    id: 'yt-26', name: '中正路港式波羅冰室', priceRange: '$', priceMinTwd: 75, priceMaxTwd: 135,
    rating: 4.3, reviewCount: 215, tags: ['港式下午茶', '公仔麵'],
    cuisines: ['hong_kong'], categories: ['noodle', 'dessert', 'beverage'], dietaryTags: ['no_beef'],
    diningFeatures: ['air_conditioned', 'group_seating', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['breakfast', 'lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 25, deliverySupported: true,
    sensoryProfile: { warmth: 3, richness: 4, portion: 3 },
    address: '雲林縣斗六市中正路 78 號', latitude: 23.7032, longitude: 120.5384, peakLevel: 'low',
  },
  {
    id: 'yt-27', name: '四川巴適麻辣燙', priceRange: '$$', priceMinTwd: 100, priceMaxTwd: 170,
    rating: 4.4, reviewCount: 290, tags: ['自選蔬菜', '麻辣過癮'],
    cuisines: ['chinese'], categories: ['hotpot', 'soup', 'light'], dietaryTags: ['no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner', 'late_night'], isSpicy: true, avgDiningMinutes: 28, deliverySupported: true,
    sensoryProfile: { warmth: 5, richness: 4, portion: 4 },
    address: '雲林縣斗六市龍潭路 41 號', latitude: 23.697, longitude: 120.5337, peakLevel: 'high',
  },
  {
    id: 'yt-28', name: '學餐二樓豆花輕茶飲', priceRange: '$', priceMinTwd: 45, priceMaxTwd: 85,
    rating: 4.2, reviewCount: 140, tags: ['飯後甜點', '無麩素食'],
    cuisines: ['taiwanese', 'other'], categories: ['dessert', 'beverage', 'campus_canteen'],
    dietaryTags: ['vegetarian', 'low_fat', 'gluten_free', 'no_beef', 'no_pork'],
    diningFeatures: ['air_conditioned', 'quick_service', 'solo_friendly', 'dine_in', 'takeout', 'mobile_pay'],
    mealSlots: ['lunch', 'dinner'], isSpicy: false, avgDiningMinutes: 15, deliverySupported: false,
    sensoryProfile: { warmth: 1, richness: 1, portion: 1 },
    address: '雲林科技大學學生活動中心 2F', latitude: 23.6965, longitude: 120.5336, peakLevel: 'low', closedDays: [0, 6],
  },
];

export const YUNTECH_SHOWCASE_RESTAURANTS: readonly RestaurantCardDTO[] =
  RAW_SEEDS.map(createShowcaseItem);
