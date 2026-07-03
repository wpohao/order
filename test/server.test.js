import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.js';

function startApp(lineClient) {
  const app = createApp({ lineClient });
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      resolve({ server, base: `http://localhost:${port}` });
    });
  });
}

test('POST /send 空訊息回 400', async () => {
  const { server, base } = await startApp({ pushMessage: async () => {} });
  try {
    const res = await fetch(`${base}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '   ' }),
    });
    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.ok, false);
  } finally {
    server.close();
  }
});

test('POST /send 有訊息時呼叫 pushMessage 並回 ok', async () => {
  const sent = [];
  const { server, base } = await startApp({ pushMessage: async (t) => { sent.push(t); } });
  try {
    const res = await fetch(`${base}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '哈囉' }),
    });
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(json.ok, true);
    assert.deepEqual(sent, ['哈囉']);
  } finally {
    server.close();
  }
});

test('POST /send push 失敗時回 500', async () => {
  const failing = { pushMessage: async () => { throw new Error('LINE API 回應 401: Unauthorized'); } };
  const { server, base } = await startApp(failing);
  try {
    const res = await fetch(`${base}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '哈囉' }),
    });
    assert.equal(res.status, 500);
    const json = await res.json();
    assert.equal(json.ok, false);
    assert.match(json.error, /401/);
  } finally {
    server.close();
  }
});

test('POST /send 非字串訊息回 400 而非崩潰', async () => {
  const { server, base } = await startApp({ pushMessage: async () => {} });
  try {
    const res = await fetch(`${base}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 42 }),
    });
    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.ok, false);
  } finally {
    server.close();
  }
});
