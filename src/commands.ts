import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder
} from "discord.js";
import {
  getUserPreferences,
  resetUserPreferences,
  saveUserPreferences
} from "./storage/preferences.js";
import { getTopGames, recommendGames, searchGames } from "./services/rawg.js";
import { RawgGame } from "./types.js";

export const commands = [
  new SlashCommandBuilder()
    .setName("recommend")
    .setDescription("Recommend games based on players, genre, tag, platform, and your saved preferences.")
    .addIntegerOption((option) =>
      option
        .setName("players")
        .setDescription("How many people are playing?")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(16)
    )
    .addStringOption((option) =>
      option
        .setName("genre")
        .setDescription("Pick a genre")
        .setRequired(false)
        .addChoices(
          { name: "Action", value: "action" },
          { name: "Adventure", value: "adventure" },
          { name: "Arcade", value: "arcade" },
          { name: "Casual", value: "casual" },
          { name: "Fighting", value: "fighting" },
          { name: "Horror", value: "horror" },
          { name: "Platformer", value: "platformer" },
          { name: "Puzzle", value: "puzzle" },
          { name: "Racing", value: "racing" },
          { name: "RPG", value: "rpg" },
          { name: "Shooter", value: "shooter" },
          { name: "Simulation", value: "simulation" },
          { name: "Sports", value: "sports" },
          { name: "Strategy", value: "strategy" }
        )
    )
    .addStringOption((option) =>
  option
    .setName("tag")
    .setDescription("Pick or type a tag (e.g. horror, fps, multiplayer)")
    .setRequired(false)
)
    .addStringOption((option) =>
      option
        .setName("platform")
        .setDescription("Preferred platform")
        .setRequired(false)
        .addChoices(
          { name: "PC", value: "pc" },
          { name: "PlayStation", value: "playstation" },
          { name: "Xbox", value: "xbox" },
          { name: "Nintendo", value: "nintendo" },
          { name: "iOS", value: "ios" },
          { name: "Android", value: "android" }
        )
    )
    .addStringOption((option) =>
      option
        .setName("search")
        .setDescription("Optional keyword, like zombie, racing, football, anime")
        .setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("reroll")
    .setDescription("Get another set of recommendations with the same filters.")
    .addIntegerOption((option) =>
      option
        .setName("players")
        .setDescription("How many people are playing?")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(16)
    )
    .addStringOption((option) =>
      option
        .setName("genre")
        .setDescription("Pick a genre")
        .setRequired(false)
        .addChoices(
          { name: "Action", value: "action" },
          { name: "Adventure", value: "adventure" },
          { name: "Arcade", value: "arcade" },
          { name: "Casual", value: "casual" },
          { name: "Fighting", value: "fighting" },
          { name: "Horror", value: "horror" },
          { name: "Platformer", value: "platformer" },
          { name: "Puzzle", value: "puzzle" },
          { name: "Racing", value: "racing" },
          { name: "RPG", value: "rpg" },
          { name: "Shooter", value: "shooter" },
          { name: "Simulation", value: "simulation" },
          { name: "Sports", value: "sports" },
          { name: "Strategy", value: "strategy" }
        )
    )
    .addStringOption((option) =>
      option
        .setName("tag")
        .setDescription("Pick a tag or theme")
        .setRequired(false)
        .addChoices(
          { name: "Horror", value: "horror" },
          { name: "Multiplayer", value: "multiplayer" },
          { name: "Co-op", value: "co-op" },
          { name: "Online Co-op", value: "online-co-op" },
          { name: "Local Co-op", value: "local-co-op" },
          { name: "Split Screen", value: "split-screen" },
          { name: "Singleplayer", value: "singleplayer" },
          { name: "Open World", value: "open-world" },
          { name: "Anime", value: "anime" },
          { name: "Zombies", value: "zombies" },
          { name: "Funny", value: "funny" },
          { name: "Story Rich", value: "story-rich" },
          { name: "Atmospheric", value: "atmospheric" }
        )
    )
    .addStringOption((option) =>
      option
        .setName("platform")
        .setDescription("Preferred platform")
        .setRequired(false)
        .addChoices(
          { name: "PC", value: "pc" },
          { name: "PlayStation", value: "playstation" },
          { name: "Xbox", value: "xbox" },
          { name: "Nintendo", value: "nintendo" },
          { name: "iOS", value: "ios" },
          { name: "Android", value: "android" }
        )
    )
    .addStringOption((option) =>
      option
        .setName("search")
        .setDescription("Optional keyword")
        .setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("games")
    .setDescription("Search for real games from the API.")
    .addStringOption((option) =>
      option
        .setName("query")
        .setDescription("Game name or keyword")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("topgames")
    .setDescription("Show top-rated games from the API."),

  new SlashCommandBuilder()
    .setName("setpreferences")
    .setDescription("Save favorite genres, excluded genres, and platforms.")
    .addStringOption((option) =>
      option
        .setName("favorite_genres")
        .setDescription("Comma-separated. Example: shooter, sports, action")
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName("excluded_genres")
        .setDescription("Comma-separated. Example: horror, puzzle")
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName("platforms")
        .setDescription("Comma-separated. Example: pc, playstation")
        .setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("profile")
    .setDescription("Show your saved PlayPicker preferences."),

  new SlashCommandBuilder()
    .setName("resetpreferences")
    .setDescription("Reset your saved preferences."),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show all PlayPicker commands.")
].map((command) => command.toJSON());

function splitCsv(input: string | null): string[] {
  if (!input) {
    return [];
  }

  return input
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

function prettifySlug(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getCleanDisplayTags(game: RawgGame, requestedTag?: string, players?: number): string[] {
  const rawTags = game.tags ?? [];
  const seen = new Set<string>();
  const result: string[] = [];

  const slugs = rawTags.map((tag) => tag.slug.toLowerCase());

  const priority: string[] = [];

  if (requestedTag) {
    priority.push(requestedTag);
  }

  if ((players ?? 1) > 1) {
    priority.push("co-op", "online-co-op", "local-co-op", "multiplayer", "split-screen");
  }

  for (const slug of priority) {
    if (slugs.includes(slug) && !seen.has(slug)) {
      seen.add(slug);
      result.push(prettifySlug(slug));
    }
  }

  for (const tag of rawTags) {
    const slug = tag.slug.toLowerCase();
    const isAsciiSlug = /^[a-z0-9-]+$/.test(slug);
    const isSingleplayerForGroup = (players ?? 1) > 1 && slug === "singleplayer";

    if (!isAsciiSlug) {
      continue;
    }

    if (isSingleplayerForGroup) {
      continue;
    }

    if (seen.has(slug)) {
      continue;
    }

    seen.add(slug);
    result.push(prettifySlug(slug));

    if (result.length >= 4) {
      break;
    }
  }

  return result.slice(0, 4);
}

function createGameEmbed(
  title: string,
  description: string,
  games: RawgGame[],
  requestedTag?: string,
  players?: number
): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setTitle(title)
    .setDescription(description)
    .setColor(0x5865f2)
    .setFooter({ text: "Powered by RAWG" });

  games.slice(0, 5).forEach((game, index) => {
    const genres =
      (game.genres ?? []).map((g) => g.name).slice(0, 3).join(", ") || "Unknown";

    const displayTags = getCleanDisplayTags(game, requestedTag, players);
    const tags = displayTags.length > 0 ? displayTags.join(", ") : "Unknown";

    const platforms =
      (game.platforms ?? [])
        .map((p) => p.platform.name)
        .slice(0, 3)
        .join(", ") || "Unknown";

    const released = game.released ?? "Unknown";
    const rating = typeof game.rating === "number" ? game.rating.toFixed(1) : "N/A";
    const metacritic =
      typeof game.metacritic === "number" ? String(game.metacritic) : "N/A";

    embed.addFields({
      name: `${index + 1}. ${game.name}`,
      value: [
        `**Genres:** ${genres}`,
        `**Tags:** ${tags}`,
        `**Platforms:** ${platforms}`,
        `**Released:** ${released}`,
        `**Rating:** ${rating} | **Metacritic:** ${metacritic}`,
        `[View Game](https://rawg.io/games/${game.slug})`
      ].join("\n"),
      inline: false
    });
  });

  if (games[0]?.background_image) {
    embed.setThumbnail(games[0].background_image);
  }

  return embed;
}

export async function handleCommand(
  interaction: ChatInputCommandInteraction
): Promise<void> {
  const preferences = getUserPreferences(interaction.user.id);

  if (interaction.commandName === "recommend" || interaction.commandName === "reroll") {
    const players = interaction.options.getInteger("players", true);
    const genre = interaction.options.getString("genre") ?? undefined;
    const tag = interaction.options.getString("tag") ?? undefined;
    const platform = interaction.options.getString("platform") ?? undefined;
    const search = interaction.options.getString("search") ?? undefined;

    await interaction.deferReply();

    const games = await recommendGames(
      { players, genre, tag, platform, search, pageSize: 25 },
      preferences.favoriteGenres,
      preferences.excludedGenres,
      preferences.platforms
    );

    if (games.length === 0) {
      const embed = new EmbedBuilder()
        .setTitle("No Matches Found")
        .setDescription("Try changing the genre, tag, platform, player count, or keyword.")
        .setColor(0xed4245);

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    const filterParts = [
      `**Players:** ${players}`,
      genre ? `**Genre:** ${genre}` : null,
      tag ? `**Tag:** ${tag}` : null,
      platform ? `**Platform:** ${platform}` : null,
      search ? `**Search:** ${search}` : null
    ].filter(Boolean);

    const embed = createGameEmbed(
      interaction.commandName === "recommend" ? "Game Recommendations" : "New Recommendations",
      filterParts.join(" | "),
      games,
      tag,
      players
    );

    await interaction.editReply({ embeds: [embed] });
    return;
  }

  if (interaction.commandName === "games") {
    const query = interaction.options.getString("query", true);

    await interaction.deferReply();

    const games = await searchGames(query, 5);

    if (games.length === 0) {
      const embed = new EmbedBuilder()
        .setTitle("No Results")
        .setDescription(`No games found for **${query}**.`)
        .setColor(0xed4245);

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    const embed = createGameEmbed(
      "Game Search Results",
      `Results for **${query}**.`,
      games
    );

    await interaction.editReply({ embeds: [embed] });
    return;
  }

  if (interaction.commandName === "topgames") {
    await interaction.deferReply();

    const games = await getTopGames(5);

    const embed = createGameEmbed(
      "Top Games",
      "Here are some top-rated games from the API.",
      games
    );

    await interaction.editReply({ embeds: [embed] });
    return;
  }

  if (interaction.commandName === "setpreferences") {
    const favoriteGenres = splitCsv(interaction.options.getString("favorite_genres"));
    const excludedGenres = splitCsv(interaction.options.getString("excluded_genres"));
    const platforms = splitCsv(interaction.options.getString("platforms"));

    const updated = {
      userId: interaction.user.id,
      favoriteGenres: favoriteGenres.length > 0 ? favoriteGenres : preferences.favoriteGenres,
      excludedGenres: excludedGenres.length > 0 ? excludedGenres : preferences.excludedGenres,
      platforms: platforms.length > 0 ? platforms : preferences.platforms
    };

    saveUserPreferences(updated);

    const embed = new EmbedBuilder()
      .setTitle("Preferences Saved")
      .setColor(0x57f287)
      .addFields(
        {
          name: "Favorite Genres",
          value: updated.favoriteGenres.join(", ") || "None",
          inline: false
        },
        {
          name: "Excluded Genres",
          value: updated.excludedGenres.join(", ") || "None",
          inline: false
        },
        {
          name: "Platforms",
          value: updated.platforms.join(", ") || "None",
          inline: false
        }
      );

    await interaction.reply({ embeds: [embed] });
    return;
  }

  if (interaction.commandName === "profile") {
    const embed = new EmbedBuilder()
      .setTitle(`${interaction.user.username}'s PlayPicker Profile`)
      .setColor(0x5865f2)
      .addFields(
        {
          name: "Favorite Genres",
          value: preferences.favoriteGenres.join(", ") || "None",
          inline: false
        },
        {
          name: "Excluded Genres",
          value: preferences.excludedGenres.join(", ") || "None",
          inline: false
        },
        {
          name: "Platforms",
          value: preferences.platforms.join(", ") || "None",
          inline: false
        }
      );

    await interaction.reply({ embeds: [embed] });
    return;
  }

  if (interaction.commandName === "resetpreferences") {
    const updated = resetUserPreferences(interaction.user.id);

    const embed = new EmbedBuilder()
      .setTitle("Preferences Reset")
      .setColor(0xed4245)
      .addFields(
        {
          name: "Favorite Genres",
          value: updated.favoriteGenres.join(", ") || "None",
          inline: false
        },
        {
          name: "Excluded Genres",
          value: updated.excludedGenres.join(", ") || "None",
          inline: false
        },
        {
          name: "Platforms",
          value: updated.platforms.join(", ") || "None",
          inline: false
        }
      );

    await interaction.reply({ embeds: [embed] });
    return;
  }

  if (interaction.commandName === "help") {
    const embed = new EmbedBuilder()
      .setTitle("PlayPicker Commands")
      .setColor(0x5865f2)
      .addFields(
        {
          name: "/recommend",
          value: "Recommend games based on players, genre, tag, platform, and saved preferences.",
          inline: false
        },
        {
          name: "/reroll",
          value: "Get another set of recommendations with the same filters.",
          inline: false
        },
        {
          name: "/games",
          value: "Search for games by name or keyword.",
          inline: false
        },
        {
          name: "/topgames",
          value: "Show top-rated games from the API.",
          inline: false
        },
        {
          name: "/setpreferences",
          value: "Save your favorite genres, excluded genres, and platforms.",
          inline: false
        },
        {
          name: "/profile",
          value: "Show your saved preferences.",
          inline: false
        },
        {
          name: "/resetpreferences",
          value: "Reset your saved preferences.",
          inline: false
        }
      );

    await interaction.reply({ embeds: [embed] });
  }
}