# Rocky Road AI

A Discord server organization assistant for the **Rocky Road Protective Services (RRPS)** in-game roleplay community.

## Current features

- `/prompt` — describe a server layout or channel setup you want.
- AI-generated proposal preview before any changes are made.
- Approve or cancel buttons; only the person who requested the proposal can use them.
- `/help` — view commands and current limits.
- Creates Discord categories and text channels only.
- Requires the user to have **Manage Server** or **Administrator** permission.

## Safety limits

This first version does not delete existing channels, change permissions, edit roles, or moderate members. It only creates new categories and text channels after explicit approval. Review every proposal before approving it.

## Requirements

- Node.js 20 or newer
- A Discord application and bot created in the Discord Developer Portal
- An OpenAI API key

## Setup

1. Download or clone this repository.
2. Copy `.env.example` to a new file named `.env`.
3. Fill in `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, and `OPENAI_API_KEY` in `.env`.
4. Invite the bot to your test server with the `bot` and `applications.commands` scopes. Grant only the permissions it needs: View Channels, Send Messages, Embed Links, and Manage Channels.
5. Install packages:

   ```bash
   npm install
   ```

6. Register slash commands:

   ```bash
   npm run deploy-commands
   ```

7. Start the bot:

   ```bash
   npm start
   ```

For quick command updates during testing, set `DISCORD_GUILD_ID` in `.env` to your test server ID. Leave it blank to register commands globally.

## Keep credentials private

Never commit your real `.env` file, Discord bot token, or AI API key. The `.gitignore` file excludes `.env` by default. If a token is ever exposed, reset it in the provider's developer settings immediately.

## Project layout

- `src/index.js` — bot runtime and interaction handling
- `src/deploy-commands.js` — slash-command registration
- `.env.example` — required configuration template
