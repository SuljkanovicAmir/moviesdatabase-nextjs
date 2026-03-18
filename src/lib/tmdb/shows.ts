import type { TMDBShow, TMDBCastMember, TMDBSeason, TMDBWatchProviders } from '@/types/tmdb';

import { tmdb } from './base';

export const getShow = (id: string) =>
  tmdb<TMDBShow>(`/tv/${id}`, { next: { revalidate: 3600 } });

export const getShowCast = (id: string) =>
  tmdb<{ cast: TMDBCastMember[] }>(`/tv/${id}/credits`, { next: { revalidate: 3600 } });

export const getSimilarShows = (id: string) =>
  tmdb<{ results: TMDBShow[] }>(`/tv/${id}/similar`, { next: { revalidate: 3600 } });

export const getShowRecommendations = (id: string) =>
  tmdb<{ results: TMDBShow[] }>(`/tv/${id}/recommendations`, { next: { revalidate: 3600 } });

export const getSeasonDetails = (showId: string, seasonNumber: number) =>
  tmdb<TMDBSeason>(`/tv/${showId}/season/${seasonNumber}`, { next: { revalidate: 3600 } });

export const getShowExternalIds = (id: string) =>
  tmdb<{ imdb_id: string | null }>(`/tv/${id}/external_ids`, { next: { revalidate: 86400 } });

export const getShowWatchProviders = (id: string) =>
  tmdb<{ results: Record<string, TMDBWatchProviders> }>(`/tv/${id}/watch/providers`, { next: { revalidate: 3600 } });

export const getShowVideos = (id: string) =>
  tmdb<{ results: { key: string; site: string; type: string; official: boolean }[] }>(
    `/tv/${id}/videos`,
    { next: { revalidate: 3600 } }
  );

export const getShowImages = (id: string) =>
  tmdb<{ backdrops: { file_path: string }[] }>(
    `/tv/${id}/images?include_image_language=null,en`,
    { next: { revalidate: 86400 } }
  );

export const getTrendingShows = () =>
  tmdb<{ results: TMDBShow[] }>('/trending/tv/week');

export const getPopularShows = () =>
  tmdb<{ results: TMDBShow[] }>('/tv/popular?language=en-US');

export const getTopRatedShows = () =>
  tmdb<{ results: TMDBShow[] }>('/tv/top_rated?language=en-US');

export const getOnAirShows = () =>
  tmdb<{ results: TMDBShow[] }>('/tv/on_the_air?language=en-US');

export const getAiringTodayShows = () =>
  tmdb<{ results: TMDBShow[] }>('/tv/airing_today?language=en-US');

export const getTVGenres = () =>
  tmdb<{ genres: { id: number; name: string }[] }>('/genre/tv/list', { next: { revalidate: 86400 } });
