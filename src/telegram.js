const TELEGRAM_LIMIT = 4096;

export class TelegramClient {
  constructor(token) {
    this.token = token;
    this.baseUrl = `https://api.telegram.org/bot${token}`;
  }

  async request(method, payload = {}) {
    const response = await fetch(`${this.baseUrl}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });

    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.ok === false) {
      const description = body.description ?? response.statusText;
      throw new Error(`Telegram ${method} failed: ${description}`);
    }

    return body.result;
  }

  getMe() {
    return this.request("getMe");
  }

  deleteWebhook() {
    return this.request("deleteWebhook", { drop_pending_updates: false });
  }

  getUpdates(offset, timeout = 30) {
    return this.request("getUpdates", {
      offset,
      timeout,
      allowed_updates: ["message"]
    });
  }

  sendChatAction(chatId, action = "typing", extra = {}) {
    return this.request("sendChatAction", {
      chat_id: chatId,
      action,
      ...extra
    });
  }

  sendMessage(chatId, text, extra = {}) {
    return this.request("sendMessage", {
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
      ...extra
    });
  }
}

export function splitTelegramText(text, limit = TELEGRAM_LIMIT - 200) {
  if (text.length <= limit) return [text];

  const chunks = [];
  let remaining = text;
  while (remaining.length > limit) {
    const slice = remaining.slice(0, limit);
    const breakAt = Math.max(
      slice.lastIndexOf("\n\n"),
      slice.lastIndexOf("\n"),
      slice.lastIndexOf(". "),
      slice.lastIndexOf(" ")
    );
    const end = breakAt > limit * 0.55 ? breakAt + 1 : limit;
    chunks.push(remaining.slice(0, end).trim());
    remaining = remaining.slice(end).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}
