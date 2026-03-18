'use client';

import { useState } from 'react';

import { IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBWatchProviders, TMDBProvider } from '@/types/tmdb';

interface Props {
  providers: TMDBWatchProviders | null;
}

const INITIAL_COUNT = 4;

function mergeAll(
  stream: TMDBProvider[],
  rent: TMDBProvider[],
  buy: TMDBProvider[],
): TMDBProvider[] {
  const seen = new Set<number>();
  return [...stream, ...rent, ...buy].filter(p => {
    if (seen.has(p.provider_id)) return false;
    seen.add(p.provider_id);
    return true;
  });
}

export default function WatchProviders({ providers }: Props) {
  const [expanded, setExpanded] = useState(false);

  if (!providers) return null;
  const all = mergeAll(
    providers.flatrate ?? [],
    providers.rent ?? [],
    providers.buy ?? [],
  );
  if (!all.length) return null;

  const visible = expanded ? all : all.slice(0, INITIAL_COUNT);
  const hasMore = all.length > INITIAL_COUNT;

  return (
    <div className="detail-subsection">
      <p className="detail-subsection-label">Where to Watch</p>
      <div className="wp-chips-wrap">
        {visible.map((p) => (
          <a
            key={p.provider_id}
            href={providers.link}
            target="_blank"
            rel="noopener noreferrer"
            className="wp-chip"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMG_SMALL + p.logo_path} alt={p.provider_name} width={30} height={30} />
            <span className="wp-chip-name">{p.provider_name}</span>
          </a>
        ))}
      </div>
      {hasMore && (
        <button className="wp-toggle" onClick={() => setExpanded(v => !v)}>
          {expanded ? 'Show less' : `Show ${all.length - INITIAL_COUNT} more`}
        </button>
      )}
    </div>
  );
}
