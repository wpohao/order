import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ lineClient }) {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.post('/send', async (req, res) => {
    const raw = req.body?.message;
    const message = typeof raw === 'string' ? raw.trim() : '';
    if (!message) {
      return res.status(400).json({ ok: false, error: '訊息不可為空' });
    }
    try {
      await lineClient.pushMessage(message);
      res.json({ ok: true });
    } catch (err) {
      console.error('送出失敗：', err.message);
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.post('/webhook', (req, res) => {
    const events = req.body?.events ?? [];
    for (const ev of events) {
      if (ev.source?.groupId) {
        console.log('取得 groupId：', ev.source.groupId);
      }
    }
    res.sendStatus(200);
  });

  return app;
}
