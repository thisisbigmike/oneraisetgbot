import { config, validateConfig } from "../src/config.js";
import { TelegramClient } from "../src/telegram.js";

validateConfig();

const baseUrl = process.argv[2];
if (!baseUrl) {
  console.error("Usage: npm run set-webhook -- https://your-project.vercel.app");
  process.exit(1);
}

const webhookUrl = `${baseUrl.replace(/\/$/, "")}/api/telegram`;
const telegram = new TelegramClient(config.telegramBotToken);

await telegram.request("setWebhook", {
  url: webhookUrl,
  allowed_updates: ["message"],
  secret_token: config.webhookSecret || undefined,
  drop_pending_updates: false
});

console.log(`Telegram webhook set to ${webhookUrl}`);
