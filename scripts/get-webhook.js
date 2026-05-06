import { config, validateConfig } from "../src/config.js";
import { TelegramClient } from "../src/telegram.js";

validateConfig();

const telegram = new TelegramClient(config.telegramBotToken);
const info = await telegram.request("getWebhookInfo");

console.log(JSON.stringify(info, null, 2));
