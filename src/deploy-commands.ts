import { REST, Routes } from "discord.js";
import { config } from "./config.js";
import { commands } from "./commands.js";

async function main(): Promise<void> {
  const rest = new REST({ version: "10" }).setToken(config.discordToken);

  await rest.put(
    Routes.applicationGuildCommands(config.clientId, config.guildId),
    { body: commands }
  );

  console.log("Slash commands deployed.");
}

main().catch((error) => {
  console.error("Failed to deploy slash commands:", error);
  process.exit(1);
});