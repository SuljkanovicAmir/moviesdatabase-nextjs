'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';

import { IMG } from '@/lib/tmdb/client';
import type { TMDBMovie, TMDBShow } from '@/types/tmdb';

interface Props {
  items: (TMDBMovie | TMDBShow)[];
}

export default function Trending({ items }: Props) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!items.length) return;
    const timer = setInterval(() => setCurrent((prev) => (prev + 1) % items.length), 6000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (!items.length) return null;

  const dots = items.slice(0, 10);

  return (
    <div className="hero">
      {items.map((item, i) => {
        const isMovie = 'title' in item;
        const title = isMovie ? item.title : item.name;
        const href = `/${isMovie ? 'movie' : 'tv'}/${item.id}`;

        return (
          <div
            key={item.id}
            className="hero-slide"
            style={{ opacity: i === current ? 1 : 0, zIndex: i === current ? 1 : 0 }}
          >
            {item.backdrop_path && (
              <Image
                src={IMG + item.backdrop_path}
                alt={title}
                fill
                priority={i === 0}
                style={{ objectFit: 'cover', objectPosition: 'center top' }}
              />
            )}
            <div className="hero-overlay" />
            <div className="hero-content">
              <span className="hero-badge">Trending</span>
              <h1 className="hero-title">{title}</h1>
              {item.overview && <p className="hero-overview">{item.overview}</p>}
              <Link href={href} className="hero-btn">More Info</Link>
            </div>
          </div>
        );
      })}

      <div className="hero-dots">
        {dots.map((_, i) => (
          <button
            key={i}
            className={`hero-dot${i === current ? ' active' : ''}`}
            onClick={() => setCurrent(i)}
          />
        ))}
      </div>
    </div>
  );
}
