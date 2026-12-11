---
repo_path: "C:/Users/leoja/project/repos/What2Eat"
project: "What2Eat"
last_updated: "2026-12-11"
status: active
type: context
tech_stack: [React Native, Expo, TypeScript, Zustand, Firebase Firestore JS SDK, Figma UI3]
---

# 📌 Project Context: What2Eat (外食日常決策輔助與防癱瘓系統)

> [!IMPORTANT]
> **30 秒 Onboarding 檔案**：遵守 `AGENTS.md` 規範，全文維持 60 行內滾動窗口，僅保留最近 3 筆已完成事項。

## 🎯 當前目標 (Current Goal)
打造大學生每日高頻使用的雲科外食決策 App，採 **M1 ➔ M2 ➔ M3** 三階段推進：
1. **核心 4 步動線**：首頁雙模式入口（單人／跨手機多人）➔ 第一層統一過濾加權（含館別/人流/價格/減脂/素食/麩質）➔ 直球 Top 3 或第二層遊戲（二選一/輪盤/5-3-1/星數投票）➔ 第三層導航、反悔與封印留存。
2. **多端落地**：React Native + Expo（含 Expo Web 供 `F11` 免裝 App 訪客投票）＋ Firebase Firestore Modular JS SDK。
3. **設計與工程並行**：設計組依 `DESIGNER_GUIDE.html` 繪製 MVP-1 核心 4 頁交付 `🚀 Ready for Dev`，工程端推進引擎與畫面組裝。

## 🔴 核心交接契約 (Core Invariants)
1. **封裝防呆**：`src/components/primitives/` 外嚴禁裸寫原生 RN 元件，嚴禁 `any` 與硬編碼 Hex 色碼。
2. **減法架構**：第一層拆「硬過濾＋軟加權」，永遠保底輸出 3–5 家；明確不做 `F6/F9/F10/F25`。
3. **Expo Go 相容**：M2 即時房間強制用 Firebase Modular JS SDK，嚴禁引入原生 `@react-native-firebase`。

## 🟢 最近完成事項 (Recent Done - Last 3 Items)
- [x] **完成 Ticket-001：初始化 Expo 專案與 4 大基礎積木** (`2026-12-11`)：落地 Expo SDK 58（含 Web）、安全區／中文字防偏／雙端陰影與觸控熱區 Primitives 與單元測試。
- [x] **定案 M1–M3 功能路線圖、Firebase ADR 與 DTO 契約** (`2026-12-10`)：鎖定 4 步動線、30 項分期規劃、Non-Goals，並擴充 `src/types/restaurant.dto.ts` 與 `SPEC.md`/`TICKETS.md`。
- [x] **產出團隊功能討論手冊 PDF** (`2026-12-09`)：建立 4 頁 `What2Eat_Feature_Discussion.pdf` 協助完成 F1–F30 點菜定案。

## 🚀 即刻下一步行動 (Immediate Next Action)
- [ ] **合併 Ticket-001 PR 後**：啟動 **Ticket-002** 建立 25–30 筆雲科美食種子庫＋第一層篩選引擎＋單人決策演算法（`F5/F7/F8`）。
- [ ] **設計組並行任務**：依 `DESIGNER_GUIDE.html` 完成 MVP-1 4 頁（首頁雙入口、過濾＋Top 3、二選一／輪盤、結果頁）交付至 `🚀 Ready for Dev`（Ticket-003）。
