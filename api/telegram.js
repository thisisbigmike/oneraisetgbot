import { config, getMissingConfig, validateConfig } from "../src/config.js";
import { createSupportBot } from "../src/create-bot.js";
import { loadKnowledge } from "../src/knowledge.js";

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
    const missing = getMissingConfig();
    const knowledge = loadKnowledge({
      dir: config.knowledgeDir,
      maxChars: config.maxKnowledgeChars
    });

    res.status(missing.length === 0 ? 200 : 500).json({
      ok: missing.length === 0,
      service: "telegram-ai-support-bot",
      aiProvider: config.aiProvider,
      model: config.aiProvider === "gemini" ? config.geminiModel : config.openAiModel,
      botName: config.botName,
      groupName: config.groupName,
      hasTelegramToken: Boolean(config.telegramBotToken),
      hasGeminiKey: Boolean(config.geminiApiKey),
      hasOpenAiKey: Boolean(config.openAiApiKey),
      hasWebhookSecret: Boolean(config.webhookSecret),
      missing,
      knowledgeFiles: knowledge.files,
      totalKnowledgeFiles: knowledge.totalFiles
    });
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
    await bot.handleUpdate(parseUpdate(req.body));
    res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Webhook handling failed:", error);
    res.status(200).json({ ok: false });
  }
}

function parseUpdate(body) {
  if (typeof body === "string") return JSON.parse(body);
  return body;
}
