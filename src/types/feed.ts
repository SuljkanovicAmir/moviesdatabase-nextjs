import type { Timestamp } from 'firebase/firestore';

export interface FeedItem {
  id: number;
  title: string;
  poster: string;
  mediaType: 'movie' | 'tv';
  watchedAt: Timestamp;
  note?: string;
  userName: string;
  userAt: string;
}
