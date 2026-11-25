# DESIGN_REVIEW_CHECKLIST.md: What2Eat 反 AI 味與雙層視覺審查守門 (Design Review Gate)

> 參考 [impeccable.style](https://impeccable.style/) 雙層設計審查法（Layer 1 `/critique` 美學與資訊節奏 ＋ Layer 2 `/audit` 工程與無障礙稽核），對齊本專案 [SPEC.md](./SPEC.md) 與 [AGENTS.md](./AGENTS.md) 規範。
> 凡涉及 UI 畫面、元件或設計系統變更之 Pull Request，**MUST 先清零所有 Layer 2 P0 阻斷項**始得合併。

---

## 1. Layer 1 — Slop Detector & UX Critique (`/critique`)

> 標竿對齊：《Crouton》（極致減法留白與單手高效率互動）、Mobbin 真實餐飲卡片；避開 AI 預設模板腔（AI Design Slop）。

### 1.1 Anti-AI-Slop Detector（禁止清單）
- **禁止無意義紫藍漸層與過度霓虹發光**：必須嚴守 `src/theme/colors.ts` 暖橘主色 (`#FF6B00`) 與中性底色，不得出現 AI 預設紫/藍 Hero 漸層。
- **禁止無機能價值的 Glassmorphism**：不得為了「看起來很潮」在卡片或按鈕上盲加模糊毛玻璃，影響長輩／戶外強光可讀性。
- **禁止 Card-in-Card 套娃**：卡片內部不得再嵌套多層帶邊框與陰影的小卡片；資訊分區改用 8pt 間距與字重層級拉開。
- **禁止彩色底配低對比灰字**：標籤 Chip 或警告條內文字必須維持清晰可讀（不得用淺灰字壓在彩色或淺橘底上）。
- **禁止均質方塊網格與冗長文案**：禁止塞滿等寬無重點方塊與兩行以上廢話說明，畫面文案必須一眼掃過即懂。

### 1.2 選擇減法與 30 秒決策節奏 (Choice-Overload & 30s Rule)
- **選項數量硬上限**：單次推薦、投票或對決畫面同時呈現餐廳數量嚴格限制在 `3 ~ 5` 家以內，絕不渲染無限制瀑布流。
- **單一明確主行動 (Single Primary CTA)**：每個畫面只能有一個視覺焦點主按鈕（例如「就吃這家」、「轉動命運輪盤」），次要操作降為文字鈕或輔助圖示。
- **8pt 空間韻律與呼吸留白**：統一引用 `src/theme/spacing.ts`（`4 / 8 / 16 / 24 / 32 / 48`），以留白代替分割線。

### 1.3 可執行設計微調詞彙 (Actionable Steering Vocabulary)
審查設計稿或實機截圖時，禁止只寫「再好看一點」，請改用明確調整指令：
- **`/bolder`**：層級太扁平時，放大標題字級／對比與主 CTA 權重，不用漸層敷衍。
- **`/quieter`**：畫面太吵雜時，移除多餘裝飾框線、降級次要標籤飽和度。
- **`/distill`**：資訊過載時，砍掉非決策必要欄位（30 秒決策不需要完整評論段落）。
- **`/typeset`**：中文斷行失衡或數字難對齊時，校準字重階層、行高與 tabular 數字。
- **`/layout`**：安全區或間距貼邊時，重整 8pt 網格對齊與彈性容器留白。
- **`/polish`**：對齊 iOS/Android 陰影、圖示細節與按鈕按下回饋。
- **`/harden`**：補齊長店名溢出、斷網載入、空資料與權限拒絕降級邊界。

---

## 2. Layer 2 — Technical & Cross-Platform Audit (`/audit`, P0–P3 Severity)

| 嚴重度 | 檢查項目 | 驗收標準 (Pass Criteria) |
| :--- | :--- | :--- |
| **P0 (Merge Blocker)** | **Figma SSOT 來源守門** | 開發節點 **MUST** 來自 Figma `🚀 Ready for Dev` 分頁（禁止照抄 `🎨 Exploration` 草稿）。 |
| **P0 (Merge Blocker)** | **資料契約一致 (`RestaurantCardDTO`)** | 畫面欄位嚴格對應 `src/types/restaurant.dto.ts`，禁止渲染未定義之虛構欄位。 |
| **P0 (Merge Blocker)** | **4 態極端邊界完整** | 實作並測試 `Loading`、`Empty`、`Error` 與 `Overflow`（15 字以上中文長店名 `numberOfLines` + ellipsis 不撐爆卡片）。 |
| **P0 (Merge Blocker)** | **包容性返回防呆** | 所有彈窗、抽屜與子視圖皆有顯式關閉/返回鈕（`✕` / `<`），且 Android 透過 `AppScreen` 支援原生 `BackHandler`。 |
| **P0 (Merge Blocker)** | **Primitives 封裝合規** | `src/components/primitives/` 以外零裸寫 RN 原生元件（`scripts/check_guardrails.py` 通過）。 |
| **P0 (Merge Blocker)** | **觸控熱區門檻** | 所有可點擊元件含 `hitSlop` 或尺寸 $\ge 44 \times 44\text{ px}$。 |
| **P0 (Merge Blocker)** | **GPS 軟提示與手動降級** | 冷啟動不強索權限；拒絕定位時可無縫切換「手動選擇校區/地標（校門口/大禮堂/宿舍區）」。 |
| **P1 (Pre-Release)** | **Android 中文字體置中防偏** | 文字皆透過 `AppText` 注入 `includeFontPadding: false` 與 `textAlignVertical: 'center'`。 |
| **P1 (Pre-Release)** | **iPhone 16 安全區與鍵盤避讓** | 基準 `393x852 pt` 無硬編碼寬度；動態島、底部橫條與軟鍵盤不遮擋按鈕與輸入框。 |
| **P1 (Pre-Release)** | **Semantic Token 與 WCAG 對比** | Light / Dark 雙模式文字對比度 $\ge 4.5:1$，且 `src/theme/` 以外零硬編碼 Hex 色碼。 |
| **P2 (Should Fix)** | **圖片容器與分享保底** | 餐廳主圖鎖定 `16:9` 比例不跳動；房間分享同時支援原生 `Share.share()` 與「一鍵複製房號」。 |
| **P3 (Polish)** | **雙端陰影與動態回饋** | iOS `shadow*` 與 Android `elevation` 層次一致，按下/滑卡反饋流暢無掉幀。 |

---

## 3. Pre-PR Gate Sign-off Checklist

提送 UI 相關 Pull Request 前，請於 PR 描述複製並勾選：

```markdown
- [ ] Figma 來源已確認為 `🚀 Ready for Dev` 且欄位對齊 `RestaurantCardDTO`
- [ ] 已完成 Layer 1 `/critique` 反 AI 味檢視（無紫藍漸層/套娃卡片，選項 <= 3~5 家）
- [ ] 已清空所有 Layer 2 P0 阻斷項（4 態邊界、顯式關閉鈕、GPS 降級、>=44px 熱區）
- [ ] 已通過本地 `python scripts/check_guardrails.py` 與 `npx tsc --noEmit`
```
