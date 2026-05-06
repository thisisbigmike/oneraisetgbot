import { SupportBot } from "./bot.js";
import { config } from "./config.js";
import { GeminiClient } from "./gemini.js";
import { OpenAIClient } from "./openai.js";
import { RateLimiter } from "./rate-limit.js";
import { ConversationStore, MemoryConversationStore } from "./store.js";
import { TelegramClient } from "./telegram.js";

export function createAiClient() {
  if (config.aiProvider === "gemini") {
    return new GeminiClient({
      apiKey: config.geminiApiKey,
      model: config.geminiModel,
      maxOutputTokens: config.maxOutputTokens
    });
  }

  return new OpenAIClient({
    apiKey: config.openAiApiKey,
    model: config.openAiModel,
    maxOutputTokens: config.maxOutputTokens
  });
}

export function createSupportBot({ useMemoryStore = false } = {}) {
  return new SupportBot({
    telegram: new TelegramClient(config.telegramBotToken),
    ai: createAiClient(),
    store: useMemoryStore
      ? new MemoryConversationStore({
          maxHistoryMessages: config.maxHistoryMessages
        })
      : new ConversationStore({
          dataDir: config.dataDir,
          maxHistoryMessages: config.maxHistoryMessages
        }),
    limiter: new RateLimiter({
      limitPerMinute: config.rateLimitPerMinute
    })
  });
}
