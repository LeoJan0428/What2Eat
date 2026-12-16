# AGENTS.md: What2Eat 領域專屬法典 (Domain Rules)

> [!IMPORTANT]
> **專案領域邊界守護指令（繼承根目錄 `[GLOBAL-CONSTITUTION]`）**  
> 本檔案為本專案領域特化唯一事實來源（SSOT），嚴格限制在 50 行以內。

## 1. 領域不變量 (Domain Invariants)
- **跨端封裝防呆 (Primitive Wrapper SSOT)**：全專案嚴禁裸寫原生組件（裸 Text/裸 View/裸 TouchableOpacity），一律調用 `src/components/primitives/`（AppScreen, AppText, AppButton, AppCard），自動吸收雙端安全區、軟鍵盤、字體裁切、陰影與 44px 觸控熱區差異。
- **跨平台基準與安全區域 (Cross-Platform Viewport SSOT)**：UI 設計基準唯一錨定 iPhone 16 (393x852 pt) 搭配 Auto Layout (Fill container)；前端一律採用 SafeArea 隔離動態島與返回橫條，嚴禁硬編碼固定寬度像素。
- **包容性返回防呆 (Inclusive Navigation)**：所有彈窗、抽屜與子視圖 MUST 提供顯式關閉或返回按鈕（`✕` 或 `<`），嚴防 iOS 卡死；Android 端 MUST 透過 `BackHandler` 監聽原生返回手勢。
- **決策減法與抗過載 (Anti-Choice-Overload)**：預設維持 3~5 家減法候選以防選擇過載；單人與多人模式支援在最近 20 家池內切換顯示／候選家數（3/5/10/20）與換批（2 人 5-3-1 維持 5→3→1 規則），嚴禁無篩選條件的無上限瀑布流。
- **無狀態匿名盲選 (Anonymous Consensus)**：群體決策模組必須採用去中心化匿名投票機制，禁止在結果揭露前洩漏任一參與者投票細節以防社交避責破功。
- **資料隔離與地理快取**：餐廳資料源（Google Places / 本地種子）必須具備本地隔離儲存與經緯度快取，嚴禁於即時請求中無限制輪詢外部收費 API。
- **架構正交分層**：業務決策引擎（決策輪盤、共識演算法、推薦啟發式）必須收斂於 `src/engine/`（嚴禁 import `react` / `react-native` / `expo`），與展示層完全解耦。
- **雙向契約交付守門 (Design-Dev Contract Gate)**：Agent 實作 UI 畫面時，MUST 僅以 Figma「🚀 Ready for Dev」之定稿節點為唯一事實來源（調用 figma_figma MCP 之 get_design_context），且 MUST 於轉譯前核對畫面欄位是否符合 SPEC.md 之 `RestaurantCardDTO` 與 4 態邊界（Loading/Empty/Error/Overflow），NEVER 依據「🎨 Exploration」草稿實作或盲目照抄未定義之虛構欄位。
- **TypeScript 嚴格型別守門 (Strict Typing SSOT)**：全專案嚴禁使用 `any` 逃避型別檢查；所有餐廳資料流 MUST 依據 SPEC.md 定案之 `RestaurantCardDTO` 建立強型別契約。
- **反 AI 味與雙層視覺守門 (Design Review Gate)**：所有 UI 變更 MUST 通過 `DESIGN_REVIEW_CHECKLIST.md` 之 Layer 1（反 AI 味與減法檢視）與 Layer 2 全部 P0 阻斷項始得合併 PR。

## 2. 本地驗證指令 (Verification Command)
```powershell
python scripts/check_guardrails.py
python -m unittest discover -s tests -p "test_*.py" -v
npx tsc --noEmit
npm test -- --watchAll=false
```
