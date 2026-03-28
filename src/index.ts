import { Client, Events, GatewayIntentBits } from "discord.js";
import { config } from "./config.js";
import { handleCommand } from "./commands.js";

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) {
    return;
  }

  try {
    await handleCommand(interaction);
  } catch (error) {
    console.error("Command error:", error);

    const message = "Something went wrong while processing that command.";

    if (interaction.deferred) {
      await interaction.editReply(message).catch(() => null);
      return;
    }

    if (interaction.replied) {
      await interaction.followUp({ content: message, ephemeral: true }).catch(() => null);
      return;
    }

    await interaction.reply({ content: message, ephemeral: true }).catch(() => null);
  }
});

client.login(config.discordToken).catch((error) => {
  console.error("Bot login failed:", error);
  process.exit(1);
});