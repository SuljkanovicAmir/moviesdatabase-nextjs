# Weather-Mood Movie Engine — Design Document

**Date:** 2026-03-18
**Goal:** A "Weather Pick" card on the home page that uses real-time weather to suggest mood-matched movies.

---

## Overview

Home page shows a full-width weather card with 6 movie suggestions based on current weather conditions. Uses browser geolocation (preferred) with IP-based fallback (ip-api.com) so the card always appears for everyone.

## Geolocation Flow

```
User opens home
→ Try navigator.geolocation.getCurrentPosition()
→ If granted: use exact lat/lon
→ If denied/timeout: fetch http://ip-api.com/json → approximate lat/lon + city
→ Call /api/weather-mood?lat=X&lon=Y
→ Render card with results
```

- ip-api.com: free, no key, 45 req/min, returns lat/lon/city/country
- Card always shows regardless of permission choice

## Weather → Mood Mapping

| Weather Condition | Mood Text | TMDB Genre IDs |
|-------------------|-----------|----------------|
| Rain/Drizzle | "Rainy night — time for something cozy" | 18 (Drama), 10749 (Romance), 16 (Animation) |
| Thunderstorm | "Storm outside — perfect for suspense" | 53 (Thriller), 27 (Horror), 9648 (Mystery) |
| Snow | "Snowy evening — grab a blanket" | 10751 (Family), 14 (Fantasy), 12 (Adventure) |
| Clear (day) | "Beautiful day — something uplifting" | 35 (Comedy), 12 (Adventure), 10402 (Music) |
| Clear (night) | "Clear night — dive into something deep" | 80 (Crime), 53 (Thriller), 878 (Sci-Fi) |
| Clouds | "Overcast mood — something atmospheric" | 18 (Drama), 878 (Sci-Fi), 9648 (Mystery) |
| Hot (>30°C) | "Too hot outside — cool off with laughs" | 35 (Comedy), 16 (Animation), 10751 (Family) |
| Cold (<0°C) | "Freezing out — warm up with a good story" | 10749 (Romance), 18 (Drama), 14 (Fantasy) |

Day/night determined by comparing current time to sunrise/sunset from OpenWeatherMap response.

## API Route

`GET /api/weather-mood?lat={lat}&lon={lon}`

1. Fetch OpenWeatherMap: `api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={key}&units=metric`
2. Extract: weather condition, temperature, city name, sunrise/sunset
3. Map to mood + genre IDs using the table above
4. Fetch TMDB: `/discover/movie?with_genres={ids}&vote_average.gte=6.5&sort_by=popularity.desc&page=1`
5. Return first 6 results + weather info + mood text

Response shape:
```typescript
{
  city: string;
  weather: string;       // "Rain", "Clear", etc.
  icon: string;          // OpenWeatherMap icon code e.g. "10d"
  temp: number;
  moodText: string;
  results: TMDBMovie[];  // 6 items
}
```

## Environment Variable

`OPENWEATHER_API_KEY` — server-only. Free tier: 1,000 calls/day.

## UI Component

**WeatherMood** — client component on home page above trending.

- Header row: weather emoji + "City · Mood text" (e.g. "🌧 London · Rainy night — time for something cozy")
- Temperature badge: "12°C"
- 6 movie posters in horizontal scroll (reuse `movie-list` / MediaCard pattern)
- Dismiss button (X) — hides card for the session
- Loading: skeleton shimmer while fetching
- Error/fail: card silently hidden (no error message)

## Weather Icon Mapping

Map OpenWeatherMap condition codes to emoji (client-side):
- Thunderstorm → ⛈
- Drizzle/Rain → 🌧
- Snow → ❄️
- Clear (day) → ☀️
- Clear (night) → 🌙
- Clouds → ☁️
- Mist/Fog → 🌫
- Default → 🌤

## Files

- **Create:** `src/app/api/weather-mood/route.ts` — API route
- **Create:** `src/components/features/WeatherMood.tsx` — client component
- **Modify:** `src/app/page.tsx` — add WeatherMood above trending
- **Modify:** `src/app/globals.css` — weather card styles

## Caching

- API route: no server cache (weather is location-dependent, can't cache generically)
- Client: component fetches once on mount, stores in state. No re-fetch unless page reload.
- OpenWeatherMap data is ~10 min fresh anyway.
