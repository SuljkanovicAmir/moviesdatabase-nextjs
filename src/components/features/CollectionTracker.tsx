'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo } from 'react';

import { useUser } from '@/context/UserContext';
import { IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBCollection } from '@/types/tmdb';

interface Props {
  collection: TMDBCollection;
}

export default function CollectionTracker({ collection }: Props) {
  const { userWatched } = useUser();

  const watchedIds = useMemo(() => new Set(userWatched.map((i) => i.id)), [userWatched]);

  const parts = collection.parts
    .filter((p) => p.poster_path)
    .sort((a, b) => (a.release_date ?? '').localeCompare(b.release_date ?? ''));

  const watchedCount = parts.filter((p) => watchedIds.has(p.id)).length;

  return (
    <div className="collection-tracker">
      <div className="collection-header">
        <p className="section-heading" style={{ margin: 0 }}>{collection.name}</p>
        <span className="collection-progress">{watchedCount} / {parts.length} watched</span>
      </div>
      <div className="collection-row">
        {parts.map((part) => {
          const watched = watchedIds.has(part.id);
          return (
            <Link key={part.id} href={`/movie/${part.id}`} className={`collection-item${watched ? ' collection-item--watched' : ''}`}>
              <div className="collection-poster-wrap">
                <Image
                  src={IMG_SMALL + part.poster_path}
                  alt={part.title}
                  width={90}
                  height={135}
                  className="collection-poster"
                />
                {watched && (
                  <div className="collection-check">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                    </svg>
                  </div>
                )}
              </div>
              <p className="collection-title">{part.title}</p>
              {part.release_date && (
                <p className="collection-year">{part.release_date.slice(0, 4)}</p>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
