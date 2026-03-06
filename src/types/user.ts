import { Timestamp } from 'firebase/firestore';

export interface WatchedItem {
  id: number;
  title: string;
  poster: string;
  mediaType: 'movie' | 'tv';
  watchedAt: Timestamp;
  note?: string;
}

export interface WatchlistItem {
  id: number;
  title: string;
  poster: string;
  mediaType: 'movie' | 'tv';
  addedAt: Timestamp;
}

export interface UserProfile {
  name: string;
  at: string;
  bio: string;
  followers: string[];
  follows: string[];
  watched: WatchedItem[];
  goingToWatch: WatchlistItem[];
}
