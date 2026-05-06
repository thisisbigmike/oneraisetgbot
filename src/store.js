import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export class ConversationStore {
  constructor({ dataDir, maxHistoryMessages }) {
    this.file = join(dataDir, "conversations.json");
    this.maxHistoryMessages = maxHistoryMessages;
    this.data = this.load();
  }

  load() {
    if (!existsSync(this.file)) return { conversations: {} };
    try {
      return JSON.parse(readFileSync(this.file, "utf8"));
    } catch {
      return { conversations: {} };
    }
  }

  save() {
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file, JSON.stringify(this.data, null, 2));
  }

  get(key) {
    return this.data.conversations[key] ?? [];
  }

  append(key, role, content) {
    const existing = this.get(key);
    const next = [...existing, { role, content, at: new Date().toISOString() }].slice(
      -this.maxHistoryMessages
    );
    this.data.conversations[key] = next;
    this.save();
  }

  reset(key) {
    delete this.data.conversations[key];
    this.save();
  }
}

export class MemoryConversationStore {
  constructor({ maxHistoryMessages }) {
    this.maxHistoryMessages = maxHistoryMessages;
    this.conversations = new Map();
  }

  get(key) {
    return this.conversations.get(key) ?? [];
  }

  append(key, role, content) {
    const existing = this.get(key);
    const next = [...existing, { role, content, at: new Date().toISOString() }].slice(
      -this.maxHistoryMessages
    );
    this.conversations.set(key, next);
  }

  reset(key) {
    this.conversations.delete(key);
  }
}
