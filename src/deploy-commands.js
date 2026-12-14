require("dotenv").config();

const { REST, Routes, SlashCommandBuilder } = require("discord.js");

const required = ["DISCORD_TOKEN", "DISCORD_CLIENT_ID"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const commands = [
  new SlashCommandBuilder()
    .setName("prompt")
    .setDescription("Describe a server improvement for Rocky Road AI to plan.")
    .addStringOption(option =>
      option
        .setName("request")
        .setDescription("What should the bot organize or create?")
        .setRequired(true)
        .setMaxLength(500)
    ),
  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show Rocky Road AI commands and safety information."),
].map(command => command.toJSON());

const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    const route = process.env.DISCORD_GUILD_ID
      ? Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID, process.env.DISCORD_GUILD_ID)
      : Routes.applicationCommands(process.env.DISCORD_CLIENT_ID);

    await rest.put(route, { body: commands });
    console.log("Rocky Road AI slash commands registered.");
  } catch (error) {
    console.error("Failed to register slash commands:", error);
    process.exit(1);
  }
})();
