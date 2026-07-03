import 'dotenv/config';
import { loadConfig } from './config.js';
import { createLineClient } from './line.js';
import { createApp } from './server.js';

// setup 模式：此時 LINE_GROUP_ID 尚未取得，故不要求
const config = loadConfig({ requireGroupId: false });
const lineClient = createLineClient({ token: config.lineToken, groupId: config.lineGroupId });
const app = createApp({ lineClient });

app.listen(config.port, '127.0.0.1', () => {
  console.log(`[setup 模式] 伺服器已啟動：http://localhost:${config.port}`);
  console.log('步驟：用 cloudflared 對外 → 把「公開網址 + /webhook」設為 LINE Webhook URL 並啟用');
  console.log('      → 在目標群組發一句話 → 這裡會印出 groupId → 填入 .env 的 LINE_GROUP_ID');
});
