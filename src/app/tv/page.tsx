import { getTVGenres, getTrendingShows, getPopularShows, getTopRatedShows, getOnAirShows, getAiringTodayShows } from '@/lib/tmdb/shows';

import TVClient from './TVClient';

export const revalidate = 1800;

export default async function TVPage() {
  const [genres, trending, popular, topRated, onAir, airingToday] = await Promise.all([
    getTVGenres().catch(() => ({ genres: [] })),
    getTrendingShows().catch(() => ({ results: [] })),
    getPopularShows().catch(() => ({ results: [] })),
    getTopRatedShows().catch(() => ({ results: [] })),
    getOnAirShows().catch(() => ({ results: [] })),
    getAiringTodayShows().catch(() => ({ results: [] })),
  ]);

  return (
    <TVClient
      genres={genres.genres}
      trending={trending.results}
      popular={popular.results}
      topRated={topRated.results}
      onAir={onAir.results.filter((s) => s.poster_path)}
      airingToday={airingToday.results.filter((s) => s.poster_path)}
    />
  );
}
