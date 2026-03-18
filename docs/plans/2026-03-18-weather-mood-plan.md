# Weather-Mood Movie Engine Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a "Weather Pick" card to the home page that suggests mood-matched movies based on the user's real-time weather conditions.

**Architecture:** Client component requests geolocation (with IP fallback), calls a Next.js API route that fetches OpenWeatherMap + TMDB discover, returns 6 movies with mood text. Renders as a horizontal scroll card above the first MediaGrid.

**Tech Stack:** Next.js API route, OpenWeatherMap API, TMDB discover, browser Geolocation API, ip-api.com fallback

---

## Task 1: Create the Weather-Mood API Route

Server-side route that takes lat/lon, fetches weather, maps to mood/genres, returns TMDB movies.

**Files:**
- Create: `src/app/api/weather-mood/route.ts`

**Step 1: Create the API route**

Create `src/app/api/weather-mood/route.ts`:

```typescript
import { NextResponse } from 'next/server';

import type { TMDBMovie } from '@/types/tmdb';

interface WeatherMoodResponse {
  city: string;
  weather: string;
  icon: string;
  temp: number;
  moodText: string;
  results: TMDBMovie[];
}

interface MoodMapping {
  text: string;
  genreIds: number[];
}

function getMoodMapping(weatherMain: string, temp: number, isNight: boolean): MoodMapping {
  // Temperature overrides
  if (temp > 30) return { text: 'Too hot outside — cool off with laughs', genreIds: [35, 16, 10751] };
  if (temp < 0) return { text: 'Freezing out — warm up with a good story', genreIds: [10749, 18, 14] };

  // Weather condition mapping
  switch (weatherMain) {
    case 'Thunderstorm':
      return { text: 'Storm outside — perfect for suspense', genreIds: [53, 27, 9648] };
    case 'Drizzle':
    case 'Rain':
      return { text: 'Rainy night — time for something cozy', genreIds: [18, 10749, 16] };
    case 'Snow':
      return { text: 'Snowy evening — grab a blanket', genreIds: [10751, 14, 12] };
    case 'Clear':
      return isNight
        ? { text: 'Clear night — dive into something deep', genreIds: [80, 53, 878] }
        : { text: 'Beautiful day — something uplifting', genreIds: [35, 12, 10402] };
    case 'Clouds':
      return { text: 'Overcast mood — something atmospheric', genreIds: [18, 878, 9648] };
    case 'Mist':
    case 'Fog':
    case 'Haze':
      return { text: 'Misty vibes — something mysterious', genreIds: [9648, 53, 14] };
    default:
      return { text: 'Perfect weather for a movie', genreIds: [18, 35, 12] };
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const lat = searchParams.get('lat');
    const lon = searchParams.get('lon');

    if (!lat || !lon) {
      return NextResponse.json({ error: 'lat and lon required' }, { status: 400 });
    }

    const weatherKey = process.env.OPENWEATHER_API_KEY;
    const tmdbKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;

    if (!weatherKey || !tmdbKey) {
      return NextResponse.json({ error: 'not configured' }, { status: 503 });
    }

    // Fetch weather
    const weatherRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${weatherKey}&units=metric`,
    );
    if (!weatherRes.ok) {
      return NextResponse.json({ error: 'weather fetch failed' }, { status: 502 });
    }
    const weather = (await weatherRes.json()) as {
      name: string;
      weather: { main: string; icon: string }[];
      main: { temp: number };
      sys: { sunrise: number; sunset: number };
      dt: number;
    };

    const weatherMain = weather.weather[0]?.main ?? 'Clear';
    const icon = weather.weather[0]?.icon ?? '01d';
    const temp = Math.round(weather.main.temp);
    const isNight = weather.dt < weather.sys.sunrise || weather.dt > weather.sys.sunset;

    const mood = getMoodMapping(weatherMain, temp, isNight);

    // Fetch movies from TMDB discover
    const tmdbRes = await fetch(
      `https://api.themoviedb.org/3/discover/movie?api_key=${tmdbKey}&with_genres=${mood.genreIds.join(',')}&vote_average.gte=6.5&sort_by=popularity.desc&page=1`,
    );
    const tmdbData = (await tmdbRes.json()) as { results: TMDBMovie[] };

    const results = tmdbData.results
      .filter((m) => m.poster_path)
      .slice(0, 6);

    return NextResponse.json({
      city: weather.name,
      weather: weatherMain,
      icon,
      temp,
      moodText: mood.text,
      results,
    } satisfies WeatherMoodResponse);
  } catch (err) {
    console.error('Weather-mood error:', err);
    return NextResponse.json({ error: 'internal error' }, { status: 500 });
  }
}
```

**Step 2: Add OPENWEATHER_API_KEY to .env.local**

Add to `.env.local` (DO NOT commit):
```
OPENWEATHER_API_KEY=your_key_here
```

Get a free key from https://openweathermap.org/api (Current Weather, free tier, 1000 calls/day).

**Step 3: Verify**

Run: `npm run check`
Expected: PASS

**Step 4: Commit**

```bash
git add src/app/api/weather-mood/route.ts
git commit -m "feat: add weather-mood API route with OpenWeatherMap + TMDB discover"
```

---

## Task 2: Create the WeatherMood Client Component

Client component that handles geolocation (with IP fallback), fetches the API, and renders the card.

**Files:**
- Create: `src/components/features/WeatherMood.tsx`

**Step 1: Create the component**

Create `src/components/features/WeatherMood.tsx`:

```tsx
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
  Thunderstorm: '⛈',
  Drizzle: '🌧',
  Rain: '🌧',
  Snow: '❄️',
  Mist: '🌫',
  Fog: '🌫',
  Haze: '🌫',
  Clear: '☀️',
  Clouds: '☁️',
};

function getWeatherEmoji(weather: string, icon: string): string {
  // Night clear → moon
  if (weather === 'Clear' && icon.endsWith('n')) return '🌙';
  return WEATHER_EMOJI[weather] ?? '🌤';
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
        // Permission denied or error — fall back to IP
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
          <span className="weather-mood-temp">{data.temp}°C</span>
        </div>
        <button
          className="weather-mood-dismiss"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss weather suggestions"
        >
          ✕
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
```

**Step 2: Verify**

Run: `npm run check`
Expected: PASS

**Step 3: Commit**

```bash
git add src/components/features/WeatherMood.tsx
git commit -m "feat: add WeatherMood client component with geolocation + IP fallback"
```

---

## Task 3: Add WeatherMood to Home Page

Insert the WeatherMood component into the home page, inside the `<main>` content area above the first MediaGrid.

**Files:**
- Modify: `src/app/page.tsx`

**Step 1: Add import and render**

In `src/app/page.tsx`, add import at top:

```typescript
import WeatherMood from '@/components/features/WeatherMood';
```

Find:

```tsx
      <div className="main-div">
        {upcoming.results.length > 0 && (
```

Replace with:

```tsx
      <div className="main-div">
        <WeatherMood />
        {upcoming.results.length > 0 && (
```

**Step 2: Verify**

Run: `npm run check`
Expected: PASS

**Step 3: Commit**

```bash
git add src/app/page.tsx
git commit -m "feat: add weather-mood card to home page"
```

---

## Task 4: Add Weather-Mood CSS Styles

Style the weather card to match the dark cinematic aesthetic.

**Files:**
- Modify: `src/app/globals.css` (append)

**Step 1: Append styles**

Append to `src/app/globals.css`:

```css
/* ===== Weather Mood ===== */
.weather-mood {
  padding: 20px 0;
  margin-bottom: 8px;
}

.weather-mood-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  padding: 0 4px;
}

.weather-mood-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.weather-mood-emoji {
  font-size: 1.4rem;
}

.weather-mood-city {
  font-weight: 600;
  font-size: 0.95rem;
}

.weather-mood-temp {
  color: rgba(255, 255, 255, 0.5);
  font-size: 0.85rem;
}

.weather-mood-dismiss {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.3);
  font-size: 1rem;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: color 0.2s;
}

@media (hover: hover) {
  .weather-mood-dismiss:hover {
    color: rgba(255, 255, 255, 0.7);
  }
}

.weather-mood-text {
  color: rgba(255, 255, 255, 0.6);
  font-size: 0.9rem;
  font-style: italic;
  margin-bottom: 16px;
  padding: 0 4px;
}
```

**Step 2: Verify**

Run: `npm run check`
Expected: PASS

**Step 3: Commit**

```bash
git add src/app/globals.css
git commit -m "style: add weather-mood card styles"
```

---

## Task 5: Final Verification

**Step 1: Full build check**

Run: `npm run check:full`
Expected: PASS

**Step 2: Visual verification**

Open the app:
- Home page should show weather card above "Upcoming Movies"
- Allow geolocation → should show your city, temp, mood text, 6 movie posters
- Deny geolocation → should fall back to IP-based location (may show a nearby city)
- Click X → card disappears for the session
- Reload → card reappears (dismiss is session-only)

**Step 3: Create feature documentation**

Create `docs/2026-03-18-weather-mood.md`.

**Step 4: Update memory**

Update `memory/MEMORY.md` and `memory/project_features_state.md`.

**Step 5: Commit docs**

```bash
git add docs/ src/
git commit -m "docs: add weather-mood feature documentation"
```
