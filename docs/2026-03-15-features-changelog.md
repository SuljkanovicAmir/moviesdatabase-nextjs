# Cineboxd — Features & Changes Changelog

**Date:** 2026-03-15
**Branch:** `main`

---

## Summary

Six major feature areas implemented since the V2 rewrite merged into `main`. All features use the existing CSS-only styling system (no Tailwind), plain CSS modals, and follow the dark cinematic aesthetic.

---

## 1. Watch Providers (Movie & TV Detail Pages)

**Route:** `/movie/[id]`, `/tv/[id]`
**Component:** `src/components/features/WatchProviders.tsx`

- Fetches streaming, rent, and buy availability from TMDB `/watch/providers` endpoint (US region default)
- Deduplicates providers across stream/rent/buy categories
- Shows up to 4 providers by default with "Show more / Show less" toggle
- Renders provider logos via `IMG_SMALL` + `logo_path`
- Server-side fetch in detail page RSC; passes `providers` prop to client component

**New TMDB function:** `getWatchProviders(mediaType, id, region = 'US')` in `src/lib/tmdb/client.ts`

**New types:** `TMDBProvider`, `TMDBWatchProviders` in `src/types/tmdb.ts`

---

## 2. Episode Tracker (TV Detail Pages)

**Route:** `/tv/[id]`
**Component:** `src/components/features/EpisodeTracker.tsx`

- Full episode-level progress tracker for TV shows
- Fetches season details (episode list) from TMDB on demand
- Checked episodes are persisted to Firestore `tv_progress` collection
- Season completion auto-derived when all episodes in a season are checked
- Accordion-style UI: click a season header to expand/collapse episode list
- Each episode shows: still image, episode number, title, air date, runtime, overview

**New Firestore collection:** `tv_progress`
- Doc ID: `{uid}_{showId}`
- Schema: `{ uid, showId, watched: { [seasonEp]: boolean } }`
  (key format: `"S1E3"`)

**New Firebase functions** (`src/lib/firebase/tvProgress.ts`):
- `getTVProgress(uid, showId)`
- `markEpisodeWatched(uid, showId, seasonEp, watched)`

**New TMDB function:** `getSeasonDetails(showId, seasonNumber)` in `src/lib/tmdb/client.ts`

**New types:** `TMDBEpisode`, `TMDBSeason` in `src/types/tmdb.ts`

---

## 3. Inline Header Search + Discover Nav

**Component:** `src/components/layout/Header.tsx`

### Inline Search
- Search icon in header → click → input expands inline and auto-focuses
- Debounced `searchMulti` call (300ms delay), shows up to 8 results in floating dropdown
- Each result: poster thumbnail + title + year + Movie/TV badge
- Click → navigate to `/movie/{id}` or `/tv/{id}`, close dropdown
- Escape or outside click → collapse back to icon
- Enter → navigate to `/search` for full results
- **Mobile:** clicking icon opens full-screen overlay with same input/results

### Discover Nav Link
- "Discover" nav item added between "TV Shows" and "Feed" in desktop header
- Same item in mobile bottom nav

---

## 4. Genre Chips + New Sections (Movies & TV Pages)

### Movies Page (`/movies`)
- Genre chips row at top (Action, Comedy, Horror, Drama, Thriller, Sci-Fi, Animation, Romance)
- Genres fetched from TMDB `getMovieGenres()`, chips are client-side state
- No genre selected → shows all sections: Popular / Top Rated / Upcoming / **Now Playing**
- Genre selected → single results grid via `discoverMovies({ with_genres: id })`
- Page converted to `'use client'` to hold genre state
- Skeleton loading per-section instead of global spinner

### TV Page (`/tv`)
- Same chip pattern with TV genres
- No genre selected → Trending / Popular / Top Rated / On Air / **Airing Today**
- Genre selected → `discoverShows({ with_genres: id })`

**New TMDB functions:**
- `getNowPlayingMovies()` → `/movie/now_playing`
- `getAiringTodayShows()` → `/tv/airing_today`
- `discoverMovies(params)` → `/discover/movie`
- `discoverShows(params)` → `/discover/tv`
- `getMovieGenres()` → `/genre/movie/list`
- `getTVGenres()` → `/genre/tv/list`

---

## 5. Discover Page

**Route:** `/discover`
**File:** `src/app/discover/page.tsx`

Full filter discovery page — client component with sidebar (desktop) / collapsible drawer (mobile).

### Filters
| Filter | Options |
|--------|---------|
| Media type | Movies / TV (toggle) |
| Genre | Multi-select chips (from TMDB genre list) |
| Decade | All / 2020s / 2010s / 2000s / 90s / 80s / Classic |
| Min rating | Any / 6+ / 7+ / 8+ |
| Sort by | Popularity / Rating / Release Date / Revenue |

- Results grid using existing `MediaCard` component
- "Load More" button for TMDB pagination
- Skeleton loading during fetch
- Filter state is local (no URL params in this version)

---

## 6. Design System Updates

### Font System
- Switched from Inter to **DM Sans** (body) + **DM Serif Display** (hero/display) via `next/font/google`
- CSS variables: `--font-dm-sans`, `--font-dm-serif`

### Liquid Glass Material System
New `.glass` CSS class for elevated UI elements:
```css
--glass-bg:     rgba(255, 255, 255, 0.05)
--glass-border: rgba(255, 255, 255, 0.10)
--glass-blur:   blur(20px) saturate(180%)
--glass-sheen:  inset 0 1px 0 rgba(255, 255, 255, 0.12)
--glass-shadow: 0 4px 24px rgba(0, 0, 0, 0.4)
```
Applied to: score cards, watch provider chips, modal boxes, bottom nav, info blocks.
NOT applied to: poster cards (opaque is intentional), page backgrounds.

### Skeleton Loading System
- Replaced spinner with per-section skeleton cards (`src/components/shared/Loading.tsx`)
- Skeleton uses `--skeleton-base` / `--skeleton-highlight` CSS tokens
- Shimmer animation via `@keyframes shimmer`
- Per-call error handling: each section shows its own error state, not a global one

### Bottom Navigation (`src/components/layout/BottomNav.tsx`)
- Mobile-only bottom nav bar (hidden on desktop)
- Links: Home, Movies, TV, Discover, Feed
- Glassmorphism background matching header style

---

## Additional Components (New Files)

| Component | Path | Purpose |
|-----------|------|---------|
| `ScoresPanel` | `src/components/features/ScoresPanel.tsx` | IMDb / RT / Metacritic scores via OMDb API |
| `TrailerButton` | `src/components/features/TrailerButton.tsx` | Trailer playback button |
| `CollectionTracker` | `src/components/features/CollectionTracker.tsx` | Movie collection membership display |
| `BottomNav` | `src/components/layout/BottomNav.tsx` | Mobile bottom navigation |

---

## OMDb API Integration

**New lib:** `src/lib/omdb/client.ts`
- Fetches IMDb rating, Rotten Tomatoes %, Metacritic score by IMDb ID
- Used by `ScoresPanel` on detail pages
- Env var: `NEXT_PUBLIC_OMDB_API_KEY` (add to `.env.local`)

---

## Requirements / Constraints

- All CSS in `src/app/globals.css` — no Tailwind utility classes
- All new components follow existing `.glass` / `.btn-primary` / `.btn-ghost` class patterns
- TMDB image base URLs: `IMG_SMALL` (w185), `IMG_BASE` (w500), `IMG_LARGE` (w780) from `src/lib/tmdb/client.ts`
- Firebase `tv_progress` collection added — no schema migrations needed (Firestore is schemaless)
- Skeleton shimmer color must use CSS token (`--skeleton-base`) — never hardcode hex
- Mobile bottom nav is always present; main content has `padding-bottom: 62px`
- Genre chips are client-state only — no URL params, no SSR needed for genre filter
- Discover page filters are client-state only — future: add URL params for shareable links

---

## File Tree (New / Modified)

```
src/
├── app/
│   ├── discover/page.tsx          NEW — discover page with full filters
│   ├── movies/page.tsx            MODIFIED — genre chips, Now Playing, skeleton, client
│   ├── tv/page.tsx                MODIFIED — genre chips, Airing Today, skeleton, client
│   ├── movie/[id]/page.tsx        MODIFIED — WatchProviders, ScoresPanel, TrailerButton
│   ├── tv/[id]/page.tsx           MODIFIED — WatchProviders, EpisodeTracker, ScoresPanel
│   └── globals.css                MODIFIED — glass system, skeleton, genre chips, discover styles
├── components/
│   ├── features/
│   │   ├── WatchProviders.tsx     NEW
│   │   ├── EpisodeTracker.tsx     NEW
│   │   ├── ScoresPanel.tsx        NEW
│   │   ├── TrailerButton.tsx      NEW
│   │   └── CollectionTracker.tsx  NEW
│   └── layout/
│       ├── Header.tsx             MODIFIED — inline search, discover link
│       └── BottomNav.tsx          NEW
├── lib/
│   ├── tmdb/client.ts             MODIFIED — 8 new functions
│   └── omdb/client.ts             NEW
└── types/
    └── tmdb.ts                    MODIFIED — TMDBProvider, TMDBWatchProviders, TMDBEpisode, TMDBSeason
```
