---
repo_path: "C:/Users/leoja/project/repos/What2Eat"
project: "What2Eat"
last_updated: "2026-12-21"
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
- [x] **單人價位級距、等待時長與早午餐餐期置頂** (`2026-12-21`)：對齊 Figma `87:298` / `87:155`，將單人預算更新為 `0-200$` / `200-400$` / `400~$`（卡片顯示 `NT$ min–max`）、時間改為餐點等待時長（直接比對 `avgDiningMinutes`），並新增 `brunch`（早午餐）將 5 餐期獨立置頂於推薦頁與篩選抽屜 `01` 組。
- [x] **單人／多人可切換家數＋多人同步旋轉輪盤修復** (`2026-12-16`)：支援單人與多人於最近 20 家池內切換 3/5/10/20 家與換批、補齊多人騎車 2500m 半徑與主揪直切輪盤入口，並實作全房同步旋轉 SVG `WheelCanvas` 開獎流程。
- [x] **MUNCH 首頁改版與原創 Lo-fi 音訊系統 (`93:3` + `139:692`)** (`2026-12-16`)：落地 Munch 坐姿輕跳動畫、柔霧奶油無框卡片、Web Audio 8 小節 Lo-fi 循環＋7 音效＋震動與 Expo 原生 `expo-audio`/`expo-haptics` 雙端實作。

## 🚀 即刻下一步行動 (Immediate Next Action)
- [ ] **設定 Firebase Spark 專案**：依 `.env.example` 填入 `EXPO_PUBLIC_FIREBASE_*` 並部署 `firestore.rules`。
- [ ] **雙機實機互測 (Ticket-005/006 收尾)**：驗證 Expo Go 主揪建房＋手機瀏覽器 `/room/:code` 訪客投票 30 秒內開獎。
