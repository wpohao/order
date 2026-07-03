import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';

test('缺少 LINE_TOKEN 時丟錯', () => {
  delete process.env.LINE_TOKEN;
  process.env.LINE_GROUP_ID = 'G123';
  assert.throws(() => loadConfig(), /LINE_TOKEN/);
});

test('齊全時回傳設定值', () => {
  process.env.LINE_TOKEN = 'tok';
  process.env.LINE_GROUP_ID = 'G123';
  process.env.PORT = '4000';
  const cfg = loadConfig();
  assert.equal(cfg.lineToken, 'tok');
  assert.equal(cfg.lineGroupId, 'G123');
  assert.equal(cfg.port, 4000);
});

test('requireGroupId=false 時允許沒有 groupId', () => {
  process.env.LINE_TOKEN = 'tok';
  delete process.env.LINE_GROUP_ID;
  const cfg = loadConfig({ requireGroupId: false });
  assert.equal(cfg.lineGroupId, undefined);
});
