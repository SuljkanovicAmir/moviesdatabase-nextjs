import WeatherMood from '@/components/features/WeatherMood';
import MediaGrid from "@/components/media/MediaGrid";
import Trending from "@/components/media/Trending";
import {
  getTrending,
  getUpcomingMovies,
  getPopularMovies,
  getTopRatedMovies,
  getTopRatedShows,
  getOnAirShows,
  getTrendingShows,
} from "@/lib/tmdb/client";
import type { TMDBMovie, TMDBShow } from "@/types/tmdb";
export const dynamic = "force-dynamic";

const emptyMovies: { results: TMDBMovie[] } = { results: [] };
const emptyShows: { results: TMDBShow[] } = { results: [] };
const emptyAll: { results: (TMDBMovie | TMDBShow)[] } = { results: [] };

export default async function Home() {
  const [trending, upcoming, popular, topMovies, topShows, onAir, trendingTV] =
    await Promise.all([
      getTrending("all").catch(() => emptyAll),
      getUpcomingMovies().catch(() => emptyMovies),
      getPopularMovies().catch(() => emptyMovies),
      getTopRatedMovies().catch(() => emptyMovies),
      getTopRatedShows().catch(() => emptyShows),
      getOnAirShows().catch(() => emptyShows),
      getTrendingShows().catch(() => emptyShows),
    ]);

  const onAirFiltered = onAir.results.filter((s) => s.poster_path);

  return (
    <>
      <Trending items={trending.results} />
      <div className="main-div">
        <WeatherMood />
        {upcoming.results.length > 0 && (
          <MediaGrid
            title="Upcoming Movies"
            items={upcoming.results}
            mediaType="movie"
          />
        )}
        {popular.results.length > 0 && (
          <MediaGrid
            title="Popular Movies"
            items={popular.results}
            mediaType="movie"
          />
        )}
        {trendingTV.results.length > 0 && (
          <MediaGrid
            title="Trending TV"
            items={trendingTV.results}
            mediaType="tv"
          />
        )}
        {topMovies.results.length > 0 && (
          <MediaGrid
            title="Top Rated Movies"
            items={topMovies.results}
            mediaType="movie"
          />
        )}
        {topShows.results.length > 0 && (
          <MediaGrid
            title="Top Rated TV"
            items={topShows.results}
            mediaType="tv"
          />
        )}
        {onAirFiltered.length > 0 && (
          <MediaGrid title="On Air TV" items={onAirFiltered} mediaType="tv" />
        )}
      </div>
    </>
  );
}
