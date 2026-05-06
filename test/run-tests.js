import assert from "node:assert/strict";
import { getMissingConfig } from "../src/config.js";
import { extractGeminiText } from "../src/gemini.js";
import { commandName, shouldHandleMessage, stripBotAddressing } from "../src/message.js";
import { extractResponseText } from "../src/openai.js";
import { MemoryConversationStore } from "../src/store.js";
import { formatWelcomeMessage, welcomeTargets } from "../src/welcome.js";

const tests = [];

function test(name, fn) {
  tests.push({ name, fn });
}

test("commandName parses bot-qualified commands", () => {
  assert.equal(commandName("/ask@my_support_bot hello"), "ask");
  assert.equal(commandName("/sources"), "sources");
  assert.equal(commandName("hello"), "");
});

test("shouldHandleMessage responds to private messages", () => {
  assert.equal(
    shouldHandleMessage({
      botUsername: "my_support_bot",
      respondToAll: false,
      message: {
        text: "hello",
        chat: { type: "private" },
        from: { is_bot: false }
      }
    }),
    true
  );
});

test("shouldHandleMessage ignores ordinary group chatter by default", () => {
  assert.equal(
    shouldHandleMessage({
      botUsername: "my_support_bot",
      respondToAll: false,
      message: {
        text: "hello",
        chat: { type: "supergroup" },
        from: { is_bot: false }
      }
    }),
    false
  );
});

test("shouldHandleMessage responds to group mentions and commands", () => {
  assert.equal(
    shouldHandleMessage({
      botUsername: "my_support_bot",
      respondToAll: false,
      message: {
        text: "@my_support_bot how do I start?",
        chat: { type: "supergroup" },
        from: { is_bot: false }
      }
    }),
    true
  );

  assert.equal(
    shouldHandleMessage({
      botUsername: "my_support_bot",
      respondToAll: false,
      message: {
        text: "/ask how do I start?",
        chat: { type: "supergroup" },
        from: { is_bot: false }
      }
    }),
    true
  );
});

test("stripBotAddressing removes /ask and mentions", () => {
  assert.equal(stripBotAddressing("/ask how do I start?", "my_support_bot"), "how do I start?");
  assert.equal(
    stripBotAddressing("/ask@my_support_bot how do I start?", "my_support_bot"),
    "how do I start?"
  );
  assert.equal(stripBotAddressing("@my_support_bot how do I start?", "my_support_bot"), "how do I start?");
});

test("extractResponseText reads output_text", () => {
  assert.equal(extractResponseText({ output_text: "hello" }), "hello");
});

test("extractResponseText reads response output parts", () => {
  assert.equal(
    extractResponseText({
      output: [
        {
          content: [
            { type: "output_text", text: "hello" },
            { type: "output_text", text: "world" }
          ]
        }
      ]
    }),
    "hello\nworld"
  );
});

test("extractGeminiText reads candidate text parts", () => {
  assert.equal(
    extractGeminiText({
      candidates: [
        {
          content: {
            parts: [{ text: "hello" }, { text: "world" }]
          }
        }
      ]
    }),
    "hello\nworld"
  );
});

test("welcomeTargets ignores bot accounts", () => {
  assert.deepEqual(
    welcomeTargets({
      new_chat_members: [
        { first_name: "Ada", is_bot: false },
        { first_name: "Helper", is_bot: true }
      ]
    }),
    [{ first_name: "Ada", is_bot: false }]
  );
});

test("formatWelcomeMessage fills placeholders", () => {
  assert.equal(
    formatWelcomeMessage({
      template: "Welcome {name} to {group}. Ask {bot} for help.",
      members: [{ first_name: "Ada", last_name: "Lovelace" }],
      groupName: "One Raise Support",
      botName: "Support Bot"
    }),
    "Welcome Ada Lovelace to One Raise Support. Ask Support Bot for help."
  );
});

test("MemoryConversationStore stores and resets context", () => {
  const store = new MemoryConversationStore({ maxHistoryMessages: 2 });
  store.append("chat:user", "user", "one");
  store.append("chat:user", "assistant", "two");
  store.append("chat:user", "user", "three");
  assert.deepEqual(
    store.get("chat:user").map((entry) => entry.content),
    ["two", "three"]
  );
  store.reset("chat:user");
  assert.deepEqual(store.get("chat:user"), []);
});

test("getMissingConfig reports missing provider keys", () => {
  assert.equal(Array.isArray(getMissingConfig()), true);
});

let failed = 0;
for (const { name, fn } of tests) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`not ok - ${name}`);
    console.error(error);
  }
}

if (failed > 0) process.exit(1);
console.log(`${tests.length} tests passed`);
