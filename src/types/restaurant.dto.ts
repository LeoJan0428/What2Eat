/**
 * What2Eat 餐廳卡片與決策引擎資料契約 (Data Contract SSOT)
 * 嚴格遵循 SPEC.md 規範，全專案禁止使用 any 逃避校驗
 */

export type PriceRange = '$' | '$$' | '$$$';

export type CuisineType =
  | 'taiwanese'
  | 'japanese'
  | 'korean'
  | 'american'
  | 'italian'
  | 'southeast_asian'
  | 'hong_kong'
  | 'chinese'
  | 'other';

export type DietaryTag =
  | 'vegetarian'
  | 'low_fat'
  | 'gluten_free'
  | 'no_beef'
  | 'no_pork';

export type FoodCategory =
  | 'rice'
  | 'noodle'
  | 'bento'
  | 'hotpot'
  | 'light'
  | 'fried'
  | 'soup'
  | 'breakfast'
  | 'dessert'
  | 'beverage'
  | 'campus_canteen';

export type DiningFeature =
  | 'air_conditioned'
  | 'quick_service'
  | 'solo_friendly'
  | 'group_seating'
  | 'dine_in'
  | 'takeout'
  | 'mobile_pay';

export type MealSlot = 'breakfast' | 'brunch' | 'lunch' | 'dinner' | 'late_night';

export type TravelMode = 'walk' | 'scooter';

export type SpicePreference = 'any' | 'no_spicy' | 'spicy_only';

export type DataSourceKind = 'curated' | 'osm' | 'custom';

export type DietaryConfidence = 'verified' | 'estimated';

export type CampusBuildingId =
  | 'management'
  | 'engineering'
  | 'design'
  | 'humanities'
  | 'dorm'
  | 'main_gate';

export type CrowdLevel = 'low' | 'medium' | 'high';

export interface GeoPoint {
  latitude: number;
  longitude: number;
  label: string;
}

export interface OpeningWindow {
  /** 星期幾（0 = 週日, 1 = 週一 ... 6 = 週六） */
  dayOfWeek: number;
  /** 營業開始分鐘數（從 00:00 起算，例如 11:00 = 660） */
  openMinute: number;
  /** 營業結束分鐘數（從 00:00 起算，例如 20:30 = 1230） */
  closeMinute: number;
}

export interface PeakCrowdSlot {
  /** 尖峰開始分鐘數（從 00:00 起算，例如 12:00 = 720） */
  startMinute: number;
  /** 尖峰結束分鐘數（從 00:00 起算，例如 12:35 = 755） */
  endMinute: number;
  level: CrowdLevel;
}

export interface SensoryProfile {
  /** 1 = 清爽冰涼, 5 = 熱湯鍋物 */
  warmth: 1 | 2 | 3 | 4 | 5;
  /** 1 = 清淡, 5 = 重口炸物 */
  richness: 1 | 2 | 3 | 4 | 5;
  /** 1 = 輕食省錢, 5 = 吃好犒賞 */
  portion: 1 | 2 | 3 | 4 | 5;
}

export interface RestaurantCardDTO {
  id: string;
  name: string;                    // 店名 (預留 4~15 字空間)
  walkingTimeMinutes: number;      // 依當前起點與交通方式動態換算之時間 (分鐘)
  priceRange: PriceRange;          // 價格區間 ($: 0~200, $$: 200~400, $$$: 400+)
  priceMinTwd: number;             // 最低消費 (TWD)
  priceMaxTwd: number;             // 最高常見消費 (TWD)
  rating: number | null;           // Google 評分（OSM 免卡資料源為 null）
  reviewCount: number | null;      // 評論數（OSM 免卡資料源為 null）
  tags: string[];                  // 情境標籤 1~2 個 (例如: ["免排隊", "冷氣開放"])
  cuisines: CuisineType[];         // 料理菜系（台/日/韓/美/義/東南亞/港/中/其他）
  categories: FoodCategory[];      // 餐點類別（供 F2 反向否決使用）
  dietaryTags: DietaryTag[];       // 飲食需求標籤（素食、減脂、無麩質、不吃牛、不吃豬）
  diningFeatures: DiningFeature[]; // 用餐環境與機能（冷氣、快餐、一人友善、聚餐、內用/外帶、行動支付）
  mealSlots: MealSlot[];           // 適用餐期（早餐、早午餐、午餐、晚餐、宵夜）
  isSpicy: boolean;                // 是否偏辣（供忌辣／愛辣篩選使用）
  openWindows: OpeningWindow[];    // 營業時間窗口（供 F20 公休過濾使用）
  peakCrowdSlots: PeakCrowdSlot[]; // 尖峰擁擠權重（供 F30 時段避塞使用）
  avgDiningMinutes: number;        // 預估餐點等待與用餐時長（分鐘，供等待時長篩選使用）
  deliverySupported: boolean;      // 是否支援外送／外帶出口（供 F28 使用）
  imageUrl: string | null;         // 主圖 URL（OSM 免卡資料源為 null）
  mealPhotoUrl?: string;           // 盲圖模式用純餐點實拍圖 URL（供 F19 使用）
  sensoryProfile: SensoryProfile;  // 體感三維度（供 F17 滑桿加權使用）
  dataSource: DataSourceKind;      // 資料來源識別（curated | osm | custom）
  dietaryConfidence: DietaryConfidence; // 飲食標籤信心度（精裝實標 | 關鍵字推測）
  address?: string;                // 店家地址（選填）
  latitude: number;                // 緯度
  longitude: number;               // 經度
}

export type DecisionEntryMode = 'solo' | 'group';

export type SoloGameMode = 'top3' | 'tournament' | 'wheel';

export type GroupGameMode = 'cake_531' | 'star_budget' | 'wheel_fallback';

export interface FilterCriteria {
  /** 硬過濾：必須同時符合的飲食標籤（素食、減脂、無麩質、不吃牛、不吃豬） */
  requiredDietary: DietaryTag[];
  /** 硬過濾：排除的餐點類別（F2 絕不吃） */
  excludedCategories: FoodCategory[];
  /** 硬過濾：排除的料理菜系 */
  excludedCuisines?: CuisineType[];
  /** 軟偏好／優先匹配：想吃的料理菜系（日/韓/美/義/台/東南亞/港/中） */
  preferredCuisines?: CuisineType[];
  /** 硬過濾：永久封印店家 ID（F26） */
  blockedRestaurantIds: string[];
  /** 硬過濾：單餐最高預算上限（TWD） */
  maxPriceTwd?: number;
  /** 硬過濾：允許的價格級距 */
  priceRanges?: PriceRange[];
  /** 硬過濾：目標用餐時間（分鐘數）與星期 */
  openAtMinute?: number;
  dayOfWeek?: number;
  /** 硬過濾：限定餐期（早餐/早午餐/午餐/晚餐/宵夜） */
  mealSlot?: MealSlot;
  /** 硬過濾：辣度偏好 */
  spicePreference?: SpicePreference;
  /** 軟偏好：必備或優先用餐機能（冷氣、行動支付、一人友善等） */
  requiredFeatures?: DiningFeature[];
  /** 軟加權：任意出發點座標（GPS 目前位置或手動搜尋地點） */
  origin?: GeoPoint;
  /** 軟加權：預設校區／教學館起點（向後相容 F29/F4） */
  campusOrigin?: CampusBuildingId;
  /** 交通方式：步行或騎車（換算通勤時間） */
  travelMode?: TravelMode;
  /** 軟加權：最大可接受通勤時間（分鐘） */
  maxTravelMinutes?: number;
  /** 軟加權：是否避開尖峰擁擠（F30） */
  avoidPeakCrowd: boolean;
  /** 軟加權：最大可接受餐點等待時長（分鐘） */
  maxWaitMinutes?: number;
  /** @deprecated 保留相容，請優先使用 maxWaitMinutes */
  availableMinutes?: number;
  /** 軟加權：過去 3 天吃過的店家 ID（F3 防膩降權） */
  recentRestaurantIds: string[];
  /** 軟加權：偏好情境標籤（F1/F18） */
  preferredTags: string[];
  /** 軟加權：體感目標（F17） */
  sensoryTarget?: Partial<SensoryProfile>;
}

export interface FilterResult {
  /** 依減法原則收斂為 3~5 家候選（若硬條件交集不足則誠實回傳實際筆數） */
  candidates: RestaurantCardDTO[];
  /** 依距離由近到遠篩選出的前 20 家可用店家（供無限換一批／輪盤重抽使用） */
  eligiblePool: RestaurantCardDTO[];
  /** 若因條件過嚴而自動放寬軟條件，記錄提示訊息供 UI 呈現 */
  relaxedNotes: string[];
  /** 通過硬過濾（未截斷至 3~5 家前）的總店家數 */
  totalMatchedBeforeCap: number;
}

export type RoomStatus = 'lobby' | 'veto' | 'voting' | 'resolved';
