# SPEC.md: What2Eat 系統藍圖與規格 (System Blueprint)

> 本文件依據 AgentOS L3 工作流規範，記錄產品動線、三階段路線圖、系統架構決策 (ADR)、演算法契約與機械化邊界。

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
* **ADR-01（M2 即時後端與訪客進房）**：採用 **Firebase Firestore Modular JS SDK**（`firebase/firestore`，Spark 免費方案）。無免費版 7 天閒置休眠限制，且 Expo Web 同源打包可部署 `/room/[code]` 供未裝 App 室友以手機瀏覽器投票。**嚴禁**引入 `@react-native-firebase/*` 原生模組以免破壞 Expo Go 相容性。
* **ADR-02（F30 路段人流避塞）**：MVP-1 採 **雲科時段尖峰權重模型**（於種子資料標記 `12:00–12:35` 等高擁擠時段）。因 Google Places API（含 Places API New）官方不提供 Popular Times 或即時人流欄位，且爬蟲違反服務條款。
* **ADR-03（偏離 `03_mobile_web_client_app.md` Feature-Based 目錄與正交依賴邊界）**：
  - **背景**：模式卡 `03` 建議大型專案採 Feature-Based 目錄，但本專案核心僅 4 頁與單一餐飲域，團隊亦有多位非專職工程組員。
  - **決策**：採簡化 **Type-Based 分層＋純演算法隔離 (`src/engine/`)**，單向依賴鎖死為：`screens/` ➔ `components/` + `hooks/` + `store/` ➔ `engine/`（純 TypeScript，嚴禁 import React / RN / Expo）➔ `types/` & `api/`。
  - **代價與防護**：由 `scripts/check_guardrails.py` 機械強制檢查 `src/engine/` 零 UI 框架依賴與單檔 $\le 600$ 行紅線。
* **ADR-04（Client State vs Server State 二分與 Web 路由契約）**：
  - **狀態硬二分**：`src/store/`（Zustand + AsyncStorage）**僅存放本地 Client State**（個人篩選偏好、`F3` 近 3 天防膩、`F26` 永久封印、`F16` 口袋名單）；M2 Firestore 多人房間屬 **Server State**，由獨立 `useRoomSubscription` hook 訂閱即時串流並在離房時 `unsubscribe`，**嚴禁**寫入本地持久化 Store 以免殘留舊房資料。
  - **導航與訪客連結**：採用 React Navigation Native Stack 搭配 `linking` 路由表，明確將 `/room/:code` 對應至 `GroupRoomScreen`，使 M1 與 M2 共用同一路由架構不須重構。

## 5. 既有資產與設計 SSOT (Knowledge & Design Pointers)
- **領域研究筆記**：`C:/Users/leoja/project/Obsidian Knowledge base/02-Areas/Coursework/設計市場學/簡報概念彙整_外食日常的集體癱瘓.md`
- **Figma 雲端檔案**：`b11212044's team / What2Eat UI`（`🎨 Exploration` / `🚀 Ready for Dev` / `📦 Design Tokens`）
- **組員實戰指南與視覺守門**：[DESIGNER_GUIDE.html](./DESIGNER_GUIDE.html) ｜ [DESIGN_REVIEW_CHECKLIST.md](./DESIGN_REVIEW_CHECKLIST.md)

## 6. 專案目錄拓撲與 4 大基礎防呆積木
```text
What2Eat/
├── src/
│   ├── components/primitives/ # 【4大基礎積木】(AppScreen, AppText, AppButton, AppCard)
│   ├── components/composite/  # 複合業務組件 (RestaurantCard, ScapegoatWheel, FilterDrawer)
│   ├── screens/               # 完整頁面容器 (HomeScreen, FilterScreen, DecisionScreen, ResultScreen)
│   ├── navigation/            # React Navigation (Native Stack + Web linking /room/:code)
│   ├── store/                 # Zustand Client State ONLY (本地偏好、F3 防膩、F26 封印、F16 口袋)
│   ├── theme/                 # colors.ts, spacing.ts (Light / Dark Semantic Tokens)
│   ├── types/                 # restaurant.dto.ts (全專案資料契約 SSOT)
│   ├── engine/                # 【純演算法層】第一層過濾計分與第二層決策引擎 (零 React/RN 依賴)
│   ├── hooks/                 # React Hooks 轉接層 (useDecisionEngine, useLocation, M2 useRoomSubscription)
│   └── api/                   # 資料源隔離 (mockRestaurants.ts 25~30 筆雲科種子庫 + M2 Firestore)
├── tests/                     # 自動化驗證 (Python 守門測試 + Jest 單元測試)
└── scripts/check_guardrails.py
```

## 7. 跨平台包容性設計與資料契約 SSOT (`src/types/restaurant.dto.ts`)
- **返回導航**：所有彈窗與子頁顯式放置 `✕` 或 `<`；Android 統一由 `AppScreen` 接管 `BackHandler`。
- **定位軟提示**：禁止冷啟動強索權限；拒絕時降級為選取雲科教學館或校區地標（`F29/F4`）。
- **外部地圖與分享**：`https://www.google.com/maps/search/?api=1&query=餐廳名稱`；房號分享採 `Share.share()` 搭配一鍵複製保底。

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

## 8. 第一層篩選與加權計分公式（Ticket-002 實作基準）
1. **硬過濾順序（嚴禁被軟條件放寬破壞）**：`openWindows`（營業中）➔ `blockedRestaurantIds`（`F26` 封印）➔ `requiredDietary`（`F1` 素食／減脂／無麩質）➔ `excludedCategories`（`F2` 絕不吃）➔ `maxPriceTwd` / `priceRanges`。
2. **軟加權計分公式（$0 \sim 100$ 分，取前 $3 \sim 5$ 名）**：
   $$\text{Score} = 30 \cdot S_{\text{distance}} + 25 \cdot S_{\text{crowd}} + 20 \cdot S_{\text{freshness}} + 15 \cdot S_{\text{timeFit}} + 10 \cdot S_{\text{tagMatch}}$$
   - $S_{\text{distance}}$：依 `campusOrigin` 館別起點距離反比正規化；$S_{\text{crowd}}$：避開尖峰時段給滿分，高擁擠扣權重；$S_{\text{freshness}}$：近 3 天吃過降權；$S_{\text{timeFit}}$：步行來回＋`avgDiningMinutes` $\le$ `availableMinutes`；$S_{\text{tagMatch}}$：命中偏好標籤比例。
3. **保底放寬順序（結果 $< 3$ 家時依序放寬並填入 `relaxedNotes`）**：① 放寬情境標籤／體感加分 ➔ ② 放寬剩餘午休時長限制（$+10$ 分鐘）➔ ③ 放寬近 3 天防膩與尖峰避塞。**硬飲食標籤、永久封印與公休店永不放寬。**

## 9. M2 匿名房間資料契約與安全邊界
- **Firestore 集合結構**：`rooms/{roomCode}`（4 碼英數大寫、24 小時 TTL 自動過期標記、房間人數上限 12 人）＋ `participants/{guestToken}`（隨機匿名 UUID，不收個資）。
- **無狀態匿名防洩漏**：`voting` 期間對外只暴露 `{ votedCount, totalCount, status }`，禁止回傳單一參與者對個別餐廳的贊成／反對；揭曉 `resolved` 時僅呈現各餐廳彙總分數或輪盤最終結果。

## 10. 機械化邊界護欄清單 (`scripts/check_guardrails.py`)
1. `NO_ANY`：全倉 `src/` 與 `tests/` 禁止 TypeScript `any`。
2. `PRIMITIVE_WRAPPER_SSOT`：`src/components/primitives/` 外禁止裸用 RN 原生 UI 元件。
3. `NO_HARDCODED_HEX`：`src/theme/` 外禁止硬編碼色碼字串。
4. `GOVERNANCE_LINE_LIMITS`：`AGENTS.md <= 50` 行、`CONTEXT.md <= 60` 行。
5. `ENGINE_LAYER_ISOLATION`：`src/engine/` 禁止匯入 `react`、`react-native`、`expo` 系列 UI 框架。
6. `MAX_FILE_LINES`：`src/` 下任何 `.ts`/`.tsx` 單檔行數紅線 $\le 600$ 行。
