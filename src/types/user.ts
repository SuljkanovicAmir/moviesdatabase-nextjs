import { Timestamp } from 'firebase/firestore';

export interface WatchedItem {
  id: number;
  title: string;
  poster?: string;
  mediaType?: 'movie' | 'tv';
  watchedAt: Timestamp;
  note?: string;
  rating?: number;
  // enriched from TMDB at write time
  genres?: string[];      // e.g. ["Drama", "Thriller"]
  runtime?: number;       // minutes
  director?: string;      // first director (movies) or creator (TV)
  country?: string;       // production_countries[0].iso_3166_1 or origin_country[0]
  year?: number;          // release year
}

export interface WatchlistItem {
  id: number;
  title: string;
  poster?: string;
  mediaType?: 'movie' | 'tv';
  addedAt: Timestamp;
}

export interface UserProfile {
  name: string;
  at: string;
  bio?: string;
  followers: string[];
  follows: string[];
  watched?: WatchedItem[];
  goingToWatch?: WatchlistItem[] | string[];
}
