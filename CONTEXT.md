---
repo_path: "C:/Users/leoja/project/repos/What2Eat"
project: "What2Eat"
last_updated: "2026-12-16"
status: active
type: context
tech_stack: [React Native, Expo, TypeScript, Zustand, OSM Overpass, Firebase Firestore JS SDK, Figma UI3]
---

# 📌 Project Context: What2Eat (外食日常決策輔助與防癱瘓系統)

> [!IMPORTANT]
> **30 秒 Onboarding 檔案**：遵守 `AGENTS.md` 規範，全文維持 60 行內滾動窗口，僅保留最近 3 筆已完成事項。

## 🎯 當前目標 (Current Goal)
打造全台灣任意地點可用的日常外食決策 App，採 **M1 ➔ M2 ➔ M3** 三階段推進：
1. **核心 4 步動線**：首頁起點（GPS／任意地點搜尋）＋雙入口 ➔ 第一層過濾加權（9 菜系、5 飲食禁忌、環境、步行/騎車）➔ Top 3 或遊戲（二選一/輪盤/5-3-1/星數）➔ 結果導航＋反悔＋封印＋回訪集星卡。
2. **零花費混合資料源**：全台灣透過免費免卡 OSM Overpass API + Nominatim ＋ 500m 地理格快取查詢，雲科周邊自動提供 28 家精裝示範庫。
3. **設計與工程對齊**：以 Figma `87:2` 珊瑚橘插畫版實作 M1 全互動原型，並盤點尚未繪製的邊界狀態交還設計組補齊。

## 🔴 核心交接契約 (Core Invariants)
1. **封裝防呆**：`src/components/primitives/` 外嚴禁裸寫原生 RN 元件，`src/engine/` 嚴禁匯入 UI 框架，嚴禁 `any` 與硬編碼 Hex。
2. **減法架構**：第一層拆「硬過濾＋軟加權」，永遠保底輸出 3–5 家；明確不做 `F6/F9/F10/F25`。
3. **OSM 誠實標記**：OSM 來源 `rating`/`imageUrl` 為 `null`、`dietaryConfidence` 為 `estimated`，UI 須標示僅供參考並提供跳 Google Maps。

## 🟢 最近完成事項 (Recent Done - Last 3 Items)
- [x] **M2 多人引擎與 Firestore 同步基礎建設** (`2026-12-16`)：落地 `room.dto.ts`、`groupEngine.ts`（`F12/F23/F24/F7`）、`FirestoreRoomRepository`、`useRoomSubscription`、`firestore.rules` 與 Jest 測試，待設計定稿後套版 UI。
- [x] **完成 Ticket-004：對齊 Figma `87:2` 實作 MVP-1 全互動流程與回訪集星卡** (`2026-12-14`)：落地珊瑚橘主題、擴充積木、Zustand/AsyncStorage 持久化、5 大畫面、40 標籤篩選抽屜與邊界狀態。
- [x] **完成 Ticket-002：全地區混合資料源、擴充篩選與決策引擎** (`2026-12-11`)：落地 OSM Overpass/Nominatim、`HybridRestaurantProvider`、28 家雲科精裝庫、`src/engine/` 與 `useDecisionEngine`。

## 🚀 即刻下一步行動 (Immediate Next Action)
- [ ] **設定 Firebase Spark 專案**：依 `.env.example` 填入 `EXPO_PUBLIC_FIREBASE_*` 並部署 `firestore.rules`。
- [ ] **設計組交付 M2 與補齊邊界至 Figma `🚀 Ready for Dev`**：依 M2 6 組提示詞繪製多人大廳、地雷否決、5-3-1、5 顆星盲投、群體輪盤與結果頁。
- [ ] **接線多人正式 UI 與 `/room/:code` (Ticket-005/006 收尾)**：取得 Figma `🚀 Ready for Dev` 定稿後實作畫面並雙機連線驗收。
