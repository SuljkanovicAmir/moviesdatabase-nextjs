import MediaGrid from '@/components/media/MediaGrid';
import { getPopularShows, getTopRatedShows, getOnAirShows, getTrendingShows } from '@/lib/tmdb/client';

export const metadata = { title: 'TV Shows - Cineboxd' };

export default async function TVPage() {
  const [popular, topRated, onAir, trending] = await Promise.all([
    getPopularShows().catch(() => ({ results: [] })),
    getTopRatedShows().catch(() => ({ results: [] })),
    getOnAirShows().catch(() => ({ results: [] })),
    getTrendingShows().catch(() => ({ results: [] })),
  ]);

  return (
    <main>
      <div className="main-div">
        <MediaGrid title="Trending TV" items={trending.results} mediaType="tv" />
        <MediaGrid title="Popular TV Shows" items={popular.results} mediaType="tv" />
        <MediaGrid title="Top Rated TV" items={topRated.results} mediaType="tv" />
        <MediaGrid title="On Air Now" items={onAir.results} mediaType="tv" />
      </div>
    </main>
  );
}
