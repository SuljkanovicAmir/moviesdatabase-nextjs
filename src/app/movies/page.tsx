import MediaGrid from '@/components/media/MediaGrid';
import { getPopularMovies, getTopRatedMovies, getUpcomingMovies } from '@/lib/tmdb/client';

export const metadata = { title: 'Movies - Cineboxd' };

export default async function MoviesPage() {
  const [popular, topRated, upcoming] = await Promise.all([
    getPopularMovies().catch(() => ({ results: [] })),
    getTopRatedMovies().catch(() => ({ results: [] })),
    getUpcomingMovies().catch(() => ({ results: [] })),
  ]);

  return (
    <div className="listing-page">
      <div className="listing-page-header">
        <h1>Movies</h1>
      </div>
      <MediaGrid title="Popular" items={popular.results} mediaType="movie" />
      <MediaGrid title="Top Rated" items={topRated.results} mediaType="movie" />
      <MediaGrid title="Upcoming" items={upcoming.results} mediaType="movie" />
    </div>
  );
}
