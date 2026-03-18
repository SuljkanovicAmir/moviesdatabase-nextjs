import type { Timestamp } from 'firebase/firestore';

import type { WatchedItem, WatchlistItem } from '@/types/user';

export const normalizeWatched = (data: Record<string, unknown>): WatchedItem => ({
  id:        Number(data.movieID ?? data.id ?? 0),
  title:     (data.title as string) ?? '',
  poster:    (data.poster as string) ?? '',
  mediaType: (data.mediaType as 'movie' | 'tv') ?? 'movie',
  watchedAt: (data.timeStamp ?? data.watchedAt) as Timestamp,
  note:      (data.review as string) || (data.note as string) || undefined,
  rating:    typeof data.rating === 'number' ? data.rating : undefined,
  genres:    Array.isArray(data.genres) ? (data.genres as string[]) : undefined,
  runtime:   typeof data.runtime === 'number' && data.runtime > 0 ? data.runtime : undefined,
  director:  typeof data.director === 'string' && data.director ? data.director : undefined,
  country:   typeof data.country === 'string' && data.country ? data.country : undefined,
  year:      typeof data.year === 'number' && data.year > 0 ? data.year : undefined,
});

export const normalizeWatchlist = (data: Record<string, unknown>): WatchlistItem => ({
  id:        Number(data.movieID ?? data.id ?? 0),
  title:     (data.title as string) ?? '',
  poster:    (data.poster as string) ?? '',
  mediaType: (data.mediaType as 'movie' | 'tv') ?? 'movie',
  addedAt:   (data.timeStamp ?? data.addedAt) as Timestamp,
});
