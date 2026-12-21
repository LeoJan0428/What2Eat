# SPEC.md: What2Eat 系統藍圖與規格 (System Blueprint)

> 本文件依據 AgentOS L3 工作流規範，記錄產品動線、三階段路線圖、系統架構決策 (ADR)、演算法契約與機械化邊界。

## 1. 系統願景與設計哲學 (Vision & Core Philosophy)
解決日常外食「選擇困難 (Choice Overload)」、「決策拖延症 (Procrastination)」與「社交避責 (Diffusion of Responsibility)」的跨平台輕量化決策輔助工具，支援全台灣任意地點啟動決策。
- **極致減法**：第一層引擎從周邊最近 20 家池中，預設濃縮至 $3 \sim 5$ 家候選（單人與多人均支援在最近 20 家池內切換 3／5／10／20 家與換批；2 人 5-3-1 維持 5→3→1），第二層互動在 30 秒內逼出唯一解。
- **責任外包**：以系統演算法代罪羔羊機制（Scapegoat Wheel）與匿名投票化解群體聚餐避責心理。

## 2. 核心四步使用者動線 (4-Step User Flow)
1. **首頁雙模式入口 ＋ 任意起點選擇**：
   - 先設定所在起點（**GPS 目前定位** / **手動搜尋台灣任意地址或地標** / **雲科常用館別捷徑**），再選擇「**單人決策**」或「**跨手機多人匿名決策**」（M1 先打通單人流程，多人入口保留於 M2 接通）。
2. **第一層：統一過濾與加權引擎**：
   - **硬過濾**（不可妥協）：營業時段 (`F20`)、永久封印 (`F26`)、飲食禁忌（**素食／減脂／無麩質／不吃牛／不吃豬**）、不吃類別 (`F2`)、排除料理菜系、預算與價格區間（`0-200$` / `200-400$` / `400~$`）、辣度偏好（不吃辣／想吃辣）、限定餐期（早餐／**早午餐**／午餐／晚餐／宵夜，置頂顯示）。
   - **軟偏好與加權**（保底排序）：**9 大各國料理菜系**（台／日／韓／美／義／東南亞／港／中／其他）、**用餐環境機能**（冷氣／快餐／一人友善／聚餐／內用外帶／行動支付）、交通方式（步行或騎車）與距離、尖峰避塞 (`F30`)、近期防膩 (`F3`)、**餐點等待時長**（`20分`／`30分`／`45分`／`不限`，直接比對 `avgDiningMinutes`）、情境標籤 (`F1`)；軟條件過嚴時自動放寬並提示，永遠保底輸出 **3–5 家**（並於最近 20 家池內支援切換 3／5／10／20 家與不限次數換批）。
3. **雙出口分支（直球結束 或 進入第二層遊戲）**：
   - **直球捷徑**：第一層篩出的候選列表 (`F8`，預設 3–5 家、可切換至 10／20 家) 若當下看中任一家，直接點選即跳轉第三層結果頁（支援換批）。
   - **第二層決策遊戲**：
     - 單人模式：`F5` 二選一淘汰賽（主玩法）或 `F7` 代罪羔羊輪盤（保底扛責），均同步使用所選候選家數（3／5／10／20 家）。
     - 跨手機多人模式（M2）：`F12` 群體地雷否決 ➔ 2 人（5 家時）走 `F23` 5-3-1 / 3+ 人走 `F24` 星數配額（主揪可切換 3／5／10／20 家與換批，或直接切至 `F7` 輪盤），零交集或平手轉 `F7` 全房同步旋轉輪盤。
4. **第三層：結果出口與長期留存**：
   - `F13` 一鍵 Google / Apple Maps 導航（含即時評價與照片檢視）＋結果分享、`F14`「心裡其實有答案」反悔重抽（限 1 次）、`F26` 踩雷永久封印／回訪收藏、`F28` 內用／外帶／外送多出口。

## 3. 三階段交付路線圖 (Roadmap & Explicit Non-Goals)
| 階段 | 目標定位 | 納入功能編號與範疇 | 設計組對應畫面 |
| :--- | :--- | :--- | :--- |
| **Milestone 1** | **核心單人日用版** | 任意地點混合資料源 (`OSM + 28 家雲科精裝示範庫`)、完整 9 大菜系＋5 種飲食禁忌＋環境／辣度／餐期／步行騎車篩選、`F1–F4, F20(時段), F21, F29, F30`、`F5, F7, F8`、`F13, F14, F26, F28` | **首批只需畫 4 頁**：① 首頁起點＋雙入口 ② 第一層快篩＋Top 3（含各國料理／飲食抽屜） ③ 單人決策頁（二選一／輪盤） ④ 第三層結果頁 |
| **Milestone 2** | **跨手機多人匿名房** | `F11`（4 碼房間＋Expo Web 訪客頁）、`F12` 群體否決、`F23` 5-3-1 切蛋糕、`F24` 星數配額 | 補畫建房大廳、地雷否決、多人投票與揭曉頁 |
| **Milestone 3** | **體感趣味與留存** | `F17` 體感三滑桿、`F18` 狀態貼紙、`F19` 盲圖開關、`F22` 搖一搖盲盒、`F15` 課前推播、`F16` 口袋名單、`F27` 美食圖鑑、`F20(即時天氣)` | 體感抽屜微調、圖鑑與個人口袋頁 |
- **明確不做 (Non-Goals)**：`F6` 限額滑卡、`F9` 30 秒倒數、`F10` 同機傳閱、`F25` 聚餐分工。

## 4. 關鍵架構決策 (ADRs)
* **ADR-01（M2 即時後端與訪客進房）**：採用 **Firebase Firestore Modular JS SDK**（`firebase/firestore`，Spark 免費方案）。無免費版 7 天閒置休眠限制，且 Expo Web 同源打包可部署 `/room/[code]` 供未裝 App 室友以瀏覽器投票。**嚴禁**引入 `@react-native-firebase/*` 原生模組以免破壞 Expo Go 相容性。
* **ADR-02（全台灣免付費資料源：方案 1 混合提供者）**：
  - 採 `HybridRestaurantProvider` 統一介面＋500m 地理格快取（15 分鐘 TTL）。
  - 雲科周邊（$\le 3.5\text{ km}$）回傳 28 家精裝實標示範庫；其餘任意台灣地點即時呼叫 **免費免信用卡的 OpenStreetMap Overpass API ＋ Nominatim 地址搜尋**，並於結果頁一鍵外連 Google Maps 看照片與評論。
  - OSM 資料之 `rating`、`reviewCount`、`imageUrl` 誠實保持 `null`，且 `dietaryConfidence` 標為 `'estimated'`，UI 須提示過敏／嚴格忌口者以現場為準。
* **ADR-03（偏離 `03_mobile_web_client_app.md` Feature-Based 目錄與正交依賴邊界）**：
  - 採簡化 **Type-Based 分層＋純演算法隔離 (`src/engine/`)**，單向依賴為：`screens/` ➔ `components/` + `hooks/` + `store/` ➔ `engine/`（純 TypeScript，零 React/RN/Expo 依賴）➔ `types/` & `api/`。
* **ADR-04（Client State vs Server State 二分與 Web 路由契約）**：
  - `src/store/`（Zustand + AsyncStorage）僅存本地 Client State；M2 Firestore 房間屬 Server State，由獨立 `useRoomSubscription` hook 訂閱與退訂，嚴禁持久化到本地 Store。導航採 React Navigation Native Stack 搭配 `linking`（`/room/:code` ➔ `GroupRoomScreen`）。

## 5. 既有資產與設計 SSOT (Knowledge & Design Pointers)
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
│   ├── engine/                # 【純演算法層】geo, filterEngine, decisionEngine (零 React/RN 依賴)
│   ├── hooks/                 # React Hooks 轉接層 (useDecisionEngine, M2 useRoomSubscription)
│   └── api/                   # 資料源隔離 (HybridRestaurantProvider, osmProvider, yuntechShowcase)
├── tests/                     # 自動化驗證 (Python 守門測試 + Jest 單元測試)
└── scripts/check_guardrails.py
```

## 7. 跨平台包容性設計與資料契約 SSOT (`src/types/restaurant.dto.ts`)
- **返回導航**：所有彈窗與子頁顯式放置 `✕` 或 `<`；Android 統一由 `AppScreen` 接管 `BackHandler`。
- **定位軟提示**：禁止冷啟動強索權限；拒絕時可手動搜尋任意台灣地址或點選預設常用地標。
- **外部地圖與分享**：`https://www.google.com/maps/search/?api=1&query=餐廳名稱`；房號分享採 `Share.share()` 搭配一鍵複製保底。

```typescript
export interface RestaurantCardDTO {
  id: string;
  name: string;
  walkingTimeMinutes: number;
  priceRange: '$' | '$$' | '$$$'; // $: 0~200, $$: 200~400, $$$: 400+
  priceMinTwd: number;
  priceMaxTwd: number;
  rating: number | null;
  reviewCount: number | null;
  tags: string[];
  cuisines: CuisineType[];
  categories: FoodCategory[];
  dietaryTags: DietaryTag[];
  diningFeatures: DiningFeature[];
  mealSlots: MealSlot[];
  isSpicy: boolean;
  openWindows: OpeningWindow[];
  peakCrowdSlots: PeakCrowdSlot[];
  avgDiningMinutes: number; // 預估餐點等待與用餐時長（分鐘）
  deliverySupported: boolean;
  imageUrl: string | null;
  mealPhotoUrl?: string;
  sensoryProfile: SensoryProfile;
  dataSource: 'curated' | 'osm' | 'custom';
  dietaryConfidence: 'verified' | 'estimated';
  address?: string;
  latitude: number;
  longitude: number;
}
```

## 8. 第一層篩選與加權計分公式（實作基準）
1. **硬過濾順序（永不放寬）**：`openWindows` ➔ `blockedRestaurantIds` ➔ `requiredDietary`（5 種忌口）➔ `excludedCategories` ➔ `excludedCuisines` ➔ `maxPriceTwd` / `priceRanges` ➔ `spicePreference` ➔ `mealSlot`。
2. **軟加權計分（取最近 20 家池，預設回傳前 $3 \sim 5$ 名，可切換至 10／20 名）**：
   $$\text{Score} = 30 \cdot S_{\text{distance}} + 25 \cdot S_{\text{crowd}} + 20 \cdot S_{\text{freshness}} + 15 \cdot S_{\text{timeFit}} + 10 \cdot S_{\text{tagMatch}} + \text{Cuisine/Feature Bonus}$$
3. **保底放寬順序（$< 3$ 家時依序放寬並填入 `relaxedNotes`）**：① 補齊未完全命中偏好菜系或環境機能的硬過濾店家 ➔ ② 放寬通勤／可用時間限制 $+10$ 分鐘 ➔ ③ 放寬距離、尖峰與防膩截斷。**硬飲食禁忌、永久封印、不吃辣／不吃類別與公休店永不放寬。**

## 9. M2 匿名房間資料契約與安全邊界
- **Firestore 集合**：`rooms/{roomCode}`（4 碼大寫、24 小時 TTL、上限 12 人）＋ `participants/{guestToken}`（隨機匿名 UUID）。`voting` 期間僅公開 `{ votedCount, totalCount, status }`，結果頁僅呈現餐廳總分。

## 10. 機械化邊界護欄清單 (`scripts/check_guardrails.py`)
1. `NO_ANY`：全倉 `src/` 與 `tests/` 禁止 TypeScript `any`。
2. `PRIMITIVE_WRAPPER_SSOT`：`src/components/primitives/` 外禁止裸用 RN 原生 UI 元件。
3. `NO_HARDCODED_HEX`：`src/theme/` 外禁止硬編碼色碼字串。
4. `GOVERNANCE_LINE_LIMITS`：`AGENTS.md <= 50` 行、`CONTEXT.md <= 60` 行。
5. `ENGINE_LAYER_ISOLATION`：`src/engine/` 禁止匯入 `react`、`react-native`、`expo` 系列 UI 框架。
6. `MAX_FILE_LINES`：`src/` 下任何 `.ts`/`.tsx` 單檔行數紅線 $\le 600$ 行。
