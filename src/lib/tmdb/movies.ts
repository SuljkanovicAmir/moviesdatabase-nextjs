import type { TMDBMovie, TMDBCastMember, TMDBCollection, TMDBWatchProviders } from '@/types/tmdb';

import { tmdb } from './base';

export const getMovie = (id: string) =>
  tmdb<TMDBMovie>(`/movie/${id}?append_to_response=credits`, { next: { revalidate: 3600 } });

export const getMovieCast = (id: string) =>
  tmdb<{ cast: TMDBCastMember[] }>(`/movie/${id}/credits`, { next: { revalidate: 3600 } });

export const getSimilarMovies = (id: string) =>
  tmdb<{ results: TMDBMovie[] }>(`/movie/${id}/similar`, { next: { revalidate: 3600 } });

export const getMovieRecommendations = (id: string) =>
  tmdb<{ results: TMDBMovie[] }>(`/movie/${id}/recommendations`, { next: { revalidate: 3600 } });

export const getCollection = (id: number) =>
  tmdb<TMDBCollection>(`/collection/${id}`, { next: { revalidate: 86400 } });

export const getMovieWatchProviders = (id: string) =>
  tmdb<{ results: Record<string, TMDBWatchProviders> }>(`/movie/${id}/watch/providers`, { next: { revalidate: 3600 } });

export const getMovieVideos = (id: string) =>
  tmdb<{ results: { key: string; site: string; type: string; official: boolean }[] }>(
    `/movie/${id}/videos`,
    { next: { revalidate: 3600 } }
  );

export const getMovieImages = (id: string) =>
  tmdb<{ backdrops: { file_path: string }[] }>(
    `/movie/${id}/images?include_image_language=null,en`,
    { next: { revalidate: 86400 } }
  );

export const getPopularMovies = () =>
  tmdb<{ results: TMDBMovie[] }>('/movie/popular?language=en-US&region=US');

export const getTopRatedMovies = () =>
  tmdb<{ results: TMDBMovie[] }>('/movie/top_rated?language=en-US');

export const getUpcomingMovies = () =>
  tmdb<{ results: TMDBMovie[] }>('/movie/upcoming?language=en-US&region=US');

export const getNowPlayingMovies = () =>
  tmdb<{ results: TMDBMovie[] }>('/movie/now_playing?language=en-US&region=US');

export const getMovieGenres = () =>
  tmdb<{ genres: { id: number; name: string }[] }>('/genre/movie/list', { next: { revalidate: 86400 } });
