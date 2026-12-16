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
3. **設計與工程對齊**：首頁已對齊 Figma MUNCH 品牌改版（`93:3` + `139:692` 音樂互動版），其餘頁面維持 `87:2` 實作並盤點待補邊界狀態。

## 🔴 核心交接契約 (Core Invariants)
1. **封裝防呆**：`src/components/primitives/` 外嚴禁裸寫原生 RN 元件，`src/engine/` 嚴禁匯入 UI 框架，嚴禁 `any` 與硬編碼 Hex。
2. **減法架構**：第一層拆「硬過濾＋軟加權」，永遠保底輸出 3–5 家；明確不做 `F6/F9/F10/F25`。
3. **OSM 誠實標記**：OSM 來源 `rating`/`imageUrl` 為 `null`、`dietaryConfidence` 為 `estimated`，UI 須標示僅供參考並提供跳 Google Maps。

## 🟢 最近完成事項 (Recent Done - Last 3 Items)
- [x] **MUNCH 首頁改版與原創 Lo-fi 音訊系統 (`93:3` + `139:692`)** (`2026-12-16`)：落地 Munch 坐姿輕跳動畫、柔霧奶油無框卡片、Web Audio 8 小節 Lo-fi 循環＋7 音效＋震動與 Expo 原生 `expo-audio`/`expo-haptics` 雙端實作。
- [x] **M2 多人 Figma 定稿整理＋前端全流程接線** (`2026-12-16`)：於 Figma `Ready for Dev` 建立 `M2｜多人匿名房・定稿`（9 主畫面＋4 態 P0），實作 `GroupRoomScreen`、8 個多人視圖與 `/room/:code` 路由。
- [x] **M2 多人引擎與 Firestore 同步基礎建設** (`2026-12-16`)：落地 `room.dto.ts`、`groupEngine.ts`（`F12/F23/F24/F7`）、`FirestoreRoomRepository`、`useRoomSubscription`、`firestore.rules` 與 Jest 測試。

## 🚀 即刻下一步行動 (Immediate Next Action)
- [ ] **設定 Firebase Spark 專案**：依 `.env.example` 填入 `EXPO_PUBLIC_FIREBASE_*` 並部署 `firestore.rules`。
- [ ] **雙機實機互測 (Ticket-005/006 收尾)**：驗證 Expo Go 主揪建房＋手機瀏覽器 `/room/:code` 訪客投票 30 秒內開獎。
