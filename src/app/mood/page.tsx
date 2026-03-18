'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';

import type { MoodApiResponse, MoodResult } from '@/app/api/mood/route';
import MediaCard from '@/components/media/MediaCard';
import { auth } from '@/lib/firebase/auth';

function MoodResults() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get('q') ?? '';

  const [results, setResults] = useState<MoodResult[]>([]);
  const [mediaType, setMediaType] = useState<'movie' | 'tv'>('movie');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!query.trim()) return;

    void Promise.resolve()
      .then(() => { setLoading(true); setError(false); })
      .then(async () => {
        const token = await auth.currentUser?.getIdToken();
        return fetch('/api/mood', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ prompt: query }),
        });
      })
      .then((r) => r.json() as Promise<MoodApiResponse>)
      .then((data) => {
        setMediaType(data.mediaType);
        setResults(data.results);
      })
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
            <span className="mood-page-type-badge">
              {mediaType === 'tv' ? 'TV Shows' : 'Movies'}
            </span>
            <button className="mood-page-retry" onClick={() => router.back()}>
              ← Try another vibe
            </button>
          </div>
        </div>

        {loading && (
          <div className="media-filtered-grid">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="skeleton skeleton-card-grid" />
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
            {results.map((item) => (
              <MediaCard
                key={item.id}
                id={item.id}
                title={item.title ?? item.name ?? ''}
                posterPath={item.poster_path}
                mediaType={mediaType}
              />
            ))}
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
