import { Suspense } from 'react';

import MovieNightRoom from './MovieNightRoom';

export default async function MovieNightPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;

  return (
    <Suspense fallback={<div className="mn-loading">Loading room...</div>}>
      <MovieNightRoom roomId={roomId} />
    </Suspense>
  );
}
