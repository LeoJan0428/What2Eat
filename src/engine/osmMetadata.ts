import type {
  CuisineType,
  DietaryTag,
  DiningFeature,
  FoodCategory,
  MealSlot,
  PeakCrowdSlot,
  PriceRange,
  SensoryProfile,
} from '../types/restaurant.dto';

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
  const isBrunch = /brunch|早午餐/.test(combined);
  const mealSlots: MealSlot[] = isBrunch
    ? ['breakfast', 'brunch', 'lunch']
    : categories.includes('breakfast')
      ? /咖啡|cafe|吐司|漢堡/.test(combined)
        ? ['breakfast', 'brunch', 'lunch']
        : ['breakfast', 'lunch']
      : /宵夜|鹽酥雞|永和豆漿|居酒屋/.test(combined)
        ? ['dinner', 'late_night']
        : ['lunch', 'dinner'];

  const isPremium =
    /牛排|燒肉|居酒屋|無菜單|buffet|吃到飽|鐵板燒|steak|izakaya/.test(combined);
  const isBudget =
    !isPremium && (amenity === 'fast_food' || /便當|小吃|早|麵/.test(combined));
  const priceRange: PriceRange = isPremium ? '$$$' : isBudget ? '$' : '$$';

  return {
    cuisines,
    categories,
    dietaryTags,
    diningFeatures,
    mealSlots,
    isSpicy,
    priceRange,
    priceMinTwd: isPremium ? 380 : isBudget ? 65 : 150,
    priceMaxTwd: isPremium ? 650 : isBudget ? 150 : 280,
    avgDiningMinutes: isPremium ? 45 : isBudget ? 20 : 30,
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
      isPremium ? '質感聚餐' : isBudget ? '平價快吃' : '內用舒適',
      cuisines[0] === 'taiwanese' ? '台式日常' : '異國風味',
    ],
  };
}
