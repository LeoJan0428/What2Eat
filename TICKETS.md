# TICKETS.md: What2Eat 任務執行佇列 (Task Queue)

> 本佇列依據 AgentOS L3 規範，將 SPEC.md 藍圖與推薦架構決策拆解為可獨立驗證的微型任務卡片。
> **架構定案 SSOT**：路由與狀態依據 Figma 定稿彈性實作；基礎積木採用 4 大 Primitives；資料源採用 15 筆真實雲科生活圈種子庫。

## 待辦佇列 (Backlog)

- [ ] **Ticket-001: 建立 Expo 專案骨架、依賴配置與 4 大跨端基礎封裝組件 (Primitives)**
  - **Given**: 本地環境具備 Node.js 與 npm
  - **When**: 初始化 Expo TypeScript，安裝 `react-native-screens`, `react-native-safe-area-context` 等基礎庫；於 `src/components/primitives/` 實作 `AppScreen`, `AppText`, `AppButton`, `AppCard`
  - **Then**: 執行 `npx tsc --noEmit` 通過，組件具備中文字體偏心防護、44px 觸控熱區與雙端安全區避讓

- [ ] **Ticket-002: 建立 15 筆真實雲科生活圈美食種子資料庫 (YunTech Food Seeds)**
  - **Given**: 定案之 `RestaurantCardDTO` 規格
  - **When**: 於 `src/api/mockRestaurants.ts` 注入 15 筆具備真實經緯度、步行時間、價格區間與情境標籤的雲科大周邊餐廳（龍潭路、大同路商圈）
  - **Then**: 型別 100% 通過 `RestaurantCardDTO` 靜態校驗，提供離線即時讀取與標籤過濾介面

- [ ] **Ticket-003: UI/UX 組員自主規劃並完成 MVP-1 核心畫面交付 (Figma to Ready)**
  - **Given**: 已於 Figma 建立 `🎨 Exploration`, `🚀 Ready for Dev`, `📦 Design Tokens` 三個分頁
  - **When**: 組員自主完成核心決策畫面並以 `Shift + S` 交付至 `🚀 Ready for Dev`
  - **Then**: 畫面具備顯式關閉按鈕 (`✕`)、定位軟提示與 4 種極端狀態 (Loading/Empty/Error/Overflow)

- [ ] **Ticket-004: 依據 Figma 定稿實作對應之互動狀態、路由導航與畫面組裝 (Screen, State & Navigation Assembly)**
  - **Given**: Ticket-003 Figma 畫面定稿已交付至 `🚀 Ready for Dev`
  - **When**: 依據定稿之真實流程（單頁滑卡、彈窗抽屜或多頁跳轉）配置對應之狀態機（Zustand）與導航（Navigation），並將畫面組裝上線
  - **Then**: 於 Expo Go 實機執行全流程順暢，各端無白屏或導航卡死，雙端驗證通過
