import { userDisplayName } from "./message.js";

export function welcomeTargets(message) {
  return (message?.new_chat_members ?? []).filter((member) => !member.is_bot);
}

export function formatWelcomeMessage({ template, members, groupName, botName }) {
  const names = members.map(userDisplayName).join(", ");
  return template
    .replaceAll("{name}", names || "there")
    .replaceAll("{group}", groupName)
    .replaceAll("{bot}", botName);
}
