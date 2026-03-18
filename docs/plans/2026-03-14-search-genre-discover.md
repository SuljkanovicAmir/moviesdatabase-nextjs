# Search, Genre Filtering & Discover — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add inline header search with dropdown, genre filter chips to Movies/TV pages with new sections (Now Playing, Airing Today), and a new `/discover` page with full filtering.

**Architecture:** All new features are client components fetching directly from TMDB. Genre data fetched once on mount and held in local state. Discover page uses URL-agnostic local state with a Load More pagination pattern. Header search uses a debounced dropdown overlay with mobile full-screen fallback.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, existing TMDB client (`src/lib/tmdb/client.ts`), existing `useDebounce` hook, existing `MediaCard` + `MediaGrid` components, custom CSS in `src/app/globals.css`.

---

## Task 1: Extend TMDB Types and Client

**Files:**
- Modify: `src/types/tmdb.ts`
- Modify: `src/lib/tmdb/client.ts`

**Step 1: Add missing fields to `TMDBSearchResult` and add genre type**

In `src/types/tmdb.ts`, update `TMDBSearchResult` to include year fields, and add a `TMDBGenre` type:

```typescript
// Add after existing imports at top of file — no new imports needed

export interface TMDBGenre {
  id: number;
  name: string;
}

// Update existing TMDBSearchResult:
export interface TMDBSearchResult {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  media_type: 'movie' | 'tv' | 'person';
  release_date?: string;       // add this
  first_air_date?: string;     // add this
}
```

**Step 2: Add six new functions to TMDB client**

In `src/lib/tmdb/client.ts`, append after the existing `searchMulti` function:

```typescript
// --- New functions below ---

export const getNowPlayingMovies = () =>
  tmdb<{ results: TMDBMovie[] }>('/movie/now_playing');

export const getAiringTodayShows = () =>
  tmdb<{ results: TMDBShow[] }>('/tv/airing_today');

export const getMovieGenres = () =>
  tmdb<{ genres: { id: number; name: string }[] }>('/genre/movie/list');

export const getTVGenres = () =>
  tmdb<{ genres: { id: number; name: string }[] }>('/genre/tv/list');

export interface DiscoverParams {
  genreIds?: number[];
  decade?: string;      // '2020s' | '2010s' | '2000s' | '90s' | '80s' | 'classic' | ''
  minRating?: number;   // 0 | 6 | 7 | 8
  sortBy?: string;      // 'popularity.desc' | 'vote_average.desc' | 'primary_release_date.desc' | 'revenue.desc'
  page?: number;
}

function buildDiscoverParams(params: DiscoverParams): string {
  const p = new URLSearchParams();
  if (params.genreIds?.length) p.set('with_genres', params.genreIds.join(','));
  if (params.minRating) p.set('vote_average.gte', String(params.minRating));
  p.set('sort_by', params.sortBy ?? 'popularity.desc');
  p.set('page', String(params.page ?? 1));
  if (params.decade) {
    const decadeMap: Record<string, [string, string]> = {
      '2020s': ['2020-01-01', '2029-12-31'],
      '2010s': ['2010-01-01', '2019-12-31'],
      '2000s': ['2000-01-01', '2009-12-31'],
      '90s':   ['1990-01-01', '1999-12-31'],
      '80s':   ['1980-01-01', '1989-12-31'],
      'classic': ['1900-01-01', '1979-12-31'],
    };
    const [gte, lte] = decadeMap[params.decade] ?? ['', ''];
    if (gte) p.set('primary_release_date.gte', gte);
    if (lte) p.set('primary_release_date.lte', lte);
  }
  return p.toString();
}

export const discoverMovies = (params: DiscoverParams) =>
  tmdb<{ results: TMDBMovie[]; total_pages: number }>(
    `/discover/movie?${buildDiscoverParams(params)}`
  );

export const discoverShows = (params: DiscoverParams) => {
  // TV uses different date fields — patch the params string
  const raw = buildDiscoverParams(params);
  const fixed = raw
    .replace('primary_release_date.gte', 'first_air_date.gte')
    .replace('primary_release_date.lte', 'first_air_date.lte');
  return tmdb<{ results: TMDBShow[]; total_pages: number }>(`/discover/tv?${fixed}`);
};
```

Note: The existing `tmdb()` helper appends `?api_key=KEY` — but our new functions already build their own query string. We need to update the `tmdb` helper to handle paths that already contain a `?`. Check `src/lib/tmdb/client.ts` line 20:

```typescript
// Current:
const res = await fetch(`${BASE}${path}?api_key=${KEY}`, ...);

// Change to:
const sep = path.includes('?') ? '&' : '?';
const res = await fetch(`${BASE}${path}${sep}api_key=${KEY}`, ...);
```

**Step 3: Run type check**

```bash
npm run check
```

Expected: no errors. Fix any type errors before continuing.

**Step 4: Commit**

```bash
git add src/types/tmdb.ts src/lib/tmdb/client.ts
git commit -m "feat: add discover, genre, now-playing, airing-today TMDB functions"
```

---

## Task 2: Inline Header Search

**Files:**
- Modify: `src/components/layout/Header.tsx`
- Modify: `src/app/globals.css`

**Step 1: Add search state + logic to Header.tsx**

The Header is already `'use client'`. Add the following imports at the top of `src/components/layout/Header.tsx`:

```typescript
import { useRef } from 'react';
import { searchMulti } from '@/lib/tmdb/client';
import { useDebounce } from '@/hooks/useDebounce';
import type { TMDBSearchResult } from '@/types/tmdb';
import { IMG_SMALL } from '@/lib/tmdb/client';
```

Add this state inside the `Header` component (after the existing state declarations):

```typescript
const [searchOpen, setSearchOpen] = useState(false);
const [searchQuery, setSearchQuery] = useState('');
const [searchResults, setSearchResults] = useState<TMDBSearchResult[]>([]);
const [searchLoading, setSearchLoading] = useState(false);
const searchRef = useRef<HTMLDivElement>(null);
const inputRef = useRef<HTMLInputElement>(null);
const debouncedSearch = useDebounce(searchQuery, 300);
```

Add these two effects inside the component (after existing effects):

```typescript
// Focus input when opened
useEffect(() => {
  if (searchOpen) inputRef.current?.focus();
  else { setSearchQuery(''); setSearchResults([]); }
}, [searchOpen]);

// Fetch results on debounced query
useEffect(() => {
  if (!debouncedSearch.trim()) { setSearchResults([]); return; }
  setSearchLoading(true);
  searchMulti(debouncedSearch)
    .then((r) => setSearchResults(r.slice(0, 8)))
    .catch(() => setSearchResults([]))
    .finally(() => setSearchLoading(false));
}, [debouncedSearch]);

// Close on click outside
useEffect(() => {
  const handler = (e: MouseEvent) => {
    if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
      setSearchOpen(false);
    }
  };
  if (searchOpen) document.addEventListener('mousedown', handler);
  return () => document.removeEventListener('mousedown', handler);
}, [searchOpen]);

// Close on Escape
useEffect(() => {
  const handler = (e: KeyboardEvent) => {
    if (e.key === 'Escape') setSearchOpen(false);
  };
  document.addEventListener('keydown', handler);
  return () => document.removeEventListener('keydown', handler);
}, []);
```

**Step 2: Replace the search icon `<li>` in the JSX**

Find this block in the JSX:
```tsx
<li>
  <Link href="/search" className="search">
    <Image
      className="search-img"
      priority
      src="/search.svg"
      alt="Search"
      width={22}
      height={22}
    />
  </Link>
</li>
```

Replace with:
```tsx
<li className="header-search-wrap" ref={searchRef}>
  {searchOpen ? (
    <div className="header-search-active">
      <input
        ref={inputRef}
        className="header-search-input"
        type="text"
        placeholder="Search movies & TV..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && searchQuery.trim()) {
            router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
            setSearchOpen(false);
          }
        }}
      />
      <button className="header-search-close" onClick={() => setSearchOpen(false)} aria-label="Close search">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </button>
      {(searchResults.length > 0 || searchLoading) && (
        <div className="header-search-dropdown">
          {searchLoading && <div className="header-search-loading">Searching...</div>}
          {searchResults.map((item) => {
            const isMovie = item.media_type === 'movie' || !!item.title;
            const href = `/${isMovie ? 'movie' : 'tv'}/${item.id}`;
            const title = item.title ?? item.name ?? '';
            const year = (item.release_date ?? item.first_air_date ?? '').slice(0, 4);
            return (
              <Link
                key={item.id}
                href={href}
                className="header-search-result"
                onClick={() => setSearchOpen(false)}
              >
                <Image
                  src={item.poster_path ? IMG_SMALL + item.poster_path : '/blank.png'}
                  alt={title}
                  width={32}
                  height={48}
                  className="header-search-result-poster"
                />
                <div className="header-search-result-info">
                  <span className="header-search-result-title">{title}</span>
                  <span className="header-search-result-meta">
                    {year && <span>{year}</span>}
                    <span className="header-search-result-type">{isMovie ? 'Movie' : 'TV'}</span>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  ) : (
    <button className="search header-search-btn" onClick={() => setSearchOpen(true)} aria-label="Open search">
      <Image className="search-img" priority src="/search.svg" alt="Search" width={22} height={22} />
    </button>
  )}
</li>
```

**Step 3: Add "Discover" nav link to Header**

Find the TV Shows nav link:
```tsx
<li className="nav-link">
  <Link href="/tv">TV Shows</Link>
</li>
```

After it, add:
```tsx
<li className="nav-link">
  <Link href="/discover">Discover</Link>
</li>
```

**Step 4: Add CSS to `src/app/globals.css`** (append at end of file)

```css
/* ─── Inline Header Search ─────────────────────────────────── */

.header-search-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.header-search-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  color: var(--text-primary);
}

.header-search-active {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-search-input {
  background: var(--bg-elevated);
  border: 1px solid var(--glass-border);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: 0.875rem;
  padding: 6px 12px;
  width: 260px;
  outline: none;
  transition: border-color 0.2s;
}

.header-search-input:focus {
  border-color: var(--accent);
}

.header-search-close {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  padding: 4px;
}

.header-search-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 340px;
  background: var(--bg-elevated);
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  overflow: hidden;
  z-index: 200;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.6);
}

.header-search-loading {
  padding: 12px 16px;
  color: var(--text-secondary);
  font-size: 0.8rem;
}

.header-search-result {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  transition: background 0.15s;
  border-bottom: 1px solid var(--border);
}

.header-search-result:last-child {
  border-bottom: none;
}

.header-search-result:hover {
  background: var(--glass-bg);
}

.header-search-result-poster {
  border-radius: 4px;
  object-fit: cover;
  flex-shrink: 0;
}

.header-search-result-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.header-search-result-title {
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.header-search-result-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.header-search-result-type {
  background: var(--glass-bg);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 1px 5px;
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* Mobile: full-screen overlay for search */
@media (max-width: 768px) {
  .header-search-active {
    position: fixed;
    inset: 0;
    z-index: 300;
    background: var(--bg-base);
    padding: 16px;
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .header-search-input {
    width: 100%;
    font-size: 1rem;
    padding: 10px 14px;
  }

  .header-search-dropdown {
    position: static;
    width: 100%;
    max-height: calc(100vh - 100px);
    overflow-y: auto;
    border-radius: 8px;
  }

  .header-search-close {
    align-self: flex-end;
  }
}
```

**Step 5: Run type check**

```bash
npm run check
```

Fix any errors. Common issues: missing imports in Header.tsx (`useRef`, `IMG_SMALL`).

**Step 6: Commit**

```bash
git add src/components/layout/Header.tsx src/app/globals.css
git commit -m "feat: inline header search with dropdown and mobile overlay"
```

---

## Task 3: Movies Page with Genre Chips + Now Playing

**Files:**
- Modify: `src/app/movies/page.tsx`

**Step 1: Rewrite movies/page.tsx as a client component**

Replace the entire file with:

```tsx
'use client';

import { useState, useEffect } from 'react';
import MediaGrid from '@/components/media/MediaGrid';
import MediaCard from '@/components/media/MediaCard';
import {
  getPopularMovies,
  getTopRatedMovies,
  getUpcomingMovies,
  getNowPlayingMovies,
  getMovieGenres,
  discoverMovies,
} from '@/lib/tmdb/client';
import type { TMDBMovie } from '@/types/tmdb';

interface Genre { id: number; name: string; }

export default function MoviesPage() {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<Genre | null>(null);
  const [popular, setPopular] = useState<TMDBMovie[]>([]);
  const [topRated, setTopRated] = useState<TMDBMovie[]>([]);
  const [upcoming, setUpcoming] = useState<TMDBMovie[]>([]);
  const [nowPlaying, setNowPlaying] = useState<TMDBMovie[]>([]);
  const [filtered, setFiltered] = useState<TMDBMovie[]>([]);
  const [filterLoading, setFilterLoading] = useState(false);

  // Load genres + default lists on mount
  useEffect(() => {
    void Promise.all([
      getMovieGenres(),
      getPopularMovies(),
      getTopRatedMovies(),
      getUpcomingMovies(),
      getNowPlayingMovies(),
    ]).then(([g, pop, top, up, now]) => {
      setGenres(g.genres);
      setPopular(pop.results);
      setTopRated(top.results);
      setUpcoming(up.results);
      setNowPlaying(now.results);
    }).catch(() => {});
  }, []);

  // Fetch discover results when genre changes
  useEffect(() => {
    if (!selectedGenre) return;
    setFilterLoading(true);
    discoverMovies({ genreIds: [selectedGenre.id], sortBy: 'popularity.desc' })
      .then((r) => setFiltered(r.results))
      .catch(() => setFiltered([]))
      .finally(() => setFilterLoading(false));
  }, [selectedGenre]);

  return (
    <div className="listing-page">
      {/* Genre chips */}
      <div className="genre-chips-wrap">
        <div className="genre-chips">
          <button
            className={`genre-chip${!selectedGenre ? ' active' : ''}`}
            onClick={() => setSelectedGenre(null)}
          >
            All
          </button>
          {genres.map((g) => (
            <button
              key={g.id}
              className={`genre-chip${selectedGenre?.id === g.id ? ' active' : ''}`}
              onClick={() => setSelectedGenre(g)}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      {selectedGenre ? (
        /* Filtered results grid */
        <div className="filtered-section">
          <p className="section-title">{selectedGenre.name} Movies</p>
          {filterLoading ? (
            <p className="filter-loading">Loading...</p>
          ) : (
            <div className="media-filtered-grid">
              {filtered.map((item) => (
                <MediaCard
                  key={item.id}
                  id={item.id}
                  title={item.title}
                  posterPath={item.poster_path}
                  mediaType="movie"
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Default lists */
        <>
          <MediaGrid title="Now Playing" items={nowPlaying} mediaType="movie" />
          <MediaGrid title="Popular" items={popular} mediaType="movie" />
          <MediaGrid title="Top Rated" items={topRated} mediaType="movie" />
          <MediaGrid title="Upcoming" items={upcoming} mediaType="movie" />
        </>
      )}
    </div>
  );
}
```

**Step 2: Add genre chips + filtered grid CSS to globals.css** (append at end of file)

```css
/* ─── Genre Chips ───────────────────────────────────────────── */

.genre-chips-wrap {
  padding: 0 16px;
  margin-bottom: 8px;
  overflow: hidden;
}

.genre-chips {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 8px;
  scrollbar-width: none;
}

.genre-chips::-webkit-scrollbar { display: none; }

.genre-chip {
  flex-shrink: 0;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 20px;
  color: var(--text-secondary);
  font-size: 0.8rem;
  padding: 5px 14px;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
}

.genre-chip:hover {
  border-color: var(--glass-border);
  color: var(--text-primary);
}

.genre-chip.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

/* ─── Filtered Grid ─────────────────────────────────────────── */

.filtered-section {
  padding: 0 16px;
}

.filter-loading {
  color: var(--text-secondary);
  padding: 24px 0;
}

.media-filtered-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 12px;
  padding-top: 12px;
}

.media-filtered-grid .movie-div {
  width: 100%;
}

.media-filtered-grid .movie-div .poster {
  width: 100%;
  height: auto;
}
```

**Step 3: Run type check**

```bash
npm run check
```

**Step 4: Commit**

```bash
git add src/app/movies/page.tsx src/app/globals.css
git commit -m "feat: genre chips and Now Playing section on movies page"
```

---

## Task 4: TV Page with Genre Chips + Airing Today

**Files:**
- Modify: `src/app/tv/page.tsx`

**Step 1: Rewrite tv/page.tsx as a client component**

Replace the entire file with:

```tsx
'use client';

import { useState, useEffect } from 'react';
import MediaGrid from '@/components/media/MediaGrid';
import MediaCard from '@/components/media/MediaCard';
import {
  getPopularShows,
  getTopRatedShows,
  getOnAirShows,
  getTrendingShows,
  getAiringTodayShows,
  getTVGenres,
  discoverShows,
} from '@/lib/tmdb/client';
import type { TMDBShow } from '@/types/tmdb';

interface Genre { id: number; name: string; }

export default function TVPage() {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<Genre | null>(null);
  const [trending, setTrending] = useState<TMDBShow[]>([]);
  const [popular, setPopular] = useState<TMDBShow[]>([]);
  const [topRated, setTopRated] = useState<TMDBShow[]>([]);
  const [onAir, setOnAir] = useState<TMDBShow[]>([]);
  const [airingToday, setAiringToday] = useState<TMDBShow[]>([]);
  const [filtered, setFiltered] = useState<TMDBShow[]>([]);
  const [filterLoading, setFilterLoading] = useState(false);

  useEffect(() => {
    void Promise.all([
      getTVGenres(),
      getTrendingShows(),
      getPopularShows(),
      getTopRatedShows(),
      getOnAirShows(),
      getAiringTodayShows(),
    ]).then(([g, trend, pop, top, air, today]) => {
      setGenres(g.genres);
      setTrending(trend.results);
      setPopular(pop.results);
      setTopRated(top.results);
      setOnAir(air.results.filter((s) => s.poster_path));
      setAiringToday(today.results.filter((s) => s.poster_path));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedGenre) return;
    setFilterLoading(true);
    discoverShows({ genreIds: [selectedGenre.id], sortBy: 'popularity.desc' })
      .then((r) => setFiltered(r.results))
      .catch(() => setFiltered([]))
      .finally(() => setFilterLoading(false));
  }, [selectedGenre]);

  return (
    <div className="listing-page">
      <div className="genre-chips-wrap">
        <div className="genre-chips">
          <button
            className={`genre-chip${!selectedGenre ? ' active' : ''}`}
            onClick={() => setSelectedGenre(null)}
          >
            All
          </button>
          {genres.map((g) => (
            <button
              key={g.id}
              className={`genre-chip${selectedGenre?.id === g.id ? ' active' : ''}`}
              onClick={() => setSelectedGenre(g)}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      {selectedGenre ? (
        <div className="filtered-section">
          <p className="section-title">{selectedGenre.name} TV Shows</p>
          {filterLoading ? (
            <p className="filter-loading">Loading...</p>
          ) : (
            <div className="media-filtered-grid">
              {filtered.map((item) => (
                <MediaCard
                  key={item.id}
                  id={item.id}
                  title={item.name}
                  posterPath={item.poster_path}
                  mediaType="tv"
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <MediaGrid title="Trending" items={trending} mediaType="tv" />
          <MediaGrid title="Airing Today" items={airingToday} mediaType="tv" />
          <MediaGrid title="Popular" items={popular} mediaType="tv" />
          <MediaGrid title="Top Rated" items={topRated} mediaType="tv" />
          {onAir.length > 0 && (
            <MediaGrid title="On Air Now" items={onAir} mediaType="tv" />
          )}
        </>
      )}
    </div>
  );
}
```

**Step 2: Run type check**

```bash
npm run check
```

**Step 3: Commit**

```bash
git add src/app/tv/page.tsx
git commit -m "feat: genre chips and Airing Today section on TV page"
```

---

## Task 5: Discover Page

**Files:**
- Create: `src/app/discover/page.tsx`
- Modify: `src/app/globals.css`

**Step 1: Create the Discover page**

Create `src/app/discover/page.tsx`:

```tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import MediaCard from '@/components/media/MediaCard';
import { getMovieGenres, getTVGenres, discoverMovies, discoverShows } from '@/lib/tmdb/client';
import type { TMDBMovie, TMDBShow } from '@/types/tmdb';

interface Genre { id: number; name: string; }

const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Popularity' },
  { value: 'vote_average.desc', label: 'Rating' },
  { value: 'primary_release_date.desc', label: 'Release Date' },
  { value: 'revenue.desc', label: 'Revenue' },
];

const DECADES = ['', '2020s', '2010s', '2000s', '90s', '80s', 'classic'] as const;
const DECADE_LABELS: Record<string, string> = {
  '': 'All',
  '2020s': '2020s',
  '2010s': '2010s',
  '2000s': '2000s',
  '90s': '90s',
  '80s': '80s',
  'classic': 'Classic',
};

const RATINGS = [
  { value: 0, label: 'Any' },
  { value: 6, label: '6+' },
  { value: 7, label: '7+' },
  { value: 8, label: '8+' },
];

export default function DiscoverPage() {
  const [mediaType, setMediaType] = useState<'movie' | 'tv'>('movie');
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);
  const [decade, setDecade] = useState<string>('');
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [results, setResults] = useState<(TMDBMovie | TMDBShow)[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Load genres when media type changes
  useEffect(() => {
    setGenres([]);
    setSelectedGenres([]);
    const fetcher = mediaType === 'movie' ? getMovieGenres : getTVGenres;
    fetcher().then((r) => setGenres(r.genres)).catch(() => {});
  }, [mediaType]);

  // Fetch results — reset to page 1 when filters change
  const fetchResults = useCallback((pg: number, append: boolean) => {
    setLoading(true);
    const fetcher = mediaType === 'movie' ? discoverMovies : discoverShows;
    fetcher({
      genreIds: selectedGenres,
      decade: decade || undefined,
      minRating: minRating || undefined,
      sortBy,
      page: pg,
    })
      .then((r) => {
        setResults((prev) => append ? [...prev, ...(r.results as (TMDBMovie | TMDBShow)[])] : r.results as (TMDBMovie | TMDBShow)[]);
        setTotalPages(r.total_pages);
        setPage(pg);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [mediaType, selectedGenres, decade, minRating, sortBy]);

  // Fetch on filter change (reset to page 1)
  useEffect(() => {
    fetchResults(1, false);
  }, [fetchResults]);

  const toggleGenre = (id: number) => {
    setSelectedGenres((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const isMovie = (item: TMDBMovie | TMDBShow): item is TMDBMovie => 'title' in item;

  return (
    <div className="discover-page">
      {/* Mobile filter toggle */}
      <button className="discover-filter-toggle" onClick={() => setFiltersOpen((v) => !v)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/>
          <line x1="11" y1="18" x2="13" y2="18"/>
        </svg>
        Filters
        {(selectedGenres.length > 0 || decade || minRating > 0) && (
          <span className="discover-filter-badge">
            {selectedGenres.length + (decade ? 1 : 0) + (minRating > 0 ? 1 : 0)}
          </span>
        )}
      </button>

      <div className="discover-layout">
        {/* Sidebar */}
        <aside className={`discover-sidebar${filtersOpen ? ' open' : ''}`}>

          {/* Media type */}
          <div className="discover-filter-section">
            <p className="discover-filter-label">Type</p>
            <div className="discover-type-toggle">
              <button
                className={`discover-type-btn${mediaType === 'movie' ? ' active' : ''}`}
                onClick={() => setMediaType('movie')}
              >Movies</button>
              <button
                className={`discover-type-btn${mediaType === 'tv' ? ' active' : ''}`}
                onClick={() => setMediaType('tv')}
              >TV Shows</button>
            </div>
          </div>

          {/* Genres */}
          <div className="discover-filter-section">
            <p className="discover-filter-label">Genre</p>
            <div className="discover-genre-chips">
              {genres.map((g) => (
                <button
                  key={g.id}
                  className={`genre-chip${selectedGenres.includes(g.id) ? ' active' : ''}`}
                  onClick={() => toggleGenre(g.id)}
                >
                  {g.name}
                </button>
              ))}
            </div>
          </div>

          {/* Decade */}
          <div className="discover-filter-section">
            <p className="discover-filter-label">Decade</p>
            <div className="discover-decade-btns">
              {DECADES.map((d) => (
                <button
                  key={d}
                  className={`discover-decade-btn${decade === d ? ' active' : ''}`}
                  onClick={() => setDecade(d)}
                >
                  {DECADE_LABELS[d]}
                </button>
              ))}
            </div>
          </div>

          {/* Min rating */}
          <div className="discover-filter-section">
            <p className="discover-filter-label">Min Rating</p>
            <div className="discover-rating-btns">
              {RATINGS.map((r) => (
                <button
                  key={r.value}
                  className={`discover-decade-btn${minRating === r.value ? ' active' : ''}`}
                  onClick={() => setMinRating(r.value)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sort */}
          <div className="discover-filter-section">
            <p className="discover-filter-label">Sort By</p>
            <select
              className="discover-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

        </aside>

        {/* Results */}
        <div className="discover-results">
          <p className="discover-results-count">
            {loading && results.length === 0 ? 'Loading...' : `${results.length} results`}
          </p>
          <div className="discover-grid">
            {results.map((item) => (
              <MediaCard
                key={item.id}
                id={item.id}
                title={isMovie(item) ? item.title : item.name}
                posterPath={item.poster_path}
                mediaType={mediaType}
              />
            ))}
          </div>
          {page < totalPages && (
            <button
              className="discover-load-more"
              onClick={() => fetchResults(page + 1, true)}
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Load More'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
```

**Step 2: Add Discover page CSS to globals.css** (append at end of file)

```css
/* ─── Discover Page ─────────────────────────────────────────── */

.discover-page {
  padding: 16px;
  max-width: 1400px;
  margin: 0 auto;
}

.discover-filter-toggle {
  display: none;
  align-items: center;
  gap: 8px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: 0.875rem;
  padding: 8px 14px;
  cursor: pointer;
  margin-bottom: 16px;
  position: relative;
}

.discover-filter-badge {
  background: var(--accent);
  border-radius: 50%;
  color: #fff;
  font-size: 0.65rem;
  font-weight: 700;
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.discover-layout {
  display: flex;
  gap: 24px;
  align-items: flex-start;
}

.discover-sidebar {
  width: 220px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 24px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 20px;
  position: sticky;
  top: 80px;
}

.discover-filter-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.discover-filter-label {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: var(--text-tertiary);
}

.discover-type-toggle {
  display: flex;
  gap: 0;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}

.discover-type-btn {
  flex: 1;
  background: none;
  border: none;
  color: var(--text-secondary);
  font-size: 0.8rem;
  padding: 6px 0;
  cursor: pointer;
  transition: all 0.15s;
}

.discover-type-btn.active {
  background: var(--accent);
  color: #fff;
}

.discover-genre-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.discover-decade-btns,
.discover-rating-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.discover-decade-btn {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: 0.75rem;
  padding: 4px 10px;
  cursor: pointer;
  transition: all 0.15s;
}

.discover-decade-btn:hover {
  border-color: var(--glass-border);
  color: var(--text-primary);
}

.discover-decade-btn.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.discover-sort-select {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: 0.8rem;
  padding: 6px 10px;
  width: 100%;
  cursor: pointer;
}

.discover-results {
  flex: 1;
  min-width: 0;
}

.discover-results-count {
  font-size: 0.8rem;
  color: var(--text-secondary);
  margin-bottom: 12px;
}

.discover-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
}

.discover-grid .movie-div {
  width: 100%;
}

.discover-grid .movie-div .poster {
  width: 100%;
  height: auto;
}

.discover-load-more {
  display: block;
  width: 100%;
  margin-top: 24px;
  padding: 12px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: 0.875rem;
  cursor: pointer;
  transition: border-color 0.15s;
}

.discover-load-more:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}

.discover-load-more:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Mobile sidebar as drawer */
@media (max-width: 768px) {
  .discover-filter-toggle {
    display: flex;
  }

  .discover-layout {
    flex-direction: column;
  }

  .discover-sidebar {
    width: 100%;
    position: static;
    display: none;
  }

  .discover-sidebar.open {
    display: flex;
  }
}
```

**Step 3: Run type check**

```bash
npm run check
```

**Step 4: Commit**

```bash
git add src/app/discover/page.tsx src/app/globals.css
git commit -m "feat: discover page with full genre, decade, rating, and sort filters"
```

---

## Task 6: Final Check and Cleanup

**Step 1: Run full build check**

```bash
npm run check:full
```

Fix any remaining errors. Common issues:
- `TMDBGenre` import if used in multiple places — it's defined inline as `{ id: number; name: string }[]` in the client, which matches
- `useCallback` import missing in discover page
- The `discoverShows` date param patch — verify the URL string replacement works for TV decade filtering

**Step 2: Verify manually in browser**

- Header: search icon → click → type "inception" → results appear → click → navigates → Escape closes
- Movies page: genre chips appear → click "Horror" → filtered grid renders → click "All" → default lists return
- TV page: same as above
- `/discover`: sidebar shows → filter by genre + decade → results update → Load More appends

**Step 3: Final commit**

```bash
git add -A
git commit -m "feat: search dropdown, genre filtering, discover page"
```

---

## Summary of All Changes

| File | Action |
|------|--------|
| `src/types/tmdb.ts` | Add `TMDBGenre`, add `release_date`/`first_air_date` to `TMDBSearchResult` |
| `src/lib/tmdb/client.ts` | Fix `?` separator in `tmdb()`, add 6 new functions + `DiscoverParams` |
| `src/components/layout/Header.tsx` | Inline search state + dropdown + Discover nav link |
| `src/app/movies/page.tsx` | Rewrite as client component with genre chips + Now Playing |
| `src/app/tv/page.tsx` | Rewrite as client component with genre chips + Airing Today |
| `src/app/discover/page.tsx` | Create new discover page |
| `src/app/globals.css` | Add CSS for search dropdown, genre chips, filtered grid, discover layout |
