# SPEC.md: What2Eat 系統藍圖與規格 (System Blueprint)

> 本文件依據 AgentOS L3 工作流規範，記錄系統架構、跨平台技術決策、Figma 協作協議與資料契約。

## 1. 系統願景與設計哲學 (Vision & Core Philosophy)
解決日常外食「選擇困難 (Choice Overload)」、「決策拖延症 (Procrastination)」與「社交避責 (Diffusion of Responsibility)」的跨平台輕量化決策輔助工具。
- **極致減法**：單次推薦 $\le 3 \sim 5$ 家或二選一對決，30 秒內結束決策折磨。
- **責任外包**：以系統演算法代罪羔羊機制（Scapegoat Wheel）化解群體聚餐避責心理。

## 2. 既有資產與設計 SSOT (Knowledge & Design Pointers)
- **領域研究筆記**：`C:/Users/leoja/project/Obsidian Knowledge base/02-Areas/Coursework/設計市場學/簡報概念彙整_外食日常的集體癱瘓.md`
- **Figma 雲端檔案**：`b11212044's team / What2Eat UI`（已透過 `figma_figma` MCP 雙向打通）
  - `🎨 Exploration`：設計師發散與 AI 初稿塗鴉區
  - `🚀 Ready for Dev`：唯一正式開發交付區（需具備 Auto Layout 與 4 種狀態）
  - `📦 Design Tokens`：3 級 Token 變數階層（Global ➔ Semantic ➔ Component）與 8pt 間距系統
- **組員實戰與視覺指南**：`C:/Users/leoja/project/repos/What2Eat/DESIGNER_GUIDE.html`
- **設計標竿**：Apple Design Award 獲獎作品《Crouton》（留白與高效率互動）、Mobbin 真實生產卡片。

## 3. 客戶端專案目錄拓撲與 4 大基礎封裝組件 (Design System Architecture)

### 3.1 專案目錄分層拓撲 (Separation of Concerns)
```text
What2Eat/
├── src/
│   ├── components/            # UI 視圖層
│   │   ├── primitives/        # 【4大基礎封裝積木】(AppScreen, AppText, AppButton, AppCard)
│   │   └── composite/         # 複合業務組件 (RestaurantCard, ScapegoatWheel)
│   ├── screens/               # 【完整頁面容器】(HomeScreen, DecisionScreen, ResultScreen)
│   ├── navigation/            # 【路由架構】React Navigation (Native Stack, types.ts)
│   ├── store/                 # 【全域狀態】Zustand (useFoodStore.ts 抽籤/歷史持久化)
│   ├── theme/                 # 【設計變數實作】(colors.ts, spacing.ts 支援深淺色)
│   ├── types/                 # 【資料契約 SSOT】(restaurant.dto.ts)
│   ├── hooks/                 # 【業務邏輯與演算法】(useDecisionEngine, useLocation)
│   └── api/                   # 【資料源隔離】(mockRestaurants.ts 雲科 15 筆美食種子庫)
├── tests/                     # 自動化驗證 (單元測試與型別檢查)
├── AGENTS.md                  # 專案領域守護憲法 (<= 50 行)
├── CONTEXT.md                 # 30 秒交接暫存器 (<= 60 行)
└── SPEC.md                    # 本系統規格藍圖
```

### 3.2 4 大基礎防呆積木（`src/components/primitives/`）
為杜絕後續 Agent 裸寫組件產生跨端 Bug，系統建立 4 大基礎防呆積木：
1. **`AppScreen`**：自動包裹 `SafeAreaView`、`KeyboardAvoidingView`（`Platform.OS` 自動分流 padding/height）、`ScrollView` 與 `BackHandler`。
2. **`AppText`**：自動注入 `includeFontPadding: false` 與 `textAlignVertical: 'center'`，徹底根除 Android 中文字體偏心與裁切。
3. **`AppButton` / `AppPressable`**：強制內建 `hitSlop` 確保觸控熱區 $\ge 44 \sim 48\text{ px}$，自動提供原生點擊反饋。
4. **`AppCard`**：自動打包 iOS 模糊陰影（`shadow*`）與 Android `elevation: 4`，配置顯式背景色避免圓角裁切失真。

## 4. 跨平台包容性設計與雙端行為分流 (Platform Parity Matrix)
1. **返回導航 (Back Navigation)**：
   - UI 端：所有彈窗與子視圖左上角/右上角一律繪製顯式關閉圖示 (`✕` / `<`)。
   - 代碼端：`AppScreen` 統一監聽 Android 原生 `BackHandler`。
2. **定位權限軟提示 (GPS Soft Ask & Fallback)**：
   - 禁止冷啟動強索權限。在首頁彈出自製軟提示說明「為計算步行 5 分鐘美食需要定位」。
   - 若使用者拒絕，介面優雅降級為「手動選擇校區/地標（如：雲科大校門口、大禮堂、宿舍區）」。
3. **外部地圖呼叫 (Deep Linking)**：
   - 統一使用通用規格 `https://www.google.com/maps/search/?api=1&query=餐廳名稱`，雙端自動調度原生 Google Maps 或 Apple Maps。
4. **房間分享 (Share Sheet)**：
   - 調用系統原生 `Share.share()`，介面同步提供「📋 一鍵複製房號」保底按鈕。

## 5. 第一版資料模型契約 (Data Contract - Restaurant Card)
```typescript
export interface RestaurantCardDTO {
  id: string;
  name: string;             // 店名 (預留 4~15 字空間)
  walkingTimeMinutes: number;// 預估步行時間 (例如: 5 -> 顯示 "🚶 5 分鐘")
  priceRange: '$' | '$$' | '$$$'; // 價格區間 ($: 100內, $$: 100~200)
  rating: number;           // Google 評分 (例如: 4.4)
  reviewCount: number;      // 評論數 (例如: 120)
  tags: string[];           // 情境標籤 1~2 個 (例如: ["免排隊", "冷氣開放"])
  imageUrl: string;         // 主圖 URL (標準 16:9 比例容器)
  latitude: number;
  longitude: number;
}
```
