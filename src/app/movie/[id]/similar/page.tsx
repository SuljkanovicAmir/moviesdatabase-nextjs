import MediaGrid from '@/components/media/MediaGrid';
import { getSimilarMovies } from '@/lib/tmdb/client';

export default async function SimilarMovies({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getSimilarMovies(id).catch(() => ({ results: [] }));

  if (!data.results.length) return null;

  return (
    <MediaGrid title="Similar Movies" items={data.results} mediaType="movie" />
  );
}
