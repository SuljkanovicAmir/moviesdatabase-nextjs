// Barrel re-export — all existing imports from '@/lib/tmdb/client' continue to work.
// New code should import directly from the domain modules.

export { IMG, IMG_SMALL, IMG_MEDIUM, IMG_LARGE } from './base';

export {
  getMovie,
  getMovieCast,
  getSimilarMovies,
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

export { getCastDetails, getCastMovies } from './people';

export { searchMulti, discoverMovies, discoverShows } from './search';
export type { DiscoverParams } from './search';

// Legacy generic helpers — kept for backward compat with existing detail pages.
// Prefer getMovieWatchProviders / getShowWatchProviders for new code.
import { tmdb } from './base';
import type { TMDBWatchProviders } from '@/types/tmdb';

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

import type { TMDBMovie, TMDBShow } from '@/types/tmdb';

export const getTrending = (type: 'all' | 'movie' | 'tv') =>
  tmdb<{ results: (TMDBMovie | TMDBShow)[] }>(`/trending/${type}/week`);
