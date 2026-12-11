---
repo_path: "C:/Users/leoja/project/repos/What2Eat"
project: "What2Eat"
last_updated: "2026-12-11"
status: active
type: context
tech_stack: [React Native, Expo, TypeScript, Zustand, OSM Overpass, Firebase Firestore JS SDK, Figma UI3]
---

# 📌 Project Context: What2Eat (外食日常決策輔助與防癱瘓系統)

> [!IMPORTANT]
> **30 秒 Onboarding 檔案**：遵守 `AGENTS.md` 規範，全文維持 60 行內滾動窗口，僅保留最近 3 筆已完成事項。

## 🎯 當前目標 (Current Goal)
打造全台灣任意地點可用的日常外食決策 App，採 **M1 ➔ M2 ➔ M3** 三階段推進：
1. **核心 4 步動線**：首頁起點（GPS／任意地點搜尋）＋雙入口 ➔ 第一層過濾加權（9 菜系、5 飲食禁忌、環境、步行/騎車）➔ Top 3 或遊戲（二選一/輪盤/5-3-1/星數）➔ 結果導航＋反悔＋封印。
2. **零花費混合資料源**：全台灣透過免費免卡 OSM Overpass API + Nominatim ＋ 500m 地理格快取查詢，雲科周邊自動提供 28 家精裝示範庫。
3. **設計與工程並行**：設計組依 `DESIGNER_GUIDE.html` 繪製 MVP-1 核心 4 頁交付 `🚀 Ready for Dev`，工程端推進組裝。

## 🔴 核心交接契約 (Core Invariants)
1. **封裝防呆**：`src/components/primitives/` 外嚴禁裸寫原生 RN 元件，`src/engine/` 嚴禁匯入 UI 框架，嚴禁 `any` 與硬編碼 Hex。
2. **減法架構**：第一層拆「硬過濾＋軟加權」，永遠保底輸出 3–5 家；明確不做 `F6/F9/F10/F25`。
3. **OSM 誠實標記**：OSM 來源 `rating`/`imageUrl` 為 `null`、`dietaryConfidence` 為 `estimated`，UI 須標示僅供參考並提供跳 Google Maps。

## 🟢 最近完成事項 (Recent Done - Last 3 Items)
- [x] **完成 Ticket-002：全地區混合資料源、擴充篩選與決策引擎** (`2026-12-11`)：落地 OSM Overpass/Nominatim、`HybridRestaurantProvider`、28 家雲科精裝庫、`src/engine/`（9 菜系＋5 飲食禁忌）與 `useDecisionEngine`。
- [x] **完成 Ticket-001：初始化 Expo 專案與 4 大基礎積木** (`2026-12-11`)：落地 Expo SDK 58（含 Web）、4 大 Primitives、CI 守門升級並合併 PR #3。
- [x] **定案 M1–M3 功能路線圖、Firebase ADR 與 DTO 契約** (`2026-12-10`)：鎖定 4 步動線、Non-Goals 與強型別契約。

## 🚀 即刻下一步行動 (Immediate Next Action)
- [ ] **設計組任務 (Ticket-003)**：依 `DESIGNER_GUIDE.html` 完成 MVP-1 核心 4 頁（含起點選擇與各國料理／飲食抽屜）交付至 Figma `🚀 Ready for Dev`。
- [ ] **合併 Ticket-002 PR 後**：待 Figma 定稿到位即可開工 **Ticket-004**（Zustand 本地持久化、React Navigation 導航與 Expo Go 實機組裝）。
