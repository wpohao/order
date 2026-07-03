# 設計：網頁輸入訊息推播到 LINE 群組

- 日期：2026-07-03
- 狀態：已核准（brainstorming 階段）
- Repo：git@github.com:wpohao/order.git

## 目標

做一個本機自用的小工具：打開網頁 → 在文字框輸入訊息 → 按送出 → 訊息推播到指定的 LINE 群組。

## 需求確認（brainstorming 結果）

- 介面：**網頁**（輸入框 + 送出鈕）。
- 後端：**Node.js**。
- LINE 串接：**LINE Messaging API（官方帳號 Bot）**。LINE Notify 已於 2025-03-31 停止服務，不採用。
- LINE 現況：**從零開始**，需含完整設定步驟（建 OA → 開通 Messaging API → 取得 token → Bot 加入群組 → 取得 groupId）。
- 執行環境：**本機自用**（localhost），不需部署、域名、HTTPS。

### 明確排除（YAGNI）

- 不做送出歷史紀錄。
- 不做多群組 / 多目標。
- 不做登入 / 權限。
- 不接資料庫。
- 不做部署（先本機）。

## §1 整體架構

```
瀏覽器 (form: 文字框 + 送出鈕)
        │  POST /send { message }
        ▼
Node.js (Express) 本機伺服器  ── localhost:3000
        │  呼叫 LINE Messaging API  (POST /v2/bot/message/push)
        ▼
   LINE 平台  ──推播──▶  目標 LINE 群組（Bot 在裡面）
```

- 單一個小型 Express 專案，不接資料庫、不做登入。
- 敏感設定（Channel access token、groupId）放 `.env`，不進 git。
- 送出後，網頁顯示「成功 / 失敗」提示。
- 另含一條**一次性** `/webhook` 路由，只在設定階段用來抓 groupId，平常不影響送訊息。

## §2 檔案結構與各單元職責

```
order/
├── .env                 # 機密設定：LINE_TOKEN、LINE_GROUP_ID、PORT（不進 git）
├── .env.example         # 範本，標示要填哪些欄位（進 git）
├── .gitignore           # 忽略 .env、node_modules
├── package.json
├── src/
│   ├── server.js        # Express 入口：掛靜態網頁、/send、/webhook
│   ├── line.js          # 封裝 LINE API 呼叫（pushMessage）
│   └── config.js        # 讀 .env、集中驗證必要環境變數
└── public/
    └── index.html       # 前端：文字框 + 送出鈕 + 結果提示（純 HTML + 少量 JS）
```

單元邊界：

- **`line.js`** — 只負責「給文字 → 呼叫 LINE push」，不碰 HTTP 請求細節。未來要改送給個人 / 多群組只改這裡。
  - 介面：`pushMessage(text: string): Promise<void>`（失敗時 throw，附帶 LINE 回傳內容）。
  - 依賴：`config`（token、groupId）、`fetch`。
- **`server.js`** — 只負責路由與把 request 轉給 `line.js`。
  - 路由：`GET /`（靜態頁）、`POST /send`（送訊息）、`POST /webhook`（一次性抓 groupId）。
- **`config.js`** — 集中讀 `.env` 並驗證；`LINE_TOKEN` 缺少時**啟動即報清楚的錯**，而非送出時才爆。
  - 介面：匯出 `{ lineToken, lineGroupId, port }`。
- **`/webhook`** — 收到群組事件時 `console.log` 出 `source.groupId`；設定完成後可保留（不影響）或移除。

## §3 LINE 端設定步驟（從零，實作時逐步帶）

1. **建 LINE Official Account**：LINE Developers Console 建 Provider，建立一個 **Messaging API** channel。
2. **取得 Channel access token**：於 channel 的 Messaging API 頁面核發長期 token → 填入 `.env` 的 `LINE_TOKEN`。
3. **Bot 加入群組**：手機邀請此官方帳號進目標群組；於 console 關閉「自動回覆」、開啟「允許加入群組」。
4. **取得 groupId（一次性）**：
   - 本機跑起 `/webhook` 路由 → 用 cloudflared 臨時對外 → 公開網址填入 channel 的 Webhook URL 並啟用。
   - 在群組發一句話 → 後端 log 出 `groupId` → 填入 `.env` 的 `LINE_GROUP_ID`。
   - 取得後即可關閉 tunnel（送訊息用 push API，不需對外網址）。
5. **測試**：開 `localhost:3000` → 輸入文字送出 → 群組應收到。

## §4 錯誤處理與測試

### 錯誤處理

- `POST /send`：
  - `message` 為空 → 回 400，網頁顯示提示。
  - LINE 回非 2xx（token 錯 / groupId 錯 / 其他）→ 回 500，網頁顯示紅字錯誤；後端 log 出 LINE 回傳的 status 與 body。
- 啟動時 `LINE_TOKEN` 或 `LINE_GROUP_ID` 缺少 → 明確錯誤訊息並中止（webhook 抓 groupId 階段除外，該階段允許 `LINE_GROUP_ID` 尚未設定）。

### 測試

- **單元測試**：`line.js` 以假 token + mock `fetch` 驗證正確組出 request（endpoint、headers、body 的 `to` 與 `messages`）。
- **手動驗收**：實際送一則訊息，確認群組收到。

## 設定值一覽（`.env.example`）

```
LINE_TOKEN=            # LINE Messaging API 的 Channel access token
LINE_GROUP_ID=        # 目標群組 ID（由 §3 步驟 4 取得）
PORT=3000
```
