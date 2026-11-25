---
repo_path: "C:/Users/leoja/project/repos/What2Eat"
project: "What2Eat"
last_updated: "2026-11-25"
status: active
type: context
tech_stack: [React Native, Expo, TypeScript, Figma UI3, Auto Layout, Primitives Wrappers]
---

# 📌 Project Context: What2Eat (外食日常決策輔助與防癱瘓系統)

> [!IMPORTANT]
> **30 秒 Onboarding 檔案**：遵守 `AGENTS.md` 規範，全文維持 60 行內滾動窗口，僅保留最近 3 筆已完成事項。

## 🎯 當前目標 (Current Goal)
解決大學生與外食族群「今天吃什麼」的高頻心智耗損與群體決策癱瘓問題：
1. **核心機制**：二選一快速滑動、匿名盲選共識演算法、責任外包代罪羔羊機制（Scapegoat Wheel）。
2. **多端落地**：React Native + Expo 架構，以單一 Codebase 藉由 Expo Go 同時支援 iPhone 15 Plus、S24、M53。
3. **跨端代碼固化**：透過 4 大基礎封裝組件（AppScreen, AppText, AppButton, AppCard）物理消除鍵盤、安全區與文字裁切 Bug。

## 🔴 核心交接契約 (Core Invariants)
1. **封裝防呆**：嚴禁裸寫原生組件，一律調用 primitives 通用包裝組件。
2. **減法架構**：單次呈現餐廳選項不超過 3~5 家，防止資訊超載。
3. **包容性導航**：所有視圖必須包含顯式關閉或返回按鈕（`✕` / `<`），嚴防 iOS 卡死。

## 🟢 最近完成事項 (Recent Done - Last 3 Items)
- [x] **落地最小 CI 守門與反 AI 味視覺審查清單** (`2026-11-25`)：新增 `.github/workflows/ci.yml`（Guardrails、Strict TS、Gitleaks）、`scripts/check_guardrails.py` 機械檢查與 `DESIGN_REVIEW_CHECKLIST.md` 雙層審查門禁。
- [x] **遷入 v3.0 單倉自包含架構** (`2026-11-24`)：將 `AGENTS.md`、`CONTEXT.md`、`SPEC.md`、`TICKETS.md` 統一收斂至 `repos/What2Eat/` 根目錄。
- [x] **固化國際標準目錄拓撲與型別守門** (`2026-11-18`)：於 `SPEC.md` 登錄 W3C DTCG 3 級 Token，於 `AGENTS.md` 登錄 TypeScript 嚴格型別守門（禁止 `any`）。

## 🚀 即刻下一步行動 (Immediate Next Action)
- [ ] 待使用者確認開始後，執行 Ticket-001：安裝 Expo 與相關依賴並實作 4 大跨端基礎封裝組件（`src/components/primitives/`）。
