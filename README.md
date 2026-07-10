# order-line-push

網頁輸入訊息 → 推播到指定 LINE 群組的本機小工具。
前端純 HTML 表單 `POST /send` → 後端 Node/Express 呼叫 LINE Messaging API 的 push endpoint。

```
瀏覽器表單 (public/index.html)
   │  POST /send { message }
   ▼
本機 Node/Express (src/server.js) ── localhost:3000
   │  POST https://api.line.me/v2/bot/message/push
   ▼
LINE 平台 ──推播──▶ 目標 LINE 群組（Bot 在裡面）
```

## 目前進度

| 項目 | 狀態 |
|------|------|
| 程式碼（config / line / server / 前端 / setup 模式） | ✅ 完成，測試齊備 |
| LINE Channel access token | ✅ 已取得（存於本機 `.env`，**未進 git**） |
| 取得群組 ID（`LINE_GROUP_ID`） | ⬜ **待完成** — 需在可對外開通道的電腦上做 |
| 端對端驗收（實際送一則到群組） | ⬜ 待完成 |

> **為何換機**：取得 group ID 需要把本機 `localhost:3000` 暫時公開到網際網路（讓 LINE 伺服器打得到 `/webhook`）。原本這台電腦不方便做這件事，故改到另一台電腦接手。

## 換一台電腦接手：完整步驟

### 0. 前置

- Node.js **≥ 18**（本專案用內建 `fetch`）。
- 這台電腦要能跑 `cloudflared`（把 localhost 臨時對外）。
- 取得 `git clone` 或把整個資料夾複製過去。

### 1. 安裝相依套件

```bash
npm install
```

### 2. 建立 `.env` 並填入 token

`.env` 有被 `.gitignore` 忽略，**不會跟著 git 過來**，要在新電腦重建：

```bash
cp .env.example .env
```

然後編輯 `.env`，把 `LINE_TOKEN` 填成你的 Channel access token
（就是先前在 LINE Developers Console 核發、貼給 Claude 的那一組；請自行安全保管，勿寫進任何會進 git 的檔案）。
`LINE_GROUP_ID` 先留空，下一步取得。

### 3. 取得群組 ID（一次性）

前提：Bot（你的 LINE 官方帳號）**已成功加入目標群組**，且回應相關設定已開好（見下方「Bot 入群設定」）。

> **Bot 入群設定 —— 在 [LINE Official Account Manager](https://manager.line.biz/)，不是 Developers Console**
> 進官方帳號 →「設定」→「回應設定」：
> - **加入群組聊天及多人聊天室** → 設為「**接受邀請**」（沒開的話 bot 無法自動入群）
> - **自動回應訊息** → **關閉**
> - **Webhook** → **開啟**
>
> **常見卡點：邀請 bot 進群組後一直顯示「等待對方接受邀請」。**
> Bot 不是真人、**沒有「接受」按鈕**，你也無法替它按同意；它會不會自動接受，完全取決於上面「加入群組聊天及多人聊天室」開關。
> 把開關打開後，**先把 bot 從群組移除、再重新邀請一次**，這次就會自動入群、不再卡在等待。

1. 啟動 setup 模式伺服器：

   ```bash
   npm run setup:groupid
   ```

2. 另開一個終端，用 cloudflared 把 port 3000 臨時對外：

   ```bash
   cloudflared tunnel --url http://localhost:3000
   ```

   會得到一個公開網址，例如 `https://xxxx.trycloudflare.com`。
   （若沒裝 cloudflared：到 https://github.com/cloudflare/cloudflared/releases 下載對應平台單檔即可，免安裝。）

3. 到 LINE Developers Console → 你的 channel →「Messaging API」頁 → **Webhook URL** 填
   「公開網址 + `/webhook`」，例如 `https://xxxx.trycloudflare.com/webhook`，並把 **Use webhook 打開**。

4. 在**目標群組**隨便發一句話 → 跑 `setup:groupid` 的那個終端會印出：

   ```
   取得 groupId： Cxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

5. 把該 `Cxxxx...` 填入 `.env` 的 `LINE_GROUP_ID`。
   取得後即可關閉 cloudflared 與 setup 伺服器（正式送訊息走 push API，不需對外網址）。

### 4. 端對端驗收

```bash
npm start
```

瀏覽器開 http://localhost:3000 → 輸入一句話 → 按「送出」。
預期：網頁顯示「已送出 ✅」，且**目標 LINE 群組收到該訊息**。

## 常用指令

| 指令 | 用途 |
|------|------|
| `npm start` | 啟動正式伺服器（需 `LINE_TOKEN` + `LINE_GROUP_ID`） |
| `npm run setup:groupid` | setup 模式，取得群組 ID（不要求 `LINE_GROUP_ID`） |
| `npm test` | 跑單元測試（`node --test`） |

## 環境變數（`.env`）

| 變數 | 說明 |
|------|------|
| `LINE_TOKEN` | LINE Messaging API 的 Channel access token（必填） |
| `LINE_GROUP_ID` | 目標群組 ID（正式送訊息必填；setup 模式免填） |
| `PORT` | 本機伺服器 port，預設 `3000` |

## 相關文件

- 設計：`docs/superpowers/specs/2026-07-03-line-push-design.md`
- 開發計畫：`docs/superpowers/plans/2026-07-03-line-push.md`（Task 6 為 LINE 端手動設定）
