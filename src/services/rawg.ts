import { config } from "../config.js";
import { RawgGame, RawgListResponse, RecommendOptions } from "../types.js";

const BASE_URL = "https://api.rawg.io/api";

const platformMap: Record<string, string> = {
  pc: "4",
  playstation: "18",
  xbox: "1",
  nintendo: "7",
  ios: "3",
  android: "21"
};

const importantCoopTags = [
  "co-op",
  "online-co-op",
  "local-co-op",
  "multiplayer",
  "split-screen",
  "shared-screen"
];

const tagAliasMap: Record<string, string> = {
  fps: "first-person",
  "first person": "first-person",
  coop: "co-op",
  "co op": "co-op",
  multiplayer: "multiplayer",
  horror: "horror",
  zombies: "zombies",
  anime: "anime",
  funny: "funny",
  atmospheric: "atmospheric",
  "story rich": "story-rich",
  storyrich: "story-rich",
  "open world": "open-world",
  openworld: "open-world",
  splitscreen: "split-screen",
  "split screen": "split-screen",
  singleplayer: "singleplayer"
};

const genreAliasMap: Record<string, string> = {
  fps: "shooter",
  shooter: "shooter",
  racing: "racing",
  sports: "sports",
  horror: "horror",
  fighting: "fighting",
  puzzle: "puzzle",
  strategy: "strategy",
  rpg: "rpg"
};

function buildUrl(
  pathname: string,
  params: Record<string, string | number | undefined>
): string {
  const url = new URL(`${BASE_URL}${pathname}`);
  url.searchParams.set("key", config.rawgApiKey);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`RAWG request failed: ${response.status} ${text}`);
  }

  return (await response.json()) as T;
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

function normalizeGameName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isLikelyRealGame(game: RawgGame): boolean {
  return Boolean(
    game.rating && game.rating > 0 &&
    game.reviews_count && game.reviews_count > 0
  );
}

function findExactGameMatch(games: RawgGame[], search?: string): RawgGame | null {
  if (!search) {
    return null;
  }

  const normalizedSearch = normalizeGameName(search);

  const exact = games.find((game) => {
    return normalizeGameName(game.name) === normalizedSearch && isLikelyRealGame(game);
  });

  if (exact) {
    return exact;
  }

  const close = games.find((game) => {
    const normalizedName = normalizeGameName(game.name);
    return (
      isLikelyRealGame(game) &&
      (normalizedName === normalizedSearch ||
        normalizedName.startsWith(normalizedSearch) ||
        normalizedSearch.startsWith(normalizedName))
    );
  });

  return close ?? null;
}

function normalizeTagInput(value?: string): string | undefined {
  if (!value) {
    return undefined;
  }

  const cleaned = value.trim().toLowerCase();
  return tagAliasMap[cleaned] ?? cleaned.replace(/\s+/g, "-");
}

function normalizeGenreInput(value?: string): string | undefined {
  if (!value) {
    return undefined;
  }

  const cleaned = value.trim().toLowerCase();
  return genreAliasMap[cleaned] ?? cleaned.replace(/\s+/g, "-");
}

function getTagSlugs(game: RawgGame): string[] {
  return (game.tags ?? []).map((t) => t.slug.toLowerCase());
}

function getGenreSlugs(game: RawgGame): string[] {
  return (game.genres ?? []).map((g) => g.slug.toLowerCase());
}

function hasAnyTag(game: RawgGame, tagsToCheck: string[]): boolean {
  const tags = getTagSlugs(game);
  return tagsToCheck.some((tag) => tags.includes(tag));
}

function gameMatchesPlayers(game: RawgGame, players: number): boolean {
  const genres = getGenreSlugs(game);
  const tags = getTagSlugs(game);
  const name = game.name.toLowerCase();

  if (players <= 1) {
    return true;
  }

  if (players === 2) {
    return (
      hasAnyTag(game, importantCoopTags) ||
      genres.includes("fighting") ||
      genres.includes("sports") ||
      genres.includes("racing") ||
      genres.includes("shooter") ||
      name.includes("it takes two") ||
      name.includes("a way out") ||
      name.includes("portal 2")
    );
  }

  if (players <= 4) {
    return (
      hasAnyTag(game, importantCoopTags) ||
      genres.includes("shooter") ||
      genres.includes("action") ||
      genres.includes("sports") ||
      genres.includes("racing") ||
      genres.includes("fighting") ||
      genres.includes("adventure") ||
      genres.includes("casual")
    );
  }

  return (
    tags.includes("multiplayer") ||
    tags.includes("massively-multiplayer") ||
    genres.includes("sports") ||
    genres.includes("shooter") ||
    genres.includes("racing") ||
    genres.includes("casual")
  );
}

function getPopularityScore(game: RawgGame, players: number): number {
  const addedScore = Math.min((game.added ?? 0) / 50000, 8);
  const reviewsScore = Math.min((game.reviews_count ?? 0) / 2000, 6);
  const suggestionsScore = Math.min((game.suggestions_count ?? 0) / 200, 4);
  const ratingsCountScore = Math.min((game.ratings_count ?? 0) / 5000, 5);
  const playtimeScore = Math.min((game.playtime ?? 0) / 20, 2);

  const basePopularity =
    addedScore +
    reviewsScore +
    suggestionsScore +
    ratingsCountScore +
    playtimeScore;

  if (players >= 5) {
    return basePopularity * 1.8;
  }

  if (players >= 3) {
    return basePopularity * 1.4;
  }

  return basePopularity;
}

function scoreGame(
  game: RawgGame,
  options: RecommendOptions,
  favoriteGenres: string[],
  excludedGenres: string[]
): number {
  let score = 0;

  const normalizedGenre = normalizeGenreInput(options.genre);
  const normalizedTag = normalizeTagInput(options.tag);

  const genres = getGenreSlugs(game);
  const tags = getTagSlugs(game);
  const platforms = (game.platforms ?? []).map((p) => p.platform.slug.toLowerCase());
  const name = game.name.toLowerCase();
  const search = options.search?.toLowerCase();

  if (gameMatchesPlayers(game, options.players)) {
    score += 6;
  }

  if (normalizedGenre && genres.includes(normalizedGenre)) {
    score += 8;
  }

  if (normalizedTag && tags.includes(normalizedTag)) {
    score += 14;
  }

  if (favoriteGenres.length > 0) {
    const matches = favoriteGenres.filter((genre) => genres.includes(genre)).length;
    score += matches * 4;
  }

  if (excludedGenres.length > 0) {
    const blocked = excludedGenres.some((genre) => genres.includes(genre));
    if (blocked) {
      score -= 100;
    }
  }

  if (options.players > 1) {
    if (tags.includes("co-op")) score += 14;
    if (tags.includes("online-co-op")) score += 12;
    if (tags.includes("local-co-op")) score += 12;
    if (tags.includes("multiplayer")) score += 10;
    if (tags.includes("split-screen")) score += 8;
    if (tags.includes("shared-screen")) score += 8;

    if (tags.includes("singleplayer")) {
      score -= 12;
    }

    if (
      genres.includes("sports") ||
      genres.includes("racing") ||
      genres.includes("fighting") ||
      genres.includes("shooter") ||
      genres.includes("casual")
    ) {
      score += 2;
    }
  }

  if (normalizedTag === "horror") {
    if (tags.includes("horror")) {
      score += 20;
    } else {
      score -= 15;
    }
  }

  if (search && name.includes(search)) {
    score += 10;
  }

  score += getPopularityScore(game, options.players);

  if (typeof game.metacritic === "number") {
    score += game.metacritic / 50;
  }

  if (typeof game.rating === "number") {
    score += game.rating / 2;
  }

  return score;
}

export async function searchGames(search: string, pageSize = 8): Promise<RawgGame[]> {
  const url = buildUrl("/games", {
    search,
    page_size: pageSize,
    ordering: "-added"
  });

  const data = await fetchJson<RawgListResponse>(url);
  return data.results;
}

export async function getTopGames(pageSize = 10): Promise<RawgGame[]> {
  const url = buildUrl("/games", {
    page_size: pageSize,
    ordering: "-added"
  });

  const data = await fetchJson<RawgListResponse>(url);
  return data.results;
}

export async function recommendGames(
  options: RecommendOptions,
  favoriteGenres: string[],
  excludedGenres: string[],
  preferredPlatforms: string[]
): Promise<RawgGame[]> {
  const normalizedGenre = normalizeGenreInput(options.genre);
  const normalizedTag = normalizeTagInput(options.tag);

  const effectiveGenre =
    normalizedTag === "first-person" && !normalizedGenre
      ? "shooter"
      : normalizedGenre;

  const mergedGenres = Array.from(
    new Set([
      ...favoriteGenres.map(normalizeText),
      ...(effectiveGenre ? [effectiveGenre] : [])
    ])
  );

  const genreParam = mergedGenres.length > 0 ? mergedGenres.join(",") : undefined;

  const chosenPlatform =
    options.platform ||
    preferredPlatforms.find((platform) => platformMap[platform]) ||
    undefined;

  const platformId = chosenPlatform ? platformMap[chosenPlatform] : undefined;

  const url = buildUrl("/games", {
    page_size: options.pageSize ?? 40,
    genres: genreParam,
    tags: normalizedTag,
    platforms: platformId,
    search: options.search,
    ordering: "-added"
  });

  const data = await fetchJson<RawgListResponse>(url);

  const exactMatch = findExactGameMatch(data.results, options.search);
  if (exactMatch) {
    return [exactMatch];
  }

  return data.results
    .map((game) => ({
      game,
      score: scoreGame(game, options, favoriteGenres, excludedGenres)
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((entry) => entry.game);
}

export function formatGame(game: RawgGame): string {
  const genres =
    (game.genres ?? []).map((g) => g.name).slice(0, 3).join(", ") || "Unknown";
  const tags =
    (game.tags ?? []).map((t) => t.name).slice(0, 4).join(", ") || "Unknown";
  const platforms =
    (game.platforms ?? []).map((p) => p.platform.name).slice(0, 3).join(", ") ||
    "Unknown";
  const rating = typeof game.rating === "number" ? game.rating.toFixed(1) : "N/A";
  const metacritic = typeof game.metacritic === "number" ? String(game.metacritic) : "N/A";
  const release = game.released || "Unknown";
  const url = `https://rawg.io/games/${game.slug}`;

  return [
    `**${game.name}**`,
    `Genres: ${genres}`,
    `Tags: ${tags}`,
    `Platforms: ${platforms}`,
    `Released: ${release}`,
    `RAWG Rating: ${rating}`,
    `Metacritic: ${metacritic}`,
    `Link: ${url}`
  ].join("\n");
}