import { config, validateConfig } from "./config.js";
import { createSupportBot } from "./create-bot.js";

validateConfig();

console.log(`Using ${config.aiProvider} provider`);

const bot = createSupportBot();

bot.start().catch((error) => {
  console.error(error);
  process.exit(1);
});
