# AI Mood Discovery — Design

**Date:** 2026-03-15
**Status:** Approved

## Overview

Add a "✨ Mood" button to the header. User types a natural language vibe (e.g. "slow burn thriller in the rain"), Gemini Flash parses it into TMDB discover params, and the app navigates to `/mood?q=...` showing matching results.

---

## Architecture

```
Header "✨ Mood" button
  → opens mood input overlay (inline in Header.tsx)
  → user types vibe, hits Enter / clicks submit
  → navigate to /mood?q=<encoded-prompt>
    → /mood/page.tsx re-calls POST /api/mood with q param
    → /api/mood calls Gemini Flash → returns structured TMDB params
    → page fetches TMDB /discover with params
    → renders MediaGrid with results
```

---

## Files

| File | Change |
|---|---|
| `src/components/layout/Header.tsx` | Add ✨ Mood button + mood input overlay |
| `src/app/api/mood/route.ts` | New — POST handler, calls Gemini, returns TMDB params |
| `src/app/mood/page.tsx` | New — reads `q` param, fetches results, renders grid |
| `.env.local` | Add `GEMINI_API_KEY` |

---

## API Route: `/api/mood`

**Method:** POST
**Body:** `{ prompt: string }`
**Returns:** `{ genres: number[], decade: string | null, minRating: number, mediaType: "movie" | "tv", sortBy: string }`

### Gemini system prompt

```
You are a movie/TV recommendation assistant. Given a user's mood description, return ONLY a JSON object with these fields:
- genres: array of TMDB genre IDs (movies: 28=Action, 12=Adventure, 16=Animation, 35=Comedy, 80=Crime, 99=Documentary, 18=Drama, 10751=Family, 14=Fantasy, 36=History, 27=Horror, 10402=Music, 9648=Mystery, 10749=Romance, 878=Sci-Fi, 10770=TV Movie, 53=Thriller, 10752=War, 37=Western)
- decade: one of "1950s","1960s","1970s","1980s","1990s","2000s","2010s","2020s" or null
- minRating: number between 0-8 (0 = any)
- mediaType: "movie" or "tv"
- sortBy: one of "popularity.desc", "vote_average.desc", "primary_release_date.desc"
Return only valid JSON, no markdown.
```

### Error handling
- Gemini API error → 500 with `{ error: "AI unavailable" }`
- Malformed JSON from Gemini → fallback to `{ genres: [], minRating: 0, mediaType: "movie", sortBy: "popularity.desc" }`

---

## Header Mood Overlay

- `✨` icon button in header nav, right of the search icon
- Click → input slides in with placeholder: *"Describe a vibe… e.g. slow burn thriller in the rain"*
- Submit (Enter or button) → navigate to `/mood?q=<encodeURIComponent(input)>`
- Escape or click outside → close overlay
- Same glassmorphism style as the rest of the header

---

## `/mood` Page

- Shows user's query as hero text at top: *"Results for: slow burn thriller in the rain"*
- Calls `/api/mood` on mount with the `q` param
- Fetches TMDB `/discover/movie` or `/discover/tv` with returned params
- Renders `MediaGrid` with results (same cards used everywhere)
- Skeleton loading while fetching (existing skeleton pattern)
- "Try another vibe" link → navigates back, reopens mood input with previous query
- If no results → friendly empty state with suggestion to rephrase

---

## Environment

```
GEMINI_API_KEY=<from Google AI Studio — aistudio.google.com>
```

Gemini model: `gemini-1.5-flash` — free tier, 15 RPM, 1M tokens/day.
