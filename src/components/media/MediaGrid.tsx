'use client';

import { useRef, useMemo } from 'react';

import { useUser } from '@/context/UserContext';
import type { TMDBMovie, TMDBShow, MediaType } from '@/types/tmdb';

import MediaCard from './MediaCard';

interface Props {
  title: string;
  items: (TMDBMovie | TMDBShow)[];
  mediaType: MediaType;
}

export default function MediaGrid({ title, items, mediaType }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { userWatched, userToWatch } = useUser();

  const watchedIds = useMemo(() => new Set(userWatched.map((i) => i.id)), [userWatched]);
  const watchlistIds = useMemo(() => new Set(userToWatch.map((i) => i.id)), [userToWatch]);

  const scroll = (dir: 'left' | 'right') => {
    scrollRef.current?.scrollBy({ left: dir === 'left' ? -600 : 600, behavior: 'smooth' });
  };

  return (
    <div className="movie-list-div">
      {title && <p className="section-title">{title}</p>}
      <div className="movie-list-wrapper">
        <button className="scroll-arrow scroll-arrow-left" onClick={() => scroll('left')} aria-label="Scroll left">
          <svg width="10" height="18" viewBox="0 0 10 18" fill="none"><path d="M8.5 1.5L1.5 9l7 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <div className="movie-list" ref={scrollRef}>
          {items.map((item) => {
            const isMovie = 'title' in item;
            return (
              <MediaCard
                key={item.id}
                id={item.id}
                title={isMovie ? item.title : item.name}
                posterPath={item.poster_path}
                mediaType={mediaType}
                isWatched={watchedIds.has(item.id)}
                inWatchlist={watchlistIds.has(item.id)}
              />
            );
          })}
        </div>
        <button className="scroll-arrow scroll-arrow-right" onClick={() => scroll('right')} aria-label="Scroll right">
          <svg width="10" height="18" viewBox="0 0 10 18" fill="none"><path d="M1.5 1.5L8.5 9l-7 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
      </div>
    </div>
  );
}
