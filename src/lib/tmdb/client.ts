// Barrel re-export — all existing imports from '@/lib/tmdb/client' continue to work.
// New code should import directly from the domain modules.

import type { TMDBMovie, TMDBShow, TMDBWatchProviders } from '@/types/tmdb';

import { tmdb, IMG, IMG_SMALL, IMG_MEDIUM, IMG_LARGE } from './base';

export { IMG, IMG_SMALL, IMG_MEDIUM, IMG_LARGE };

export {
  getMovie,
  getMovieCast,
  getSimilarMovies,
  getMovieRecommendations,
  getCollection,
  getMovieWatchProviders,
  getMovieVideos,
  getMovieImages,
  getPopularMovies,
  getTopRatedMovies,
  getUpcomingMovies,
  getNowPlayingMovies,
  getMovieGenres,
} from './movies';

export {
  getShow,
  getShowCast,
  getSimilarShows,
  getShowRecommendations,
  getSeasonDetails,
  getShowExternalIds,
  getShowWatchProviders,
  getShowVideos,
  getShowImages,
  getTrendingShows,
  getPopularShows,
  getTopRatedShows,
  getOnAirShows,
  getAiringTodayShows,
  getTVGenres,
} from './shows';

export { getCastDetails, getCastMovies, getCastTVCredits } from './people';

export { searchMulti, discoverMovies, discoverShows } from './search';
export type { DiscoverParams } from './search';

// Legacy generic helpers — kept for backward compat with existing detail pages.
// Prefer getMovieWatchProviders / getShowWatchProviders for new code.
export const getWatchProviders = (mediaType: 'movie' | 'tv', id: string) =>
  tmdb<{ results: Record<string, TMDBWatchProviders> }>(
    `/${mediaType}/${id}/watch/providers`,
    { next: { revalidate: 3600 } }
  );

export const getVideos = (mediaType: 'movie' | 'tv', id: string) =>
  tmdb<{ results: { key: string; site: string; type: string; official: boolean }[] }>(
    `/${mediaType}/${id}/videos`,
    { next: { revalidate: 3600 } }
  );

export const getImages = (mediaType: 'movie' | 'tv', id: string) =>
  tmdb<{ backdrops: { file_path: string }[] }>(
    `/${mediaType}/${id}/images?include_image_language=null,en`,
    { next: { revalidate: 86400 } }
  );

export const getTrending = (type: 'all' | 'movie' | 'tv') =>
  tmdb<{ results: (TMDBMovie | TMDBShow)[] }>(`/trending/${type}/week`);
