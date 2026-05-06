import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadDotEnv(file = ".env") {
  const path = resolve(process.cwd(), file);
  if (!existsSync(path)) return;

  const lines = readFileSync(path, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const equals = trimmed.indexOf("=");
    if (equals === -1) continue;

    const key = trimmed.slice(0, equals).trim();
    let value = trimmed.slice(equals + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) process.env[key] = value;
  }
}

function integerEnv(name, fallback) {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function booleanEnv(name, fallback = false) {
  const raw = process.env[name];
  if (!raw) return fallback;
  return ["1", "true", "yes", "on"].includes(raw.toLowerCase());
}

loadDotEnv();

export const config = {
  aiProvider: (process.env.AI_PROVIDER ?? "gemini").toLowerCase(),
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN ?? "",
  openAiApiKey: process.env.OPENAI_API_KEY ?? "",
  openAiModel: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
  webhookSecret: process.env.WEBHOOK_SECRET ?? "",
  botName: process.env.BOT_NAME ?? "Support Bot",
  groupName: process.env.GROUP_NAME ?? "this Telegram group",
  knowledgeDir: process.env.KNOWLEDGE_DIR ?? "knowledge",
  dataDir: process.env.DATA_DIR ?? "data",
  respondToAll: booleanEnv("RESPOND_TO_ALL", false),
  welcomeEnabled: booleanEnv("WELCOME_ENABLED", true),
  welcomeMessage:
    process.env.WELCOME_MESSAGE ??
    "Welcome {name} to {group}. Read the pinned messages, use /ask for support questions, and never share seed phrases, private keys, passwords, or one-time codes.",
  maxHistoryMessages: integerEnv("MAX_HISTORY_MESSAGES", 8),
  maxKnowledgeChars: integerEnv("MAX_KNOWLEDGE_CHARS", 45000),
  maxOutputTokens: integerEnv("MAX_OUTPUT_TOKENS", 700),
  rateLimitPerMinute: integerEnv("RATE_LIMIT_PER_MINUTE", 12),
  supportEscalationChatId: process.env.SUPPORT_ESCALATION_CHAT_ID ?? ""
};

export function validateConfig() {
  const missing = getMissingConfig();
  if (!["gemini", "openai"].includes(config.aiProvider)) {
    throw new Error(`Unsupported AI_PROVIDER: ${config.aiProvider}. Use "gemini" or "openai".`);
  }
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}

export function getMissingConfig() {
  const missing = [];
  if (!config.telegramBotToken) missing.push("TELEGRAM_BOT_TOKEN");
  if (config.aiProvider === "gemini" && !config.geminiApiKey) missing.push("GEMINI_API_KEY");
  if (config.aiProvider === "openai" && !config.openAiApiKey) missing.push("OPENAI_API_KEY");
  return missing;
}
