const LINE_PUSH_URL = 'https://api.line.me/v2/bot/message/push';

export function createLineClient({ token, groupId, fetchImpl = fetch }) {
  async function pushMessage(text) {
    const res = await fetchImpl(LINE_PUSH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to: groupId,
        messages: [{ type: 'text', text }],
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`LINE API 回應 ${res.status}: ${body}`);
    }
  }

  return { pushMessage };
}
