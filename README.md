# VC Discord Bot

A Discord.js v14 bot for managing voice channels with slash commands.

## Commands

- `/movevc member channel` — move a member who is already in voice to a selected voice channel.
- `/removevc member` — disconnect a member from voice.
- `/seevc channel` — list the members currently in the selected voice channel.

Commands require the user to have the Discord **Move Members** permission. The bot also needs **Move Members**, **View Channels**, and access to the voice channels it manages.

## Setup

1. Create a Discord application and bot in the Discord Developer Portal.
2. Invite it to your server with the `bot` and `applications.commands` scopes, and grant **Move Members** and **View Channels** permissions.
3. Copy `.env.example` to `.env` and fill in your bot token, application/client ID, and server ID.
4. Install packages with `npm install`.
5. Start the bot with `npm start`.

Set `GUILD_ID` for quick registration in one server while testing. Remove or leave it blank to register commands globally (global command updates can take longer to appear).

Never commit your real `.env` or bot token to GitHub.
