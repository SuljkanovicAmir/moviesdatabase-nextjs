'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef } from 'react';

import { IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBCastMember } from '@/types/tmdb';

interface Props {
  cast: TMDBCastMember[];
  variant?: 'poster' | 'round';
}

export default function CastRow({ cast, variant = 'poster' }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (!cast.length) return null;

  const scroll = (dir: 'left' | 'right') => {
    scrollRef.current?.scrollBy({ left: dir === 'left' ? -400 : 400, behavior: 'smooth' });
  };

  if (variant === 'round') {
    return (
      <div className="cast-round-outer">
        <div className="cast-round-list" ref={scrollRef}>
          {cast.slice(0, 20).map((member) => (
            <Link key={member.id} href={`/cast/${member.id}`} className="cast-round-item">
              <div className="cast-round-avatar">
                <Image
                  src={member.profile_path ? IMG_SMALL + member.profile_path : '/blank.png'}
                  alt={member.name}
                  width={185}
                  height={185}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }}
                />
              </div>
              <div className="cast-round-info">
                <span className="cast-round-name">{member.name}</span>
                <span className="cast-round-char">{member.character}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="movie-list-div">
      <div className="movie-list-wrapper">
        <button className="scroll-arrow scroll-arrow-left" onClick={() => scroll('left')} aria-label="Scroll left">
          <svg width="10" height="18" viewBox="0 0 10 18" fill="none"><path d="M8.5 1.5L1.5 9l7 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <div className="movie-list" ref={scrollRef}>
          {cast.slice(0, 20).map((member) => (
            <Link key={member.id} href={`/cast/${member.id}`}>
              <div className="cast-card">
                <Image
                  src={member.profile_path ? IMG_SMALL + member.profile_path : '/blank.png'}
                  alt={member.name}
                  width={185}
                  height={278}
                  className="poster rounded"
                />
                <p className="cast-name">{member.name}</p>
                <p className="cast-character">{member.character}</p>
              </div>
            </Link>
          ))}
        </div>
        <button className="scroll-arrow scroll-arrow-right" onClick={() => scroll('right')} aria-label="Scroll right">
          <svg width="10" height="18" viewBox="0 0 10 18" fill="none"><path d="M1.5 1.5L8.5 9l-7 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
      </div>
    </div>
  );
}
