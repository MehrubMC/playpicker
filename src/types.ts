export type UserPreferences = {
  userId: string;
  favoriteGenres: string[];
  excludedGenres: string[];
  platforms: string[];
};

export type RawgGame = {
  id: number;
  name: string;
  slug: string;
  released?: string;
  rating?: number;
  ratings_count?: number;
  reviews_count?: number;
  suggestions_count?: number;
  added?: number;
  playtime?: number;
  metacritic?: number;
  background_image?: string;
  genres?: Array<{ id: number; name: string; slug: string }>;
  tags?: Array<{ id: number; name: string; slug: string }>;
  platforms?: Array<{
    platform: {
      id: number;
      name: string;
      slug: string;
    };
  }>;
  stores?: Array<{
    store: {
      id: number;
      name: string;
      slug: string;
    };
  }>;
};

export type RawgListResponse = {
  count: number;
  next: string | null;
  previous: string | null;
  results: RawgGame[];
};

export type RecommendOptions = {
  players: number;
  genre?: string;
  tag?: string;
  platform?: string;
  search?: string;
  pageSize?: number;
};