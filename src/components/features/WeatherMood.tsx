'use client';

import { useState, useEffect } from 'react';

import type { TMDBMovie } from '@/types/tmdb';

import MediaCard from '../media/MediaCard';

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
  const [dismissed, setDismissed] = useState(false);
  const [loading, setLoading] = useState(true);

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
        // Silently fail — card just won't show
      } finally {
        setLoading(false);
      }
    };

    const fallbackToIp = async () => {
      try {
        const res = await fetch('http://ip-api.com/json/?fields=lat,lon,city');
        const json = (await res.json()) as { lat: number; lon: number; city: string };
        if (json.lat && json.lon) {
          await fetchWeatherMood(json.lat, json.lon);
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

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchWeatherMood(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        fallbackToIp();
      },
      { timeout: 5000 },
    );
  }, []);

  if (dismissed || loading || !data) return null;

  const emoji = getWeatherEmoji(data.weather, data.icon);

  return (
    <div className="weather-mood">
      <div className="weather-mood-header">
        <div className="weather-mood-info">
          <span className="weather-mood-emoji">{emoji}</span>
          <span className="weather-mood-city">{data.city}</span>
          <span className="weather-mood-temp">{data.temp}&deg;C</span>
        </div>
        <button
          className="weather-mood-dismiss"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss weather suggestions"
        >
          &#x2715;
        </button>
      </div>
      <p className="weather-mood-text">{data.moodText}</p>
      <div className="movie-list-wrapper">
        <div className="movie-list">
          {data.results.map((movie) => (
            <MediaCard
              key={movie.id}
              id={movie.id}
              title={movie.title}
              posterPath={movie.poster_path}
              mediaType="movie"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
