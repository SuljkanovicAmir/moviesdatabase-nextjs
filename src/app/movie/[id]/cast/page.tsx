import CastRow from '@/components/media/CastRow';
import { getMovieCast } from '@/lib/tmdb/client';

export default async function MovieCast({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getMovieCast(id).catch(() => ({ cast: [] }));
  return <CastRow cast={data.cast} />;
}
