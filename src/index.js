import 'dotenv/config';
import { loadConfig } from './config.js';
import { createLineClient } from './line.js';
import { createApp } from './server.js';

const config = loadConfig();
const lineClient = createLineClient({ token: config.lineToken, groupId: config.lineGroupId });
const app = createApp({ lineClient });

app.listen(config.port, '127.0.0.1', () => {
  console.log(`伺服器已啟動：http://localhost:${config.port}`);
});
