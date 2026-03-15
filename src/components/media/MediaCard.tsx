import Image from 'next/image';
import Link from 'next/link';

import { IMG_SMALL } from '@/lib/tmdb/client';
import type { MediaType } from '@/types/tmdb';

interface Props {
  id: number;
  title: string;
  posterPath: string | null;
  mediaType: MediaType;
  isWatched?: boolean;
  inWatchlist?: boolean;
}

export default function MediaCard({ id, title, posterPath, mediaType, isWatched, inWatchlist }: Props) {
  return (
    <Link href={`/${mediaType}/${id}`}>
      <div className="movie-div">
        <Image
          src={posterPath ? IMG_SMALL + posterPath : '/blank.png'}
          alt={title}
          width={185}
          height={278}
          className="poster"
        />
        {isWatched && (
          <div className="card-badge card-badge--watched" title="Watched">
            <svg viewBox="0 0 24 24" fill="currentColor" width="10" height="10"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
          </div>
        )}
        {!isWatched && inWatchlist && (
          <div className="card-badge card-badge--watchlist" title="In watchlist">
            <svg viewBox="0 0 24 24" fill="currentColor" width="10" height="10"><path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg>
          </div>
        )}
        <div className="img-description">
          <div className="img-description-details">
            <h1>{title}</h1>
          </div>
        </div>
      </div>
    </Link>
  );
}
