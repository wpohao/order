import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLineClient } from '../src/line.js';

test('pushMessage 送出正確的 request', async () => {
  const calls = [];
  const fakeFetch = async (url, opts) => {
    calls.push({ url, opts });
    return { ok: true, status: 200, text: async () => '' };
  };
  const client = createLineClient({ token: 'tok', groupId: 'G123', fetchImpl: fakeFetch });

  await client.pushMessage('哈囉');

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.line.me/v2/bot/message/push');
  assert.equal(calls[0].opts.method, 'POST');
  assert.equal(calls[0].opts.headers.Authorization, 'Bearer tok');
  assert.equal(calls[0].opts.headers['Content-Type'], 'application/json');
  const body = JSON.parse(calls[0].opts.body);
  assert.equal(body.to, 'G123');
  assert.deepEqual(body.messages, [{ type: 'text', text: '哈囉' }]);
});

test('LINE 回非 2xx 時丟錯並帶 status', async () => {
  const fakeFetch = async () => ({ ok: false, status: 401, text: async () => 'Unauthorized' });
  const client = createLineClient({ token: 'bad', groupId: 'G123', fetchImpl: fakeFetch });
  await assert.rejects(() => client.pushMessage('x'), /401.*Unauthorized/);
});
