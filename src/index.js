require("dotenv").config();

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  Events,
  GatewayIntentBits,
  PermissionFlagsBits,
  SlashCommandBuilder,
} = require("discord.js");
const OpenAI = require("openai");
const crypto = require("node:crypto");

const required = ["DISCORD_TOKEN", "OPENAI_API_KEY"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const ai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const pendingPlans = new Map();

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
];

function canManageServer(memberPermissions) {
  return memberPermissions?.has(PermissionFlagsBits.ManageGuild) ||
    memberPermissions?.has(PermissionFlagsBits.Administrator);
}

function cleanChannelName(value) {
  return String(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9-\s]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 90);
}

function validatePlan(raw) {
  if (!raw || !Array.isArray(raw.categories)) {
    throw new Error("The AI returned an invalid plan.");
  }

  const categories = raw.categories.slice(0, 3).map(category => {
    const name = String(category.name || "").trim().slice(0, 90);
    const channels = Array.isArray(category.channels)
      ? category.channels.slice(0, 6).map(cleanChannelName).filter(Boolean)
      : [];

    if (!name || channels.length === 0) return null;
    return { name, channels };
  }).filter(Boolean);

  if (categories.length === 0) {
    throw new Error("I couldn't create a safe channel plan from that request. Try being more specific.");
  }

  return {
    summary: String(raw.summary || "Proposed server organization").slice(0, 700),
    categories,
  };
}

async function createPlan(requestText, guildName) {
  const response = await ai.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: [
          "You are Rocky Road AI, a Discord server organization assistant for an in-game roleplay community called Rocky Road Protective Services (RRPS).",
          "Only plan Discord text-channel and category creation. Do not propose real-world security operations.",
          "Never propose deleting channels, changing permissions, banning members, kicking members, mass messaging, or changing roles.",
          "Keep names professional and suitable for an in-game roleplay community.",
          "Return JSON only with this shape: { summary: string, categories: [{ name: string, channels: string[] }] }.",
          "Limit the plan to at most 3 categories and 6 text channels per category.",
          "Use short channel names without # symbols."
        ].join(" ")
      },
      {
        role: "user",
        content: `Server: ${guildName}\nRequested change: ${requestText}`
      }
    ],
    temperature: 0.3,
  });

  const text = response.choices?.[0]?.message?.content;
  if (!text) throw new Error("The AI did not return a plan.");
  return validatePlan(JSON.parse(text));
}

function planEmbed(plan) {
  const embed = new EmbedBuilder()
    .setColor(0x19b9d5)
    .setTitle("Rocky Road AI — Proposed Changes")
    .setDescription(plan.summary)
    .setFooter({ text: "Nothing has changed yet. Review the plan before approving." });

  for (const category of plan.categories) {
    embed.addFields({
      name: `📁 ${category.name}`,
      value: category.channels.map(name => `# ${name}`).join("\n"),
      inline: false,
    });
  }
  return embed;
}

client.once(Events.ClientReady, readyClient => {
  console.log(`Rocky Road AI is online as ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === "help") {
      const embed = new EmbedBuilder()
        .setColor(0x19b9d5)
        .setTitle("Rocky Road AI")
        .setDescription("Your Discord organization assistant for the RRPS roleplay server.")
        .addFields(
          { name: "/prompt", value: "Describe a server layout or channel setup you'd like planned." },
          { name: "Approval required", value: "The bot previews changes. A server manager must approve before channels are created." },
          { name: "Current limits", value: "This version creates categories and text channels only. It never deletes channels or changes permissions." }
        );
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (interaction.commandName === "prompt") {
      if (!interaction.guild) {
        return interaction.reply({ content: "Use this command inside your RRPS Discord server.", ephemeral: true });
      }
      if (!canManageServer(interaction.memberPermissions)) {
        return interaction.reply({ content: "You need the Manage Server permission to use /prompt.", ephemeral: true });
      }

      await interaction.deferReply({ ephemeral: true });
      try {
        const requestText = interaction.options.getString("request", true);
        const plan = await createPlan(requestText, interaction.guild.name);
        const planId = crypto.randomUUID();

        pendingPlans.set(planId, {
          userId: interaction.user.id,
          guildId: interaction.guild.id,
          plan,
          createdAt: Date.now(),
        });

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`rrps_approve:${planId}`)
            .setLabel("Approve & Create")
            .setStyle(ButtonStyle.Success),
          new ButtonBuilder()
            .setCustomId(`rrps_cancel:${planId}`)
            .setLabel("Cancel")
            .setStyle(ButtonStyle.Secondary)
        );

        await interaction.editReply({
          content: "Review the proposed layout. Only approve if these are the changes you want.",
          embeds: [planEmbed(plan)],
          components: [row],
        });

        setTimeout(() => pendingPlans.delete(planId), 10 * 60 * 1000).unref?.();
      } catch (error) {
        console.error("Prompt error:", error);
        await interaction.editReply({
          content: "I couldn't prepare that plan. Check that the AI connection is configured, then try a clearer request.",
        });
      }
    }
    return;
  }

  if (interaction.isButton()) {
    const [action, planId] = interaction.customId.split(":");
    if (!["rrps_approve", "rrps_cancel"].includes(action)) return;

    const saved = pendingPlans.get(planId);
    if (!saved) {
      return interaction.reply({ content: "This proposal expired. Run /prompt again.", ephemeral: true });
    }
    if (saved.userId !== interaction.user.id || saved.guildId !== interaction.guildId) {
      return interaction.reply({ content: "Only the person who created this proposal can approve or cancel it.", ephemeral: true });
    }
    if (!canManageServer(interaction.memberPermissions)) {
      return interaction.reply({ content: "You need Manage Server permission to approve changes.", ephemeral: true });
    }

    pendingPlans.delete(planId);

    if (action === "rrps_cancel") {
      return interaction.update({ content: "Proposal cancelled. No server changes were made.", embeds: [], components: [] });
    }

    await interaction.update({ content: "Approved. Creating the proposed categories and text channels…", embeds: [], components: [] });

    try {
      const results = [];
      for (const categoryPlan of saved.plan.categories) {
        const category = await interaction.guild.channels.create({
          name: categoryPlan.name,
          type: ChannelType.GuildCategory,
          reason: `Approved Rocky Road AI proposal by ${interaction.user.tag}`,
        });

        for (const channelName of categoryPlan.channels) {
          await interaction.guild.channels.create({
            name: channelName,
            type: ChannelType.GuildText,
            parent: category.id,
            reason: `Approved Rocky Road AI proposal by ${interaction.user.tag}`,
          });
        }
        results.push(categoryPlan.name);
      }

      await interaction.followUp({
        content: `✅ Created ${results.length} category group(s): ${results.join(", ")}. No existing channels were deleted or modified.`,
        ephemeral: true,
      });
    } catch (error) {
      console.error("Channel creation error:", error);
      await interaction.followUp({
        content: "Some changes may have been applied before Discord returned an error. Check the channel list before trying again.",
        ephemeral: true,
      });
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
