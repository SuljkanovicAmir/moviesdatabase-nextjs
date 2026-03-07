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
    <main>
      <div className="main-div">
        <MediaGrid title="Popular Movies" items={popular.results} mediaType="movie" />
        <MediaGrid title="Top Rated Movies" items={topRated.results} mediaType="movie" />
        <MediaGrid title="Upcoming Movies" items={upcoming.results} mediaType="movie" />
      </div>
    </main>
  );
}
