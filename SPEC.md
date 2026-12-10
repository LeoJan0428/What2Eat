# SPEC.md: What2Eat 系統藍圖與規格 (System Blueprint)

> 本文件依據 AgentOS L3 工作流規範，記錄產品動線、三階段路線圖、系統架構決策 (ADR)、Figma 協作協議與資料契約。

## 1. 系統願景與設計哲學 (Vision & Core Philosophy)
解決大學生日常外食「選擇困難 (Choice Overload)」、「決策拖延症 (Procrastination)」與「社交避責 (Diffusion of Responsibility)」的跨平台輕量化決策輔助工具。
- **極致減法**：第一層引擎把雲科商圈濃縮至 $\le 3 \sim 5$ 家候選，第二層互動在 30 秒內逼出唯一解。
- **責任外包**：以系統演算法代罪羔羊機制（Scapegoat Wheel）與匿名投票化解群體聚餐避責心理。

## 2. 核心四步使用者動線 (4-Step User Flow)
1. **首頁雙模式入口**：使用者打開 App 即面臨單純二選一入口——「**單人決策**」或「**跨手機多人匿名決策**」（M1 先打通單人流程，多人入口保留於 M2 接通）。
2. **第一層：統一過濾與加權引擎**：
   - **硬過濾**（不可妥協）：公休／營業時段 (`F20`)、「今天絕不吃」(`F2`)、個人永久封印 (`F26`)、價格級距與預算上限、**減脂／素食／麩質**飲食標籤。
   - **軟加權**（保底排序）：雲科館別起點 (`F29`)／GPS 降級地標 (`F4`)、雲科時段尖峰避塞 (`F30`)、近期防膩記憶 (`F3`)、剩餘午休反推 (`F21`)、情境標籤 (`F1`)；軟條件過嚴時自動放寬並提示，永遠保底輸出 **3–5 家**。
3. **雙出口分支（直球結束 或 進入第二層遊戲）**：
   - **直球捷徑**：第一層篩出的 Top 3 (`F8`) 若當下看中任一家，直接點選即跳轉第三層結果頁。
   - **第二層決策遊戲**：
     - 單人模式：`F5` 二選一淘汰賽（主玩法）或 `F7` 代罪羔羊輪盤（保底扛責）。
     - 跨手機多人模式（M2）：`F12` 群體地雷否決 ➔ 2 人自動走 `F23` 5-3-1 切蛋糕 / 3+ 人走 `F24` 星數配額投票，零交集時轉 `F7` 輪盤。
4. **第三層：結果出口與長期留存**：
   - `F13` 一鍵 Google / Apple Maps 導航＋結果分享、`F14`「心裡其實有答案」反悔重抽（限 1 次）、`F26` 踩雷永久封印／回訪收藏、`F28` 內用／外帶／外送多出口。

## 3. 三階段交付路線圖 (Roadmap & Explicit Non-Goals)
| 階段 | 目標定位 | 納入功能編號與範疇 | 設計組對應畫面 |
| :--- | :--- | :--- | :--- |
| **Milestone 1** | **核心單人日用版** | `F1, F2, F3, F4, F20(營業時段), F21, F29, F30(時段尖峰模型)` ＋ 價格／減脂／素食／麩質、25–30 家雲科種子庫、`F5, F7, F8`、`F13, F14, F26, F28` | **首批只需畫 4 頁**：① 首頁雙入口 ② 第一層快篩＋Top 3（含飲食抽屜） ③ 單人決策頁（二選一／輪盤） ④ 第三層結果頁 |
| **Milestone 2** | **跨手機多人匿名房** | `F11`（4 碼房間＋Expo Web 訪客頁）、`F12` 群體否決、`F23` 5-3-1 切蛋糕、`F24` 星數配額 | 補畫建房大廳、地雷否決、多人投票與揭曉頁 |
| **Milestone 3** | **體感趣味與留存** | `F17` 體感三滑桿、`F18` 狀態貼紙、`F19` 盲圖開關、`F22` 搖一搖盲盒、`F15` 課前推播、`F16` 口袋名單、`F27` 雲科圖鑑、`F20(即時天氣)` | 體感抽屜微調、圖鑑與個人口袋頁 |
- **明確不做 (Non-Goals)**：`F6` 限額滑卡、`F9` 30 秒倒數、`F10` 同機傳閱、`F25` 聚餐分工。

## 4. 關鍵架構決策 (ADRs)
* **ADR-01（M2 即時後端與訪客進房）**：採用 **Firebase Firestore Modular JS SDK**（`firebase/firestore`，Spark 免費方案）。理由：無免費版 7 天閒置休眠限制，且同一份 Expo Web 打包可部署 `/room/[code]` 讓未裝 App 的室友直接用手機瀏覽器加入投票。**嚴禁**引入 `@react-native-firebase/*` 原生模組以免破壞 Expo Go 相容性。
* **ADR-02（F30 路段人流避塞）**：MVP-1 採 **雲科時段尖峰權重模型**（於種子資料標記 `12:00–12:35` 等高擁擠時段）。理由：Google Places API（含 Places API New）官方不提供 Popular Times 或即時人流欄位，且爬蟲違反服務條款。

## 5. 既有資產與設計 SSOT (Knowledge & Design Pointers)
- **領域研究筆記**：`C:/Users/leoja/project/Obsidian Knowledge base/02-Areas/Coursework/設計市場學/簡報概念彙整_外食日常的集體癱瘓.md`
- **Figma 雲端檔案**：`b11212044's team / What2Eat UI`（已透過 `figma_figma` MCP 雙向打通）
  - `🎨 Exploration`：設計師發散與 AI 初稿塗鴉區
  - `🚀 Ready for Dev`：唯一正式開發交付區（需具備 Auto Layout 與正常／Loading／Empty／Overflow 4 態）
  - `📦 Design Tokens`：3 級 Token 變數階層（Global ➔ Semantic ➔ Component）與 8pt 間距系統
- **組員實戰與視覺指南**：`C:/Users/leoja/project/repos/What2Eat/DESIGNER_GUIDE.html`
- **視覺與工程守門**：`C:/Users/leoja/project/repos/What2Eat/DESIGN_REVIEW_CHECKLIST.md`

## 6. 專案目錄拓撲與 4 大基礎防呆積木
```text
What2Eat/
├── src/
│   ├── components/primitives/ # 【4大基礎積木】(AppScreen, AppText, AppButton, AppCard)
│   ├── components/composite/  # 複合業務組件 (RestaurantCard, ScapegoatWheel, FilterDrawer)
│   ├── screens/               # 完整頁面容器 (HomeScreen, FilterScreen, DecisionScreen, ResultScreen)
│   ├── navigation/            # React Navigation (Native Stack, types.ts)
│   ├── store/                 # Zustand (本地偏好、封印/防膩紀錄與房間狀態)
│   ├── theme/                 # colors.ts, spacing.ts (Light / Dark Semantic Tokens)
│   ├── types/                 # restaurant.dto.ts (全專案資料契約 SSOT)
│   ├── hooks/                 # 業務邏輯與決策引擎 (useDecisionEngine, useLocation)
│   └── api/                   # 資料源隔離 (mockRestaurants.ts 25~30 筆雲科種子庫 + M2 Firestore)
├── tests/                     # 自動化驗證 (Python 守門測試 + TS 引擎單元測試)
└── scripts/check_guardrails.py
```
1. **`AppScreen`**：自動包裹 `SafeAreaView`、`KeyboardAvoidingView`、`ScrollView` 與 Android `BackHandler`。
2. **`AppText`**：自動注入 `includeFontPadding: false` 與 `textAlignVertical: 'center'`，消除 Android 中文字偏心。
3. **`AppButton`**：內建 `hitSlop` 確保觸控熱區 $\ge 44\text{ px}$ 與點擊回饋。
4. **`AppCard`**：打包 iOS `shadow*` 與 Android `elevation`，避免圓角裁切失真。

## 7. 跨平台包容性設計與資料契約 SSOT (`src/types/restaurant.dto.ts`)
- **返回導航**：所有彈窗與子頁顯式放置 `✕` 或 `<`；Android 統一由 `AppScreen` 接管 `BackHandler`。
- **定位軟提示**：禁止冷啟動強索權限；拒絕時降級為選取雲科教學館或校區地標（`F29/F4`）。
- **外部地圖與分享**：使用 `https://www.google.com/maps/search/?api=1&query=餐廳名稱`；房號分享採 `Share.share()` 搭配一鍵複製保底。

```typescript
export interface RestaurantCardDTO {
  id: string;
  name: string;                    // 店名 (預留 4~15 字空間)
  walkingTimeMinutes: number;      // 預估步行時間
  priceRange: '$' | '$$' | '$$$';  // 價格區間
  priceMinTwd: number;
  priceMaxTwd: number;
  rating: number;
  reviewCount: number;
  tags: string[];                  // 情境標籤 1~2 個
  categories: FoodCategory[];      // F2 反向否決用
  dietaryTags: DietaryTag[];       // vegetarian | low_fat | gluten_free
  openWindows: OpeningWindow[];    // F20 營業時段檢查
  peakCrowdSlots: PeakCrowdSlot[]; // F30 雲科尖峰擁擠權重
  avgDiningMinutes: number;        // F21 剩餘午休反推
  deliverySupported: boolean;      // F28 外送/外帶出口
  imageUrl: string;                // 標準 16:9 主圖
  mealPhotoUrl?: string;           // F19 盲圖選餐用純餐點照
  sensoryProfile: SensoryProfile;  // F17 體感三維度 (1~5)
  latitude: number;
  longitude: number;
}
```
