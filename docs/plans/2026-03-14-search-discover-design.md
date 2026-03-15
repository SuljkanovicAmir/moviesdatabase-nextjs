# Search, Genre Filtering & Discover — Design

**Date:** 2026-03-14
**Status:** Approved

## Overview

Three interconnected features:
1. Inline header search with dropdown
2. Genre filter chips on Movies and TV pages + new sections (Now Playing, Airing Today)
3. New `/discover` page with full filtering + new nav item

---

## Feature 1: Inline Header Search

### Behavior
- Search icon in header → click → input expands inline, auto-focuses
- Typing triggers debounced `searchMulti` (existing function, 300ms delay)
- Floating dropdown below header shows up to 8 results: poster thumbnail + title + year + "Movie"/"TV" badge
- Click result → navigate to `/movie/{id}` or `/tv/{id}`, close dropdown
- Press Escape or click outside → collapse back to icon
- Press Enter → navigate to existing `/search` page for full results
- Mobile → clicking icon opens a full-screen overlay with same input/results

### Changes
- `src/components/layout/Header.tsx` — add inline search state + dropdown UI
- No new pages or routes needed

---

## Feature 2: Genre Chips on Movies & TV Pages

### Movies page (`/movies`)
- Genre chips row at top (Action, Comedy, Horror, Drama, Thriller, Sci-Fi, Animation, Romance)
- No genre selected → show Popular / Top Rated / Upcoming / **Now Playing** (new section)
- Genre selected → single results grid via `/discover/movie?with_genres={id}&sort_by=popularity.desc`
- Page becomes `'use client'` to hold selected genre state
- New TMDB function: `getNowPlayingMovies()` → `/movie/now_playing`

### TV page (`/tv`)
- Same chip pattern
- No genre selected → show Trending / Popular / Top Rated / On Air / **Airing Today** (new section)
- Genre selected → single results grid via `/discover/tv?with_genres={id}&sort_by=popularity.desc`
- New TMDB function: `getAiringTodayShows()` → `/tv/airing_today`

### New TMDB functions needed
- `getNowPlayingMovies()` → `/movie/now_playing`
- `getAiringTodayShows()` → `/tv/airing_today`
- `discoverMovies(params)` → `/discover/movie` with query params
- `discoverShows(params)` → `/discover/tv` with query params
- `getMovieGenres()` → `/genre/movie/list`
- `getTVGenres()` → `/genre/tv/list`

### Genre chip data
Genres are fetched once from TMDB and rendered as chips. Selecting a chip is local state — no URL params needed for this simple version.

---

## Feature 3: Discover Page

### Route
`/discover` — new page, new nav item "Discover" added between "TV Shows" and "Feed" in Header.

### Layout
- **Desktop:** filters sidebar (left, ~240px) + results grid (right)
- **Mobile:** filters in a collapsible drawer toggled by a "Filters" button

### Filter controls
| Filter | Options |
|--------|---------|
| Media type | Movies / TV (toggle) |
| Genre | Multi-select chips (from TMDB genre list) |
| Decade | All / 2020s / 2010s / 2000s / 90s / 80s / Classic (pre-1980) |
| Min rating | Any / 6+ / 7+ / 8+ |
| Sort by | Popularity / Rating / Release Date / Revenue |

### Results
- Grid layout using existing `MediaCard` component
- "Load More" button to fetch next page (TMDB paginated responses)
- Initial load: page 1, 20 results
- Each "Load More" appends next page

### Data flow
1. User adjusts filters → local state updates
2. On filter change, reset to page 1 and fetch `/discover/movie` or `/discover/tv` with params
3. Decade → maps to `primary_release_date.gte` / `primary_release_date.lte` (movies) or `first_air_date.gte` / `first_air_date.lte` (TV)
4. Min rating → `vote_average.gte`
5. Sort → `sort_by` param

---

## Files to Create
- `src/app/discover/page.tsx` — Discover page (client component)

## Files to Modify
- `src/lib/tmdb/client.ts` — add 6 new functions
- `src/components/layout/Header.tsx` — inline search + Discover nav link
- `src/app/movies/page.tsx` — genre chips + Now Playing, convert to client component
- `src/app/tv/page.tsx` — genre chips + Airing Today, convert to client component

## Files Unchanged
- `src/app/page.tsx` (home) — no changes
- `src/app/search/page.tsx` — kept as full-results fallback
- `src/components/media/MediaGrid.tsx` — used as-is
- `src/components/media/MediaCard.tsx` — used as-is
