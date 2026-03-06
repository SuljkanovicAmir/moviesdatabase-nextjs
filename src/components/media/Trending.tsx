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
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 450);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!items.length) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % items.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (!items.length) return null;

  return (
    <div className="slideshow">
      <div className="backdrop" />
      <div className="slideshowSlider">
        {items.map((item, index) => {
          const isMovie = 'title' in item;
          const title = isMovie ? item.title : item.name;
          const href = `/${isMovie ? 'movie' : 'tv'}/${item.id}`;

          return isMobile ? (
            <div
              key={item.id}
              className="slide mobile"
              style={{ display: index === current ? 'block' : 'none' }}
            >
              <Image
                src={item.poster_path ? IMG + item.poster_path : '/blank.png'}
                alt={title}
                width={1000}
                height={1000}
                className="trending-poster"
              />
              <div className="slide-description">
                <button className="see-more-btn">
                  <Link href={href}>More info</Link>
                </button>
              </div>
              <div className="slide-footer"><p>TRENDING</p></div>
            </div>
          ) : (
            <div
              key={item.id}
              className="slide"
              style={{
                backgroundImage: item.backdrop_path ? `url(${IMG + item.backdrop_path})` : undefined,
                display: index === current ? 'block' : 'none',
              }}
            >
              <div className="slide-description">
                <p>{title}</p>
                <button className="see-more-btn">
                  <Link href={href}>More info</Link>
                </button>
              </div>
              <div className="slide-footer"><p>TRENDING</p></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
