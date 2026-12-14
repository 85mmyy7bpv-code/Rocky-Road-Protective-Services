# Rocky Road AI

A lightweight Discord server organization assistant for the **Rocky Road Protective Services (RRPS)** in-game roleplay community.

## Commands

- `/prompt request:` Ask the AI to propose up to 3 categories with up to 6 text channels each. The requester reviews the plan and must approve it before creation.
- `/serverinfo` Show the server's member count, text-channel count, and category count.
- `/channels` List existing categories and their text channels.
- `/help` Show commands and safety limits.

## Safety limits

This version only creates new categories and text channels after approval. It does not delete or rename existing channels, change roles or permissions, or moderate members. Only a member with **Manage Server** or **Administrator** can request and approve a layout. The bot also needs **Manage Channels** to apply it.

## Requirements

- Node.js 20 or newer
- A Discord application and bot from the Discord Developer Portal
- An OpenAI API key

## Setup

1. Copy `.env.example` to `.env`.
2. Set `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, and `OPENAI_API_KEY` in `.env`.
3. Optionally set `DISCORD_GUILD_ID` to your test server ID for instant command updates.
4. Invite the bot with the `bot` and `applications.commands` scopes. Grant View Channels, Send Messages, Embed Links, and Manage Channels.
5. Run `npm install`.
6. Run `npm run deploy-commands` to register slash commands.
7. Run `npm start` to start the bot.

For a hosted deployment, configure the same variables in the host's private environment-variable settings. Do not upload your real `.env`, bot token, or AI key to GitHub. If a credential is exposed, rotate it immediately.

## Project files

- `src/index.js` — bot runtime and command handling
- `src/deploy-commands.js` — slash-command registration
- `.env.example` — configuration template


## Prompt firewall

Rocky Road AI includes lightweight anti-abuse protections:
- A 10-second cooldown between `/prompt` requests per user and server.
- A maximum of 4 prompt requests per user in a rolling 10-minute window.
- At most 2 pending proposals per user in a server.
- Prompt length validation and category-name cleanup.
- Existing permission checks and explicit approval before channel creation remain in place.

These are application-level safeguards, not a network firewall or a replacement for Discord's own security settings.
