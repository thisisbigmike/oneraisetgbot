import { config } from "./config.js";
import { loadKnowledge } from "./knowledge.js";
import {
  commandName,
  conversationKey,
  getMessageText,
  shouldHandleMessage,
  stripBotAddressing,
  userDisplayName
} from "./message.js";
import { buildSystemPrompt, buildUserPrompt } from "./prompt.js";
import { splitTelegramText } from "./telegram.js";
import { formatWelcomeMessage, welcomeTargets } from "./welcome.js";

const HELP_TEXT = [
  "I can help answer support questions from the group's knowledge base.",
  "",
  "Commands:",
  "/ask <question> - ask a support question",
  "/sources - show loaded knowledge files",
  "/reset - clear your saved context",
  "/human <issue> - ask for human support"
].join("\n");

export class SupportBot {
  constructor({ telegram, ai, store, limiter }) {
    this.telegram = telegram;
    this.ai = ai;
    this.store = store;
    this.limiter = limiter;
    this.botUsername = "";
  }

  async start() {
    await this.loadIdentity();
    await this.telegram.deleteWebhook();
    console.log(`Logged in as @${this.botUsername}`);
    await this.poll();
  }

  async loadIdentity() {
    const me = await this.telegram.getMe();
    this.botUsername = me.username;
  }

  async poll() {
    let offset = 0;
    for (;;) {
      try {
        const updates = await this.telegram.getUpdates(offset, 30);
        for (const update of updates) {
          offset = update.update_id + 1;
          await this.handleUpdate(update).catch((error) => {
            console.error("Update handling failed:", error);
          });
        }
      } catch (error) {
        console.error("Polling failed:", error);
        await sleep(2500);
      }
    }
  }

  async handleUpdate(update) {
    const message = update.message;

    if (await this.handleNewMembers(message)) return;

    if (
      !shouldHandleMessage({
        message,
        botUsername: this.botUsername,
        respondToAll: config.respondToAll
      })
    ) {
      return;
    }

    const text = getMessageText(message);
    const command = commandName(text);
    const key = conversationKey(message);

    if (["start", "help"].includes(command)) {
      await this.reply(message, HELP_TEXT);
      return;
    }

    if (command === "reset") {
      this.store.reset(key);
      await this.reply(message, "Your saved context has been cleared.");
      return;
    }

    if (command === "sources") {
      const knowledge = loadKnowledge({
        dir: config.knowledgeDir,
        maxChars: config.maxKnowledgeChars
      });
      const sources = knowledge.files.length > 0 ? knowledge.files.join("\n") : "No files loaded.";
      await this.reply(message, `Loaded knowledge files:\n${sources}`);
      return;
    }

    if (command === "human") {
      await this.handleHumanEscalation(message, text);
      return;
    }

    const question = stripBotAddressing(text, this.botUsername);
    if (!question || question.startsWith("/ask") || question.startsWith(`@${this.botUsername}`)) {
      await this.reply(message, "Send `/ask` followed by your question.");
      return;
    }

    const rate = this.limiter.check(`${message.chat.id}:${message.from?.id ?? "unknown"}`);
    if (!rate.allowed) {
      await this.reply(message, "You're sending questions too quickly. Please wait a minute.");
      return;
    }

    await this.answerQuestion(message, key, question);
  }

  async handleNewMembers(message) {
    if (!config.welcomeEnabled) return false;

    const members = welcomeTargets(message);
    if (members.length === 0) return false;

    const text = formatWelcomeMessage({
      template: config.welcomeMessage,
      members,
      groupName: config.groupName,
      botName: config.botName
    });

    await this.reply(message, text);
    return true;
  }

  async answerQuestion(message, key, question) {
    const chatId = message.chat.id;
    const threadId = message.message_thread_id;
    const typing = startTyping(this.telegram, chatId, threadId);

    try {
      const knowledge = loadKnowledge({
        dir: config.knowledgeDir,
        maxChars: config.maxKnowledgeChars
      });

      const history = this.store.get(key);
      const answer = await this.ai.respond({
        systemPrompt: buildSystemPrompt({
          botName: config.botName,
          groupName: config.groupName,
          knowledge: knowledge.text
        }),
        userPrompt: buildUserPrompt({
          userName: userDisplayName(message.from),
          question,
          history
        })
      });

      this.store.append(key, "user", question);
      this.store.append(key, "assistant", answer);
      await this.reply(message, answer);
    } catch (error) {
      console.error("Answer generation failed:", error);
      await this.reply(
        message,
        "I couldn't generate a support answer right now. Please try again or ask a human admin."
      );
    } finally {
      typing.stop();
    }
  }

  async handleHumanEscalation(message, text) {
    const issue = text.replace(/^\/human(?:@[a-zA-Z0-9_]+)?\s*/i, "").trim();
    const displayName = userDisplayName(message.from);
    const username = message.from?.username ? `@${message.from.username}` : "no username";

    if (config.supportEscalationChatId) {
      const note = [
        "Human support requested.",
        `From: ${displayName} (${username})`,
        `User id: ${message.from?.id ?? "unknown"}`,
        `Chat id: ${message.chat.id}`,
        issue ? `Issue: ${issue}` : "Issue: not provided"
      ].join("\n");
      await this.telegram.sendMessage(config.supportEscalationChatId, note);
    }

    await this.reply(
      message,
      config.supportEscalationChatId
        ? "I sent this to the support team. An admin will follow up when available."
        : "Please tag an admin for human support. Include the issue and any public error message, but do not share private keys, seed phrases, passwords, or one-time codes."
    );
  }

  async reply(message, text) {
    const extra = {
      reply_to_message_id: message.message_id,
      allow_sending_without_reply: true
    };
    if (message.message_thread_id) extra.message_thread_id = message.message_thread_id;

    for (const chunk of splitTelegramText(text)) {
      await this.telegram.sendMessage(message.chat.id, chunk, extra);
    }
  }
}

function startTyping(telegram, chatId, threadId) {
  let active = true;
  const extra = threadId ? { message_thread_id: threadId } : {};

  const send = () => {
    if (!active) return;
    telegram.sendChatAction(chatId, "typing", extra).catch(() => {});
  };

  send();
  const timer = setInterval(send, 4500);
  return {
    stop() {
      active = false;
      clearInterval(timer);
    }
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
