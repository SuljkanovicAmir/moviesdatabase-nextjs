import { getPopularMovies, getTopRatedMovies, getUpcomingMovies, getNowPlayingMovies, getMovieGenres } from '@/lib/tmdb/movies';

import MoviesClient from './MoviesClient';

export const revalidate = 1800;

export default async function MoviesPage() {
  const [genres, popular, topRated, upcoming, nowPlaying] = await Promise.all([
    getMovieGenres().catch(() => ({ genres: [] })),
    getPopularMovies().catch(() => ({ results: [] })),
    getTopRatedMovies().catch(() => ({ results: [] })),
    getUpcomingMovies().catch(() => ({ results: [] })),
    getNowPlayingMovies().catch(() => ({ results: [] })),
  ]);

  return (
    <MoviesClient
      genres={genres.genres}
      popular={popular.results}
      topRated={topRated.results}
      upcoming={upcoming.results}
      nowPlaying={nowPlaying.results}
    />
  );
}
