export function getMessageText(message) {
  return (message.text ?? message.caption ?? "").trim();
}

export function userDisplayName(user = {}) {
  return [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "User";
}

export function conversationKey(message) {
  const chatId = message.chat?.id ?? "unknown-chat";
  const threadId = message.message_thread_id ?? 0;
  const userId = message.from?.id ?? "unknown-user";
  return `${chatId}:${threadId}:${userId}`;
}

export function commandName(text) {
  const match = text.match(/^\/([a-zA-Z0-9_]+)(?:@[a-zA-Z0-9_]+)?(?:\s|$)/);
  return match?.[1]?.toLowerCase() ?? "";
}

export function stripBotAddressing(text, botUsername) {
  const escaped = escapeRegExp(botUsername);
  return text
    .replace(new RegExp(`^/ask(?:@${escaped})?\\s*`, "i"), "")
    .replace(new RegExp(`@${escaped}`, "gi"), "")
    .trim();
}

export function shouldHandleMessage({ message, botUsername, respondToAll }) {
  if (!message || message.from?.is_bot) return false;

  const text = getMessageText(message);
  if (!text) return false;

  const chatType = message.chat?.type;
  if (chatType === "private") return true;

  const command = commandName(text);
  if (["ask", "help", "start", "reset", "sources", "human"].includes(command)) return true;

  const mentioned = botUsername && text.toLowerCase().includes(`@${botUsername.toLowerCase()}`);
  const replyToBot = message.reply_to_message?.from?.username === botUsername;

  return Boolean(respondToAll || mentioned || replyToBot);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
