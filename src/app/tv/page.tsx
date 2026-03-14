import MediaGrid from '@/components/media/MediaGrid';
import { getPopularShows, getTopRatedShows, getOnAirShows, getTrendingShows } from '@/lib/tmdb/client';

export const metadata = { title: 'TV Shows - Cineboxd' };

export default async function TVPage() {
  const [trending, popular, topRated, onAir] = await Promise.all([
    getTrendingShows().catch(() => ({ results: [] })),
    getPopularShows().catch(() => ({ results: [] })),
    getTopRatedShows().catch(() => ({ results: [] })),
    getOnAirShows().catch(() => ({ results: [] })),
  ]);

  const onAirFiltered = onAir.results.filter((s) => s.poster_path);

  return (
    <div className="listing-page">
      <div className="listing-page-header">
        <h1>TV Shows</h1>
      </div>
      <MediaGrid title="Trending" items={trending.results} mediaType="tv" />
      <MediaGrid title="Popular" items={popular.results} mediaType="tv" />
      <MediaGrid title="Top Rated" items={topRated.results} mediaType="tv" />
      {onAirFiltered.length > 0 && (
        <MediaGrid title="On Air Now" items={onAirFiltered} mediaType="tv" />
      )}
    </div>
  );
}
