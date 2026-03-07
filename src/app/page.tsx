import Trending from "@/components/media/Trending";
import MediaGrid from "@/components/media/MediaGrid";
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

  return (
    <main>
      <Trending items={trending.results} />
      <div className="main-div">
        <MediaGrid
          title="Upcoming Movies"
          items={upcoming.results}
          mediaType="movie"
        />
        <MediaGrid
          title="Popular Movies"
          items={popular.results}
          mediaType="movie"
        />
        <MediaGrid
          title="Trending TV"
          items={trendingTV.results}
          mediaType="tv"
        />
        <MediaGrid
          title="Top Rated Movies"
          items={topMovies.results}
          mediaType="movie"
        />
        <MediaGrid
          title="Top Rated TV"
          items={topShows.results}
          mediaType="tv"
        />
        <MediaGrid title="On Air TV" items={onAir.results} mediaType="tv" />
      </div>
    </main>
  );
}
