'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect, useCallback, useRef } from 'react';

import { IMG } from '@/lib/tmdb/base';
import type { TMDBMovie } from '@/types/tmdb';

interface WeatherMoodData {
  city: string;
  weather: string;
  icon: string;
  temp: number;
  moodText: string;
  results: TMDBMovie[];
}

const WEATHER_EMOJI: Record<string, string> = {
  Thunderstorm: '\u26C8',
  Drizzle: '\uD83C\uDF27',
  Rain: '\uD83C\uDF27',
  Snow: '\u2744\uFE0F',
  Mist: '\uD83C\uDF2B',
  Fog: '\uD83C\uDF2B',
  Haze: '\uD83C\uDF2B',
  Clear: '\u2600\uFE0F',
  Clouds: '\u2601\uFE0F',
};

function getWeatherEmoji(weather: string, icon: string): string {
  if (weather === 'Clear' && icon.endsWith('n')) return '\uD83C\uDF19';
  return WEATHER_EMOJI[weather] ?? '\uD83C\uDF24';
}

export default function WeatherMood() {
  const [data, setData] = useState<WeatherMoodData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Touch swipe state
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef(0);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchWeatherMood = async (lat: number, lon: number) => {
      try {
        const res = await fetch(`/api/weather-mood?lat=${lat}&lon=${lon}`);
        if (!res.ok) throw new Error('fetch failed');
        const json = (await res.json()) as WeatherMoodData;
        if (json.results?.length > 0) {
          setData(json);
        }
      } catch {
        // Silently fail
      } finally {
        setLoading(false);
      }
    };

    const fallbackToIp = async () => {
      try {
        const res = await fetch('https://ipapi.co/json/');
        const json = (await res.json()) as { latitude: number; longitude: number; city: string };
        if (json.latitude && json.longitude) {
          await fetchWeatherMood(json.latitude, json.longitude);
        } else {
          setLoading(false);
        }
      } catch {
        setLoading(false);
      }
    };

    if (!navigator.geolocation) {
      fallbackToIp();
      return;
    }

    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          fetchWeatherMood(pos.coords.latitude, pos.coords.longitude);
        },
        () => {
          fallbackToIp();
        },
        { timeout: 5000 },
      );
    } catch {
      fallbackToIp();
    }
  }, []);

  const goNext = useCallback(() => {
    if (!data) return;
    setCurrentIndex((i) => (i + 1) % data.results.length);
  }, [data]);

  const goPrev = useCallback(() => {
    if (!data) return;
    setCurrentIndex((i) => (i - 1 + data.results.length) % data.results.length);
  }, [data]);

  // Touch handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    startXRef.current = e.touches[0].clientX;
    setIsDragging(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDragging) return;
    const diff = e.touches[0].clientX - startXRef.current;
    setDragOffset(diff);
  }, [isDragging]);

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
    const threshold = 50;
    if (dragOffset < -threshold) {
      goNext();
    } else if (dragOffset > threshold) {
      goPrev();
    }
    setDragOffset(0);
  }, [dragOffset, goNext, goPrev]);

  if (loading || !data) return null;

  const emoji = getWeatherEmoji(data.weather, data.icon);
  const translateX = -(currentIndex * 100) + (isDragging ? (dragOffset / (trackRef.current?.offsetWidth ?? 1)) * 100 : 0);

  return (
    <div className="weather-spotlight">
      <div className="weather-spotlight-badge">
        <span>{emoji} {data.moodText}</span>
      </div>

      <div
        className="weather-spotlight-carousel"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          ref={trackRef}
          className={`weather-spotlight-track${isDragging ? ' dragging' : ''}`}
          style={{ transform: `translateX(${translateX}%)` }}
        >
          {data.results.map((movie) => {
            const year = movie.release_date?.slice(0, 4);
            const genres = movie.genres?.map((g) => g.name).join(', ');
            const runtime = movie.runtime ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m` : null;

            return (
              <div key={movie.id} className="weather-spotlight-slide">
                <Link href={`/movie/${movie.id}`} className="weather-spotlight-card">
                  <div className="weather-spotlight-backdrop">
                    {movie.backdrop_path && (
                      <Image
                        src={IMG + movie.backdrop_path}
                        alt={movie.title}
                        width={1280}
                        height={720}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    )}
                    <div className="weather-spotlight-gradient" />
                  </div>
                  <div className="weather-spotlight-info">
                    <h3 className="weather-spotlight-title">{movie.title}</h3>
                    <div className="weather-spotlight-meta">
                      {movie.vote_average > 0 && (
                        <span className="vote-badge">{movie.vote_average.toFixed(1)}</span>
                      )}
                      {year && <span>{year}</span>}
                      {runtime && <span>{runtime}</span>}
                      {genres && <span>{genres}</span>}
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {data.results.length > 1 && (
        <div className="weather-spotlight-nav">
          <button className="weather-spotlight-arrow" onClick={goPrev} aria-label="Previous">
            <svg width="10" height="18" viewBox="0 0 10 18" fill="none">
              <path d="M8.5 1.5L1.5 9l7 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <div className="weather-spotlight-dots">
            {data.results.map((_, i) => (
              <button
                key={i}
                className={`weather-spotlight-dot${i === currentIndex ? ' active' : ''}`}
                onClick={() => setCurrentIndex(i)}
                aria-label={`Movie ${i + 1}`}
              />
            ))}
          </div>
          <button className="weather-spotlight-arrow" onClick={goNext} aria-label="Next">
            <svg width="10" height="18" viewBox="0 0 10 18" fill="none">
              <path d="M1.5 1.5L8.5 9l-7 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
