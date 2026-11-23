/**
 * What2Eat 餐廳卡片資料傳輸物件契約 (Data Contract SSOT)
 * 嚴格遵循 SPEC.md 規範，全專案禁止使用 any 逃避校驗
 */
export interface RestaurantCardDTO {
  id: string;
  name: string;               // 店名 (預留 4~15 字空間)
  walkingTimeMinutes: number; // 預估步行時間 (例如: 5 -> 顯示 "🚶 5 分鐘")
  priceRange: '$' | '$$' | '$$$'; // 價格區間 ($: 100內, $$: 100~200, $$$: 200+)
  rating: number;             // Google 評分 (例如: 4.4)
  reviewCount: number;        // 評論數 (例如: 120)
  tags: string[];             // 情境標籤 1~2 個 (例如: ["免排隊", "冷氣開放"])
  imageUrl: string;           // 主圖 URL (標準 16:9 比例容器)
  latitude: number;           // 經度
  longitude: number;          // 緯度
}
