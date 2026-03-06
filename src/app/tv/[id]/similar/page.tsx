import MediaGrid from '@/components/media/MediaGrid';
import { getSimilarShows } from '@/lib/tmdb/client';

export default async function SimilarShows({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getSimilarShows(id).catch(() => ({ results: [] }));
  if (!data.results.length) return null;
  return <MediaGrid title="Similar Shows" items={data.results} mediaType="tv" />;
}
