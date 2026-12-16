# TICKETS.md: What2Eat 任務執行佇列 (Task Queue)

> 本佇列依據 [SPEC.md](./SPEC.md) 定案路線圖拆解為三個 Milestone，嚴格遵循先契約、再引擎、後畫面組裝的並行協作節奏。

---

## Milestone 1：核心單人日用版 (Active MVP-1)

- [x] **Ticket-001: 建立 Expo TypeScript 專案骨架與 4 大跨端基礎積木 (Primitives)**
  - **Given**: 本地環境具備 Node.js LTS 與 npm
  - **When**: 初始化 Expo TypeScript（含 Expo Web 支援），安裝 `react-native-screens`, `react-native-safe-area-context` 等基礎庫；於 `src/components/primitives/` 實作 `AppScreen`, `AppText`, `AppButton`, `AppCard`
  - **Then**: `npx tsc --noEmit` 與 `python scripts/check_guardrails.py` 通過，積木內建安全區避讓、Android `BackHandler`、中文字體防偏心與 $\ge 44\text{ px}$ 觸控熱區

- [x] **Ticket-002: 建立全地區混合資料源（OSM + 雲科精裝示範庫）＋ 擴充篩選引擎 ＋ 單人決策邏輯**
  - **Given**: 定案之 `RestaurantCardDTO`、`FilterCriteria`、`FilterResult`（[src/types/restaurant.dto.ts](./src/types/restaurant.dto.ts)）與 [SPEC.md](./SPEC.md) ADR-02／§8 公式
  - **When**: 於 `src/api/` 實作 `HybridRestaurantProvider`（任意地點走免費 OSM Overpass + Nominatim 地址搜尋與 500m 地理格快取；雲科周邊自動提供 28 家精裝示範庫 `yuntechShowcase.ts`）；於純演算法層 `src/engine/` 實作擴充篩選（9 大菜系、5 種飲食禁忌、環境機能、步行/騎車、辣度、餐期）與 `F5/F7/F8/F14` 決策邏輯，並於 `src/hooks/` 提供 `useDecisionEngine`
  - **Then**: Jest 單元測試覆蓋地理換算、混合分流快取、硬過濾／軟放寬、二選一與反悔重抽，`check_guardrails.py`（含 `ENGINE_LAYER_ISOLATION`）與 `tsc --noEmit` 全數通過

- [ ] **Ticket-003: 設計組完成 MVP-1 核心 4 頁交付至 Figma `🚀 Ready for Dev`**
  - **Given**: 組員依 [DESIGNER_GUIDE.html](./DESIGNER_GUIDE.html) 與定案 4 步動線於 `🎨 Exploration` 發想
  - **When**: 完成 ① 首頁起點（GPS／搜尋任意地點）＋雙入口 ② 第一層快篩＋Top 3（含 9 大菜系／飲食禁忌／環境／交通抽屜） ③ 單人決策頁（二選一／輪盤） ④ 第三層結果頁（導航跳 Google Maps／反悔／封印／多出口），補齊 `✕`/`<` 返回鈕與正常／Loading／Empty／Overflow 4 態後以 `Shift + S` 交付至 `🚀 Ready for Dev`（目前已完成 `Exploration 87:2` 8 頁初稿，待補 edge-case 狀態並移至 `Ready for Dev`）
  - **Then**: 通過 `DESIGN_REVIEW_CHECKLIST.md` Layer 1 反 AI 味檢視與 Layer 2 P0 檢查

- [x] **Ticket-004: 依據 Figma 定稿實作 Zustand 狀態機、導航與 M1 全流程組裝**
  - **Given**: Ticket-001/002 完成且 `What2Eat｜珊瑚橘插畫風・試版` (`87:2`) 定稿介面就緒
  - **When**: 實作 React Navigation 導航（含 M2 `/room/:code` 預告佔位）、Zustand + AsyncStorage 持久化（`F3` 近期防膩、`F26` 永久封印與 `86:2` 5 顆星回訪集星卡）、對齊 `87:2` 珊瑚橘色票與 8 個畫面完成 M1 全流程組裝並補齊搜尋/定位拒絕/4 態邊界
  - **Then**: `check_guardrails.py`、`npx tsc --noEmit` 與 Jest 單元測試全過，具備 Expo Go / Web 端對端互動測試能力

---

## Milestone 2：跨手機多人匿名房間 (Group Realtime)

- [ ] **Ticket-005: 接入 Firebase Firestore JS SDK 與 4 碼多人房間同步 (`F11`)**
  - **Given**: Firebase 專案建立完成，採用 `firebase/firestore` Modular JS SDK（嚴禁原生模組破壞 Expo Go）
  - **When**: 實作主揪建房產生 4 碼房號與分享連結、即時監聽房間狀態（`lobby / veto / voting / resolved`），並提供免下載 App 的 Expo Web `/room/[code]` 訪客投票頁與「主揪強制結算」
  - **Then**: Android / iOS Expo Go 與手機瀏覽器訪客可同步進入同一房間完成即時狀態更新
  - **Progress**: 已將 13 張 M2 畫面移入 Figma `Ready for Dev`（`M2｜多人匿名房・定稿` `179:977`），並完成 `room.dto.ts`、`FirestoreRoomRepository`、`useRoomSubscription`、`GroupRoomScreen`（含 4 態邊界）與 `/room/:code` 路由接線；待填入正式 Firebase `.env` 與雙機連線 QA 後結案。

- [ ] **Ticket-006: 實作群體地雷否決 (`F12`)、2 人 5-3-1 (`F23`) 與星數配額投票 (`F24`)**
  - **Given**: Ticket-005 多人房間骨架與設計組補畫之多人投票畫面就緒
  - **When**: 投票前先執行全員地雷否決過濾；依房間人數自動分流：2 人走 `F23` 5-3-1 切蛋糕快決，3+ 人走 `F24` 5 顆星配額盲投；零交集時自動轉入 `F7` 代罪羔羊輪盤
  - **Then**: 單元測試覆蓋平手、零交集與強制結算邊界，實機多人互測 30 秒內完成開獎
  - **Progress**: 已完成純演算法 `src/engine/groupEngine.ts`、對應多人 UI 模組（`GroupVetoView`、`GroupCake531View`、`GroupStarVoteView`、`GroupWheelView`、`GroupResultView`）與 `tests/groupEngine.test.ts`、`tests/roomRepository.test.ts`；待設定 Firebase `.env` 實機互測後結案。

---

## Milestone 3：體感趣味、推播與長期留存 (Delight & Retention)

- [ ] **Ticket-007: 實作體感三滑桿 (`F17`)、狀態貼紙 (`F18`)、盲圖開關 (`F19`) 與搖一搖盲盒 (`F22`)**
  - **Given**: M1 篩選引擎與 `SensoryProfile` / `mealPhotoUrl` 欄位已就緒
  - **When**: 實作體感三滑桿加權與大學生狀態貼紙快速鍵、於對決卡片加入盲圖遮罩切換，並接入加速計＋震動回饋實作搖一搖盲盒
  - **Then**: 相關邏輯具單元測試，搖一搖具備防誤觸冷卻與「今日公休」1 次重搖保底

- [ ] **Ticket-008: 實作課前本地推播 (`F15`)、口袋名單 (`F16`)、雲科圖鑑 (`F27`) 與即時天氣 (`F20`)**
  - **Given**: M1 本地儲存與打卡出口運作穩定
  - **When**: 實作自訂口袋名單 CRUD、課前 15 分鐘本地排程推播、到店打卡徽章圖鑑與低成本天氣狀態濾鏡
  - **Then**: 全功能通過靜態守門、`npx tsc --noEmit` 與雙端實機驗收
