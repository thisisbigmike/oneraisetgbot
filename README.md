# Telegram AI Support Bot

This is a configurable Telegram support bot for a group or private chat. It answers from the markdown files in `knowledge/`, keeps short per-user context, and can escalate users to a human with `/human`.

## What It Does

- Answers support questions with OpenAI.
- Uses local markdown and text files as the source of truth.
- Works in Telegram groups without spamming every message.
- Welcomes new group members with a configurable safety-first message.
- Supports `/ask`, `/help`, `/reset`, `/sources`, and `/human`.
- Stores lightweight conversation history in `data/conversations.json`.
- Runs with long polling, so it does not require a public webhook URL.

## Setup

1. Create a bot with Telegram's `@BotFather`.
2. Copy `.env.example` to `.env` and fill in:
   - `TELEGRAM_BOT_TOKEN`
   - `AI_PROVIDER`
   - `GEMINI_API_KEY` for Gemini, or `OPENAI_API_KEY` for OpenAI
3. Put your support docs, FAQs, links, policies, and troubleshooting notes in the markdown files under `knowledge/`.
4. Start the bot:

```bash
npm start
```

Default Gemini setup:

```bash
AI_PROVIDER=gemini
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-2.5-flash
```

Optional OpenAI setup:

```bash
AI_PROVIDER=openai
OPENAI_API_KEY=your_openai_key
OPENAI_MODEL=gpt-4.1-mini
```

## Add It To A Group

1. Add the bot to your Telegram group.
2. In BotFather, use `/setprivacy`.
3. Leave privacy enabled if you only want the bot to see commands, mentions, and replies.
4. Disable privacy if you set `RESPOND_TO_ALL=true`.

In groups, the bot responds when someone:

- Joins the group, if `WELCOME_ENABLED=true`
- Sends `/ask your question`
- Mentions the bot username
- Replies to one of the bot's messages
- Sends `/help`, `/sources`, `/reset`, or `/human`

## Welcome Messages

New-member welcomes are enabled by default. Configure them in `.env`:

```bash
WELCOME_ENABLED=true
WELCOME_MESSAGE=Welcome {name} to {group}. Read the pinned messages, use /ask for support questions, and never share seed phrases, private keys, passwords, or one-time codes.
```

Supported placeholders:

- `{name}`: joined member name, or names when multiple people join at once.
- `{group}`: value from `GROUP_NAME`.
- `{bot}`: value from `BOT_NAME`.

## Commands

- `/ask <question>`: Ask the support bot.
- `/help`: Show command help.
- `/sources`: List loaded knowledge files.
- `/reset`: Clear your saved conversation context.
- `/human <issue>`: Ask for human support. If `SUPPORT_ESCALATION_CHAT_ID` is set, the bot sends a note there.

## Customization

Edit `src/prompt.js` for tone and answer rules. Edit files under `knowledge/` to update the support content. The bot reloads knowledge on every question, so small documentation changes do not require a restart.

Recommended knowledge files:

- `knowledge/support.md`: core rules, official links, security guidance, and escalation rules.
- `knowledge/project-details.md`: project-specific details, policies, known issues, and announcements.
- `knowledge/faq.md`: common user questions.
- `knowledge/troubleshooting.md`: practical fixes and what context to collect.
- `knowledge/admin.md`: support operations, escalation format, and moderation/business routing.

## Deployment

Run this on a VPS, Railway, Fly.io, Render worker, Docker container, or any process manager that supports a long-running Node process. For a VPS, `systemd` or `pm2` is enough.

Required runtime: Node 20 or newer.

## Deploy To Vercel

Vercel must use Telegram webhooks, not the local long-polling `npm start` process.

1. Push this project to GitHub and import it in Vercel.
2. In Vercel project settings, add these Environment Variables:
   - `TELEGRAM_BOT_TOKEN`
   - `AI_PROVIDER=gemini`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL=gemini-2.5-flash`
   - `BOT_NAME`
   - `GROUP_NAME`
   - `WEBHOOK_SECRET`
3. Deploy the project.
4. Set the Telegram webhook to your Vercel URL:

```bash
npm run set-webhook -- https://your-project.vercel.app
```

After the webhook is set, do not run `npm start` for the same bot token. Local polling calls `deleteWebhook()` and will disconnect the Vercel webhook.

Useful checks:

```bash
# Shows whether Vercel has required env vars and knowledge files.
curl https://your-project.vercel.app/api/telegram

# Shows Telegram's current webhook URL and any delivery error.
npm run get-webhook
```
