import fs from "fs";
import path from "path";
import { UserPreferences } from "../types.js";

const dataDir = path.join(process.cwd(), "data");
const filePath = path.join(dataDir, "preferences.json");

function ensureStorage(): void {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify({}, null, 2), "utf-8");
  }
}

function readAll(): Record<string, UserPreferences> {
  ensureStorage();
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as Record<string, UserPreferences>;
}

function writeAll(data: Record<string, UserPreferences>): void {
  ensureStorage();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

export function getUserPreferences(userId: string): UserPreferences {
  const data = readAll();

  if (!data[userId]) {
    const defaults: UserPreferences = {
      userId,
      favoriteGenres: [],
      excludedGenres: [],
      platforms: []
    };
    data[userId] = defaults;
    writeAll(data);
    return defaults;
  }

  return data[userId];
}

export function saveUserPreferences(preferences: UserPreferences): void {
  const data = readAll();
  data[preferences.userId] = preferences;
  writeAll(data);
}

export function resetUserPreferences(userId: string): UserPreferences {
  const defaults: UserPreferences = {
    userId,
    favoriteGenres: [],
    excludedGenres: [],
    platforms: []
  };

  const data = readAll();
  data[userId] = defaults;
  writeAll(data);
  return defaults;
}