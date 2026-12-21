# What2Eat 外食決策所

> **30 秒解決今天吃什麼！** 跨平台輕量化日常外食決策輔助 App（React Native / Expo / TypeScript / Expo Web PWA），透過減法候選、二選一淘汰賽、代罪羔羊命運輪盤與多人匿名投票，終結「選擇困難」與「聚餐社交避責」。

---

## 核心功能

### 單人快速選餐
- **任意起點定位**：支援 GPS 目前定位、台灣地址／地標搜尋與互動地圖點選（冷啟動不強制索取權限，拒絕定位亦可手動選擇）。
- **餐期置頂與精準快篩**：
  - 獨立置頂 5 大餐期：`早餐` / `早午餐` / `午餐` / `晚餐` / `宵夜`
  - 價格區間：`0-200$` / `200-400$` / `400~$`（卡片直接顯示實際 `NT$ min–max`）
  - 餐點等待時長：`20分` / `30分` / `45分` / `不限`（直接比對預估等待與出餐時長）
  - 9 大各國料理菜系、5 種飲食禁忌（素食／減脂／無麩質／不吃牛／不吃豬）、絕不吃硬排除、辣度、用餐環境機能與步行／騎車切換
- **減法候選與換批**：從周邊最近 20 家可用池中預設收斂為 3–5 家（可自由切換 3 / 5 / 10 / 20 家並換批）。
- **第二層決策遊戲與結果出口**：二選一淘汰賽、代罪羔羊命運輪盤、一鍵跳轉 Google Maps 導航與評論、分享結果、反悔重抽、回訪集星卡（5 顆星里程碑）與踩雷永久封印。

### 跨手機多人匿名房（M2）
- **4 碼即時房間**：主揪建房產生 4 碼房號與 `/room/:code` 網頁連結，親友免下載 App 即可透過手機瀏覽器加入。
- **匿名防避責機制**：全員地雷否決 ➔ 2 人走 `5-3-1` 切蛋糕／3+ 人走 `5 顆星` 配額盲投 ➔ 零交集或平手轉入全房同步旋轉的命運輪盤。

### 雙端音效與體感回饋
- Web Audio 8 小節原創 Lo-fi 循環背景音樂＋7 種互動音效與震動，原生端自動切換 `expo-audio` / `expo-haptics`，右上角可隨時靜音或調整。

---

## 技術棧與架構

| 層級 | 技術選型 |
| :--- | :--- |
| 前端框架 | Expo（React Native + Expo Web PWA）、React Navigation |
| 語言與型別 | TypeScript（`strict` 模式，全專案禁用 `any`） |
| 狀態管理 | Zustand + AsyncStorage（本地偏好／防膩／集星／封印） |
| 餐廳與地圖資料源 | OpenStreetMap Overpass API + Nominatim（500m 地理格 15 分鐘 TTL 快取）＋內建斗六周邊 28 家精裝示範庫 |
| 多人即時後端 | Firebase Firestore Modular JS SDK（Spark 免費方案，未設定時自動降級本機記憶體模擬） |
| 靜態護欄與測試 | Python 護欄腳本（`scripts/check_guardrails.py`）+ `unittest` + Jest + GitHub Actions CI + Gitleaks |

```text
src/
├── api/          # 資料源隔離（OSM Overpass/Nominatim、精裝示範庫、Firebase Firestore）
├── audio/        # Web Audio / expo-audio 音效與震動系統
├── components/
│   ├── primitives/  # 跨端基礎積木（AppScreen, AppText, AppButton, AppCard 等）
│   └── composite/   # 複合業務組件（篩選抽屜、命運輪盤、餐廳卡片、多人房間視圖）
├── context/      # 決策流程與音效回饋 Context
├── engine/       # 純演算法層（地理換算、篩選排序、決策遊戲、多人共識，零 React/RN/Expo 依賴）
├── hooks/        # React Hooks 轉接層（定位、決策引擎、Firestore 房間訂閱）
├── navigation/   # React Navigation Native Stack + Web linking (/room/:code)
├── screens/      # 頁面容器（首頁、推薦快篩、決策、結果、回訪收藏、多人房間）
├── store/        # Zustand Client State
├── theme/        # Semantic Colors & Spacing Tokens
└── types/        # 資料契約 SSOT（RestaurantCardDTO, RoomDTO）
```

---

## 快速開始

### 環境需求
- Node.js `22.x` 與 npm
- Python `3.10+`（執行靜態護欄與音效生成腳本用）

### 安裝與啟動
```bash
git clone https://github.com/LeoJan0428/What2Eat.git
cd What2Eat
npm install

# 啟動 Expo Web 開發模式
npm run web

# 或啟動 Expo（支援 Expo Go 掃碼測試）
npm start

# 打包可部署之 Web PWA 靜態檔至 dist/
npm run build:web
```

### 多人匿名房（Firebase Spark 設定）
未設定環境變數時，App 會自動使用本機記憶體模擬房間，不影響單人決策與本地體驗。若需啟用跨手機即時連線：
1. 複製 `.env.example` 為 `.env`，填入 Firebase Web App 公開設定（**切勿提交 `.env` 至版控**）：
   ```bash
   cp .env.example .env
   ```
2. 部署 Firestore 安全規則（[firestore.rules](./firestore.rules)）：
   ```bash
   firebase deploy --only firestore:rules
   ```

### 本地品質驗證指令
```bash
python scripts/check_guardrails.py
python -m unittest discover -s tests -p "test_*.py" -v
npx tsc --noEmit
npm test -- --watchAll=false
```

---

## 法規遵循、隱私權與免責聲明

### 1. 開源授權（MIT License）
本專案原始碼採 [MIT License](./LICENSE) 授權釋出，依「現狀」（"AS IS"）提供，不附帶任何明示或默示擔保。任何人均可自由使用、複製、修改與散布，但須保留原著作權聲明與授權條款。

### 2. 地圖資料歸屬與使用規範（OpenStreetMap / ODbL 1.0）
- 外部地圖與周邊餐廳資訊來源為 **OpenStreetMap**，`© OpenStreetMap contributors`，依 [Open Database License (ODbL 1.0)](https://opendatacommons.org/licenses/odbl/) 授權使用。
- 應用程式查詢遵循 Overpass API 與 [Nominatim Usage Policy](https://operations.osmfoundation.org/policies/nominatim/)，內建 **500 公尺地理格、15 分鐘 TTL 快取**以降低對公共 API 的負載。
- 若您自行部署高流量公開服務，請改用自架端點或商業圖資 API，勿濫用公共社群伺服器。

### 3. 個人資料保護與隱私聲明（台灣《個人資料保護法》原則）
- **零註冊、不蒐集個人識別資料（PII）**：本專案不設會員系統，不蒐集姓名、電話、電子郵件、身分證字號或裝置通訊錄。
- **定位權限軟提示與本地運算**：冷啟動不會強制請求 GPS 權限。使用者主動同意定位後，經緯度僅於裝置端用於計算距離與向地圖服務查詢鄰近店家，不會由本專案伺服器長期保存或建檔；拒絕授權仍可手動搜尋或地圖點選。
- **本機儲存**：偏好設定、近期吃過防膩紀錄、回訪集星卡與永久封印名單僅儲存於使用者裝置本機（`AsyncStorage` / `localStorage`），使用者可隨時於應用程式內解除或清除瀏覽器／App 資料。
- **多人匿名房資料生命周期**：系統僅為參與者產生隨機匿名識別碼（`guestToken`）與座號，投票期間不公開個人投票內容；房間具備 **24 小時 TTL** 逾期限制。若自行架設 Firebase Firestore 後端，部署者應依 Firebase 服務條款及當地個資法規自行管理安全規則與資料定期清理。

### 4. 飲食安全、過敏原與資訊正確性免責聲明
- 外部開放地圖來源（OSM）之料理分類、價格區間、預估等待時長與飲食禁忌標籤皆由演算法依公開關鍵字與標籤推斷（資料欄位標記為 `dietaryConfidence: 'estimated'`），**僅供決策輔助參考**。
- **過敏原與嚴格飲食禁忌警語**：素食（全素／蛋奶素／五辛素）、清真、無麩質、不吃牛／豬或對特定食材過敏者，**請務必於點餐前直接向店家確認實際食材、調味、鍋具與交叉汙染風險**。開發者與貢獻者不對因參考本軟體資訊而產生之健康損害、過敏反應或消費爭議承擔法律責任。
- 實際營業時間、公休日、價格與菜單請以現場店家及 Google Maps 最新公告為準。

### 5. 第三方服務與商標聲明
- 本專案提供之 Google Maps、Apple Maps 及外送搜尋外連僅為使用者便利導航，本專案與 Google LLC、Apple Inc.、Firebase 等第三方服務**無任何隸屬、合作、贊助或背書關係**；相關名稱與商標均屬各自權利人所有。
- 內建示範資料庫僅整理公開商圈資訊供展示與測試使用，不代表任何學校、機關或商家之官方立場。

### 6. 資訊安全與漏洞回報
- 本專案嚴禁將 `.env`、私鑰或憑證提交至版本控制，GitHub Actions CI 已常駐 **Gitleaks** 秘密掃描。
- 若發現安全漏洞、隱私風險或合規問題，請勿直接公開利用細節，歡迎透過 GitHub Security Advisories 或 Issue 回報。
