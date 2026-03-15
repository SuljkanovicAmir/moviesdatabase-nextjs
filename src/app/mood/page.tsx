'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import MediaCard from '@/components/media/MediaCard';
import { discoverMovies, discoverShows } from '@/lib/tmdb/client';
import type { TMDBMovie, TMDBShow } from '@/types/tmdb';
import type { MoodParams } from '@/app/api/mood/route';

type DiscoverResult = { results: TMDBMovie[] } | { results: TMDBShow[] };

function MoodResults() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get('q') ?? '';

  const [results, setResults] = useState<(TMDBMovie | TMDBShow)[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [moodParams, setMoodParams] = useState<MoodParams | null>(null);

  useEffect(() => {
    if (!query.trim()) return;

    void Promise.resolve()
      .then(() => { setLoading(true); setError(false); })
      .then(() => fetch('/api/mood', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: query }),
      }))
      .then((r) => r.json() as Promise<MoodParams>)
      .then((params) => {
        setMoodParams(params);
        const discoverParams = {
          genreIds: params.genres,
          decade: params.decade ?? undefined,
          minRating: params.minRating || undefined,
          sortBy: params.sortBy,
          page: 1,
        };
        return (params.mediaType === 'tv'
          ? discoverShows(discoverParams)
          : discoverMovies(discoverParams)) as Promise<DiscoverResult>;
      })
      .then((r) => setResults(r.results as (TMDBMovie | TMDBShow)[]))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [query]);

  return (
    <main>
      <div className="mood-page">
        <div className="mood-page-hero">
          <div className="mood-page-label">AI Mood Results</div>
          <h1 className="mood-page-query">&ldquo;{query}&rdquo;</h1>
          <div className="mood-page-meta">
            {moodParams && (
              <span className="mood-page-type-badge">
                {moodParams.mediaType === 'tv' ? 'TV Shows' : 'Movies'}
              </span>
            )}
            <button className="mood-page-retry" onClick={() => router.back()}>
              ← Try another vibe
            </button>
          </div>
        </div>

        {loading && (
          <div className="mood-skeleton-grid">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="skeleton mood-skeleton-card" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="mood-empty">
            <p>Something went wrong. Try rephrasing your vibe.</p>
            <button className="btn-primary" onClick={() => router.back()}>Go back</button>
          </div>
        )}

        {!loading && !error && results.length === 0 && (
          <div className="mood-empty">
            <p>No results found. Try a different description.</p>
            <button className="btn-primary" onClick={() => router.back()}>Go back</button>
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="media-grid">
            {results.map((item) => {
              const isMovie = 'title' in item;
              return (
                <MediaCard
                  key={item.id}
                  id={item.id}
                  title={isMovie ? item.title : (item as TMDBShow).name}
                  posterPath={item.poster_path}
                  mediaType={isMovie ? 'movie' : 'tv'}
                />
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default function MoodPage() {
  return (
    <Suspense fallback={
      <main>
        <div className="mood-page">
          <div className="mood-skeleton-grid">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="skeleton mood-skeleton-card" />
            ))}
          </div>
        </div>
      </main>
    }>
      <MoodResults />
    </Suspense>
  );
}
