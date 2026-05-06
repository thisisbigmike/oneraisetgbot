import { config, validateConfig } from "../src/config.js";
import { createSupportBot } from "../src/create-bot.js";

let botPromise;

async function getBot() {
  if (!botPromise) {
    botPromise = (async () => {
      validateConfig();
      const bot = createSupportBot({ useMemoryStore: true });
      await bot.loadIdentity();
      return bot;
    })();
  }

  return botPromise;
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    res.status(200).json({ ok: true, service: "telegram-ai-support-bot" });
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    res.status(405).json({ ok: false, error: "Method not allowed" });
    return;
  }

  if (config.webhookSecret) {
    const received = req.headers["x-telegram-bot-api-secret-token"];
    if (received !== config.webhookSecret) {
      res.status(401).json({ ok: false, error: "Invalid webhook secret" });
      return;
    }
  }

  try {
    const bot = await getBot();
    await bot.handleUpdate(req.body);
    res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Webhook handling failed:", error);
    res.status(200).json({ ok: false });
  }
}
