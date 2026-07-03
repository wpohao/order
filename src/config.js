export function loadConfig({ requireGroupId = true } = {}) {
  const lineToken = process.env.LINE_TOKEN;
  const lineGroupId = process.env.LINE_GROUP_ID;
  const port = Number(process.env.PORT) || 3000;

  if (!lineToken) {
    throw new Error('缺少環境變數 LINE_TOKEN，請在 .env 設定 LINE Channel access token');
  }
  if (requireGroupId && !lineGroupId) {
    throw new Error('缺少環境變數 LINE_GROUP_ID，請先用 setup 模式取得群組 ID 後填入 .env');
  }

  return { lineToken, lineGroupId, port };
}
