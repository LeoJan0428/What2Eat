/**
 * What2Eat 餐廳卡片與決策引擎資料契約 (Data Contract SSOT)
 * 嚴格遵循 SPEC.md 規範，全專案禁止使用 any 逃避校驗
 */

export type PriceRange = '$' | '$$' | '$$$';

export type DietaryTag = 'vegetarian' | 'low_fat' | 'gluten_free';

export type FoodCategory =
  | 'rice'
  | 'noodle'
  | 'bento'
  | 'hotpot'
  | 'light'
  | 'fried'
  | 'beverage'
  | 'campus_canteen';

export type CampusBuildingId =
  | 'management'
  | 'engineering'
  | 'design'
  | 'humanities'
  | 'dorm'
  | 'main_gate';

export type CrowdLevel = 'low' | 'medium' | 'high';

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
  name: string;                  // 店名 (預留 4~15 字空間)
  walkingTimeMinutes: number;    // 預估步行時間 (例如: 5 -> 顯示 "🚶 5 分鐘")
  priceRange: PriceRange;        // 價格區間 ($: 100內, $$: 100~200, $$$: 200+)
  priceMinTwd: number;           // 最低消費 (TWD)
  priceMaxTwd: number;           // 最高常見消費 (TWD)
  rating: number;                // Google 評分 (例如: 4.4)
  reviewCount: number;           // 評論數 (例如: 120)
  tags: string[];                // 情境標籤 1~2 個 (例如: ["免排隊", "冷氣開放"])
  categories: FoodCategory[];    // 餐點類別（供 F2 反向否決使用）
  dietaryTags: DietaryTag[];     // 飲食需求硬標籤（素食、減脂、無麩質）
  openWindows: OpeningWindow[];  // 營業時間窗口（供 F20 公休過濾使用）
  peakCrowdSlots: PeakCrowdSlot[]; // 雲科作息尖峰權重（供 F30 時段避塞使用）
  avgDiningMinutes: number;      // 平均取餐＋用餐時間（供 F21 剩餘午休反推）
  deliverySupported: boolean;    // 是否支援外送／外帶出口（供 F28 使用）
  imageUrl: string;              // 主圖 URL (標準 16:9 比例容器)
  mealPhotoUrl?: string;         // 盲圖模式用純餐點實拍圖 URL（供 F19 使用）
  sensoryProfile: SensoryProfile;// 體感三維度（供 F17 滑桿加權使用）
  latitude: number;              // 緯度
  longitude: number;             // 經度
}

export type DecisionEntryMode = 'solo' | 'group';

export type SoloGameMode = 'top3' | 'tournament' | 'wheel';

export type GroupGameMode = 'cake_531' | 'star_budget' | 'wheel_fallback';

export interface FilterCriteria {
  /** 硬過濾：必須同時符合的飲食標籤（素食、減脂、無麩質） */
  requiredDietary: DietaryTag[];
  /** 硬過濾：排除的餐點類別（F2 絕不吃） */
  excludedCategories: FoodCategory[];
  /** 硬過濾：永久封印店家 ID（F26） */
  blockedRestaurantIds: string[];
  /** 硬過濾：單餐最高預算上限（TWD） */
  maxPriceTwd?: number;
  /** 硬過濾：允許的價格級距 */
  priceRanges?: PriceRange[];
  /** 硬過濾：目標用餐時間（分鐘數）與星期 */
  openAtMinute?: number;
  dayOfWeek?: number;
  /** 軟加權：出發校區／教學館起點（F29/F4） */
  campusOrigin: CampusBuildingId;
  /** 軟加權：是否避開午休尖峰擁擠（F30） */
  avoidPeakCrowd: boolean;
  /** 軟加權：剩餘可用午休分鐘數（F21） */
  availableMinutes?: number;
  /** 軟加權：過去 3 天吃過的店家 ID（F3 防膩降權） */
  recentRestaurantIds: string[];
  /** 軟加權：偏好情境標籤（F1/F18） */
  preferredTags: string[];
  /** 軟加權：體感目標（F17） */
  sensoryTarget?: Partial<SensoryProfile>;
}

export interface FilterResult {
  /** 永遠保證回傳 3~5 家候選（除非硬性飲食禁忌交集為 0） */
  candidates: RestaurantCardDTO[];
  /** 若因條件過嚴而自動放寬軟條件，記錄提示訊息供 UI 呈現 */
  relaxedNotes: string[];
}

export type RoomStatus = 'lobby' | 'veto' | 'voting' | 'resolved';
