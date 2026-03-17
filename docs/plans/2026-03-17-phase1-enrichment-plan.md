# Phase 1: Enrichment Sprint — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Ship 4 low-effort features that make detail pages feel complete: content ratings, merged recommendations, budget/revenue display, and extended person pages.

**Architecture:** All features extend existing server components and TMDB client functions. No new routes, no new client components, no new dependencies. Each feature is independent and can be built/verified in isolation.

**Tech Stack:** Next.js 16 (Server Components), TMDB API v3, OMDb API, TypeScript 5

---

## Task 1: Content Ratings Badges

Add PG-13 / R / TV-MA pill badges to the metadata row on movie and TV detail pages. Data already available from OMDb `Rated` field (fetched but unused).

**Files:**
- Modify: `src/app/movie/[id]/page.tsx:64-85`
- Modify: `src/app/tv/[id]/page.tsx:62-83`
- Modify: `src/app/globals.css` (append)

**Step 1: Add CSS for the content rating badge**

Append to `src/app/globals.css`:

```css
/* Content rating badge (PG-13, R, TV-MA) */
.content-rating-badge {
  display: inline-block;
  padding: 1px 6px;
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 3px;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.8);
  vertical-align: middle;
}
```

**Step 2: Add rating badge to movie detail metadata row**

In `src/app/movie/[id]/page.tsx`, the metadata row is at lines 66-85. After the genre tags (line 84), add the rating badge. The `omdb` variable is already available (line 24).

Find this block inside `<div className="detail-meta-row">` (after the genre tags, before the closing `</div>`):

```tsx
            {movie.genres[1] && (
              <span className="genre-tag">{movie.genres[1].name}</span>
            )}
          </div>
```

Replace with:

```tsx
            {movie.genres[1] && (
              <span className="genre-tag">{movie.genres[1].name}</span>
            )}
            {omdb?.Rated && omdb.Rated !== 'N/A' && (
              <>
                <span className="dot">·</span>
                <span className="content-rating-badge">{omdb.Rated}</span>
              </>
            )}
          </div>
```

**Step 3: Add rating badge to TV detail metadata row**

Same pattern in `src/app/tv/[id]/page.tsx`. Find the identical closing pattern after genre tags:

```tsx
            {show.genres[1] && (
              <span className="genre-tag">{show.genres[1].name}</span>
            )}
          </div>
```

Replace with:

```tsx
            {show.genres[1] && (
              <span className="genre-tag">{show.genres[1].name}</span>
            )}
            {omdb?.Rated && omdb.Rated !== 'N/A' && (
              <>
                <span className="dot">·</span>
                <span className="content-rating-badge">{omdb.Rated}</span>
              </>
            )}
          </div>
```

**Step 4: Verify**

Run: `npm run check`
Expected: PASS (no type errors — `omdb` is already `OmdbData | null`, and `Rated` is already in the `OmdbData` interface at `src/types/omdb.ts:8`)

**Step 5: Commit**

```bash
git add src/app/movie/[id]/page.tsx src/app/tv/[id]/page.tsx src/app/globals.css
git commit -m "feat: add content rating badges (PG-13, R, TV-MA) to detail pages"
```

---

## Task 2: Budget & Revenue Display

Add TMDB `budget` and `revenue` fields to the movie detail ScoresPanel. Shows "Budget · Revenue · ROI" row below existing scores.

**Files:**
- Modify: `src/types/tmdb.ts:13-27` (TMDBMovie interface)
- Modify: `src/components/features/ScoresPanel.tsx`
- Modify: `src/app/movie/[id]/page.tsx` (pass movie to ScoresPanel)

**Step 1: Add budget and revenue to TMDBMovie type**

In `src/types/tmdb.ts`, find the TMDBMovie interface:

```typescript
export interface TMDBMovie {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  runtime: number;
  genres: { id: number; name: string }[];
  media_type?: 'movie';
  belongs_to_collection?: { id: number; name: string } | null;
  imdb_id?: string | null;
  spoken_languages?: TMDBLanguage[];
}
```

Replace with:

```typescript
export interface TMDBMovie {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  runtime: number;
  genres: { id: number; name: string }[];
  media_type?: 'movie';
  belongs_to_collection?: { id: number; name: string } | null;
  imdb_id?: string | null;
  spoken_languages?: TMDBLanguage[];
  budget?: number;
  revenue?: number;
}
```

**Step 2: Update ScoresPanel to accept and display budget/revenue**

In `src/components/features/ScoresPanel.tsx`, update the props to accept optional budget/revenue data. The component currently takes `{ data: OmdbData | null }`.

Replace the full file with:

```tsx
import type { OmdbData } from '@/lib/omdb/client';

function formatMoney(num: number): string {
  if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(1)}B`;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(0)}M`;
  if (num >= 1_000) return `$${(num / 1_000).toFixed(0)}K`;
  return `$${num}`;
}

function formatBoxOffice(raw: string): string {
  const num = parseInt(raw.replace(/[$,]/g, ''), 10);
  if (isNaN(num)) return raw;
  if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(1)}B`;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  return raw;
}

function formatVotes(raw: string): string {
  const num = parseInt(raw.replace(/,/g, ''), 10);
  if (isNaN(num)) return '';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M votes`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}K votes`;
  return `${num} votes`;
}

function rtClass(value: string): string {
  return parseInt(value, 10) >= 60 ? 'score-fresh' : 'score-rotten';
}

function metaClass(value: string): string {
  const n = parseInt(value, 10);
  if (n >= 61) return 'score-fresh';
  if (n >= 40) return 'score-mixed';
  return 'score-rotten';
}

function metaLabel(value: string): string {
  const n = parseInt(value, 10);
  if (n >= 61) return 'Favorable';
  if (n >= 40) return 'Mixed';
  return 'Negative';
}

interface ScoresPanelProps {
  data: OmdbData | null;
  budget?: number;
  revenue?: number;
}

export default function ScoresPanel({ data, budget, revenue }: ScoresPanelProps) {
  if (!data) return null;

  const rt = data.Ratings.find(r => r.Source === 'Rotten Tomatoes');
  const hasImdb = data.imdbRating && data.imdbRating !== 'N/A';
  const hasMeta = data.Metascore && data.Metascore !== 'N/A';
  const hasRt = !!rt && rt.Value !== 'N/A';
  const hasBoxOffice = data.BoxOffice && data.BoxOffice !== 'N/A';
  const hasAwards = data.Awards && data.Awards !== 'N/A' && !data.Awards.startsWith('N/A');
  const hasBudget = budget && budget > 0;
  const hasRevenue = revenue && revenue > 0;

  if (!hasImdb && !hasMeta && !hasRt) return null;

  return (
    <div className="detail-subsection">
      <p className="detail-subsection-label">Ratings</p>
      <div className="scores-row">
        {hasImdb && (
          <div className="score-card score-imdb">
            <span className="score-source">IMDb</span>
            <span className="score-value">
              {data.imdbRating}<span className="score-denom">/10</span>
            </span>
            {data.imdbVotes !== 'N/A' && (
              <span className="score-votes">{formatVotes(data.imdbVotes)}</span>
            )}
          </div>
        )}
        {hasRt && (
          <div className={`score-card ${rtClass(rt!.Value)}`}>
            <span className="score-source">Rotten Tomatoes</span>
            <span className="score-value">{rt!.Value}</span>
            <span className="score-votes">
              {parseInt(rt!.Value, 10) >= 60 ? 'Fresh' : 'Rotten'}
            </span>
          </div>
        )}
        {hasMeta && (
          <div className={`score-card ${metaClass(data.Metascore)}`}>
            <span className="score-source">Metacritic</span>
            <span className="score-value">
              {data.Metascore}<span className="score-denom">/100</span>
            </span>
            <span className="score-votes">{metaLabel(data.Metascore)}</span>
          </div>
        )}
      </div>

      {(hasBoxOffice || hasAwards || hasBudget || hasRevenue) && (
        <div className="scores-meta">
          {hasBudget && (
            <span className="scores-meta-item">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
              Budget: <strong>{formatMoney(budget!)}</strong>
            </span>
          )}
          {hasRevenue && (
            <span className="scores-meta-item">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                <polyline points="17 6 23 6 23 12" />
              </svg>
              Revenue: <strong>{formatMoney(revenue!)}</strong>
              {hasBudget && revenue! > budget! && (
                <span className="score-roi"> ({(revenue! / budget!).toFixed(1)}x ROI)</span>
              )}
            </span>
          )}
          {hasBoxOffice && (
            <span className="scores-meta-item">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
              US Box Office: <strong>{formatBoxOffice(data.BoxOffice)}</strong>
            </span>
          )}
          {hasAwards && (
            <span className="scores-meta-item">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="8" r="6" />
                <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
              </svg>
              <strong>{data.Awards}</strong>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
```

**Step 3: Add ROI styling to globals.css**

Append to `src/app/globals.css`:

```css
.score-roi {
  color: #4ade80;
  font-weight: 500;
  margin-left: 4px;
}
```

**Step 4: Pass budget/revenue from movie detail page to ScoresPanel**

In `src/app/movie/[id]/page.tsx`, find:

```tsx
          <ScoresPanel data={omdb} />
```

Replace with:

```tsx
          <ScoresPanel data={omdb} budget={movie.budget} revenue={movie.revenue} />
```

TV detail page (`src/app/tv/[id]/page.tsx`) stays unchanged — TV shows don't have budget/revenue on TMDB.

**Step 5: Verify**

Run: `npm run check`
Expected: PASS

**Step 6: Commit**

```bash
git add src/types/tmdb.ts src/components/features/ScoresPanel.tsx src/app/movie/[id]/page.tsx src/app/globals.css
git commit -m "feat: display budget, revenue, and ROI on movie detail pages"
```

---

## Task 3: Merged Recommendations

Upgrade "More Like This" tab to use TMDB `/recommendations` endpoint merged with existing `/similar`. Recommendations shown first (higher quality), similar fills remaining slots.

**Files:**
- Modify: `src/lib/tmdb/movies.ts` (add function)
- Modify: `src/lib/tmdb/shows.ts` (add function)
- Modify: `src/lib/tmdb/client.ts` (re-export)
- Modify: `src/app/movie/[id]/page.tsx` (fetch + merge)
- Modify: `src/app/tv/[id]/page.tsx` (fetch + merge)

**Step 1: Add getMovieRecommendations to movies.ts**

In `src/lib/tmdb/movies.ts`, after `getSimilarMovies` (line 12), add:

```typescript
export const getMovieRecommendations = (id: string) =>
  tmdb<{ results: TMDBMovie[] }>(`/movie/${id}/recommendations`, { next: { revalidate: 3600 } });
```

**Step 2: Add getShowRecommendations to shows.ts**

In `src/lib/tmdb/shows.ts`, after `getSimilarShows` (line 12), add:

```typescript
export const getShowRecommendations = (id: string) =>
  tmdb<{ results: TMDBShow[] }>(`/tv/${id}/recommendations`, { next: { revalidate: 3600 } });
```

**Step 3: Re-export from barrel**

In `src/lib/tmdb/client.ts`, update the movies export block (line 11-23) to include `getMovieRecommendations`:

Find:

```typescript
export {
  getMovie,
  getMovieCast,
  getSimilarMovies,
  getCollection,
```

Replace with:

```typescript
export {
  getMovie,
  getMovieCast,
  getSimilarMovies,
  getMovieRecommendations,
  getCollection,
```

Update the shows export block (line 26-40) to include `getShowRecommendations`:

Find:

```typescript
export {
  getShow,
  getShowCast,
  getSimilarShows,
  getSeasonDetails,
```

Replace with:

```typescript
export {
  getShow,
  getShowCast,
  getSimilarShows,
  getShowRecommendations,
  getSeasonDetails,
```

**Step 4: Fetch and merge recommendations in movie detail page**

In `src/app/movie/[id]/page.tsx`, update the import to include `getMovieRecommendations`:

Find:

```typescript
import { getMovie, getMovieCast, getSimilarMovies, getWatchProviders, getCollection, getVideos, getImages, IMG, IMG_SMALL } from '@/lib/tmdb/client';
```

Replace with:

```typescript
import { getMovie, getMovieCast, getSimilarMovies, getMovieRecommendations, getWatchProviders, getCollection, getVideos, getImages, IMG, IMG_SMALL } from '@/lib/tmdb/client';
```

Update the Promise.all to fetch recommendations too. Find:

```typescript
  const [movie, credits, similar, providersData, videos, imagesData] = await Promise.all([
    getMovie(id),
    getMovieCast(id),
    getSimilarMovies(id).catch(() => ({ results: [] })),
    getWatchProviders('movie', id).catch(() => ({ results: {} })),
    getVideos('movie', id).catch(() => ({ results: [] })),
    getImages('movie', id).catch(() => ({ backdrops: [] })),
  ]);
```

Replace with:

```typescript
  const [movie, credits, similar, recs, providersData, videos, imagesData] = await Promise.all([
    getMovie(id),
    getMovieCast(id),
    getSimilarMovies(id).catch(() => ({ results: [] })),
    getMovieRecommendations(id).catch(() => ({ results: [] })),
    getWatchProviders('movie', id).catch(() => ({ results: {} })),
    getVideos('movie', id).catch(() => ({ results: [] })),
    getImages('movie', id).catch(() => ({ backdrops: [] })),
  ]);
```

Add merge logic after the `collection` variable (after line 31). Find:

```typescript
    : null;

  return (
```

Replace with:

```typescript
    : null;

  // Merge recommendations (higher quality) + similar, deduplicated
  const seenIds = new Set<number>();
  const mergedSimilar = [...recs.results, ...similar.results].filter((item) => {
    if (seenIds.has(item.id)) return false;
    seenIds.add(item.id);
    return true;
  });

  return (
```

Then update the DetailTabs prop from `similar={similar.results}` to `similar={mergedSimilar}`. Find:

```tsx
      <DetailTabs
        cast={credits.cast}
        similar={similar.results}
```

Replace with:

```tsx
      <DetailTabs
        cast={credits.cast}
        similar={mergedSimilar}
```

**Step 5: Fetch and merge recommendations in TV detail page**

In `src/app/tv/[id]/page.tsx`, update the import:

Find:

```typescript
import { getShow, getShowCast, getSimilarShows, getWatchProviders, getVideos, getShowExternalIds, getImages, IMG, IMG_SMALL } from '@/lib/tmdb/client';
```

Replace with:

```typescript
import { getShow, getShowCast, getSimilarShows, getShowRecommendations, getWatchProviders, getVideos, getShowExternalIds, getImages, IMG, IMG_SMALL } from '@/lib/tmdb/client';
```

Update the Promise.all. Find:

```typescript
  const [show, credits, similar, providersData, videos, externalIds, imagesData] = await Promise.all([
    getShow(id),
    getShowCast(id),
    getSimilarShows(id).catch(() => ({ results: [] })),
    getWatchProviders('tv', id).catch(() => ({ results: {} })),
    getVideos('tv', id).catch(() => ({ results: [] })),
    getShowExternalIds(id).catch(() => ({ imdb_id: null })),
    getImages('tv', id).catch(() => ({ backdrops: [] })),
  ]);
```

Replace with:

```typescript
  const [show, credits, similar, recs, providersData, videos, externalIds, imagesData] = await Promise.all([
    getShow(id),
    getShowCast(id),
    getSimilarShows(id).catch(() => ({ results: [] })),
    getShowRecommendations(id).catch(() => ({ results: [] })),
    getWatchProviders('tv', id).catch(() => ({ results: {} })),
    getVideos('tv', id).catch(() => ({ results: [] })),
    getShowExternalIds(id).catch(() => ({ imdb_id: null })),
    getImages('tv', id).catch(() => ({ backdrops: [] })),
  ]);
```

Add merge logic after providers line (after line 29). Find:

```typescript
  const providers = ((providersData.results as Record<string, TMDBWatchProviders>)?.US) ?? null;

  return (
```

Replace with:

```typescript
  const providers = ((providersData.results as Record<string, TMDBWatchProviders>)?.US) ?? null;

  // Merge recommendations (higher quality) + similar, deduplicated
  const seenIds = new Set<number>();
  const mergedSimilar = [...recs.results, ...similar.results].filter((item) => {
    if (seenIds.has(item.id)) return false;
    seenIds.add(item.id);
    return true;
  });

  return (
```

Update DetailTabs prop. Find:

```tsx
      <DetailTabs
        cast={credits.cast}
        similar={similar.results}
```

Replace with:

```tsx
      <DetailTabs
        cast={credits.cast}
        similar={mergedSimilar}
```

**Step 6: Verify**

Run: `npm run check`
Expected: PASS

**Step 7: Commit**

```bash
git add src/lib/tmdb/movies.ts src/lib/tmdb/shows.ts src/lib/tmdb/client.ts src/app/movie/[id]/page.tsx src/app/tv/[id]/page.tsx
git commit -m "feat: merge TMDB recommendations with similar for better More Like This results"
```

---

## Task 4: Extended Person Pages (Director/Writer + TV Credits)

Extend `/cast/[id]` to show TV credits alongside movie credits, and display crew roles (directing, writing) not just acting.

**Files:**
- Modify: `src/types/tmdb.ts` (add TMDBCrewCredit type)
- Modify: `src/lib/tmdb/people.ts` (add TV credits + combined credits functions)
- Modify: `src/lib/tmdb/client.ts` (re-export new functions)
- Modify: `src/app/cast/[id]/page.tsx` (fetch TV, render sections)
- Modify: `src/app/globals.css` (section styles)

**Step 1: Add TMDBCrewCredit type**

In `src/types/tmdb.ts`, after the `TMDBCastMember` interface (line 49), add:

```typescript
export interface TMDBCrewCredit {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  media_type?: 'movie' | 'tv';
  job: string;
  department: string;
  release_date?: string;
  first_air_date?: string;
}
```

**Step 2: Add TV credits and combined credits functions to people.ts**

Replace the entire `src/lib/tmdb/people.ts` with:

```typescript
import type { TMDBPerson, TMDBMovie, TMDBShow, TMDBCrewCredit } from '@/types/tmdb';

import { tmdb } from './base';

export const getCastDetails = (id: string) =>
  tmdb<TMDBPerson>(`/person/${id}`, { next: { revalidate: 86400 } });

export const getCastMovies = (id: string) =>
  tmdb<{ cast: (TMDBMovie & { character: string })[]; crew: TMDBCrewCredit[] }>(
    `/person/${id}/movie_credits`,
    { next: { revalidate: 86400 } }
  );

export const getCastTVCredits = (id: string) =>
  tmdb<{ cast: (TMDBShow & { character: string })[]; crew: TMDBCrewCredit[] }>(
    `/person/${id}/tv_credits`,
    { next: { revalidate: 86400 } }
  );
```

**Step 3: Re-export from barrel**

In `src/lib/tmdb/client.ts`, update the people re-export (line 42):

Find:

```typescript
export { getCastDetails, getCastMovies } from './people';
```

Replace with:

```typescript
export { getCastDetails, getCastMovies, getCastTVCredits } from './people';
```

**Step 4: Add section separator CSS**

Append to `src/app/globals.css`:

```css
/* Person page role subtitle */
.cast-role-subtitle {
  color: var(--accent);
  font-size: 0.85rem;
  font-weight: 500;
  margin-top: 2px;
}

/* Person page crew label under card */
.cast-filmography-role {
  color: rgba(255, 255, 255, 0.5);
  font-size: 0.7rem;
  margin-top: 2px;
}
```

**Step 5: Update cast page to show TV credits and crew roles**

Replace the entire `src/app/cast/[id]/page.tsx` with:

```tsx
import Image from 'next/image';
import Link from 'next/link';

import BioBio from '@/components/features/BioBio';
import MediaCard from '@/components/media/MediaCard';
import { getCastDetails, getCastMovies, getCastTVCredits, IMG_MEDIUM } from '@/lib/tmdb/client';

export default async function CastPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [person, movieCredits, tvCredits] = await Promise.all([
    getCastDetails(id).catch(() => null),
    getCastMovies(id).catch(() => ({ cast: [], crew: [] })),
    getCastTVCredits(id).catch(() => ({ cast: [], crew: [] })),
  ]);

  if (!person) return <p>Person not found.</p>;

  // Build movie list: cast + crew (directing/writing), deduplicated
  const movieSeenIds = new Set<number>();
  const movies = [
    ...movieCredits.cast.map((m) => ({
      id: m.id,
      title: m.title,
      posterPath: m.poster_path,
      role: m.character || 'Actor',
      mediaType: 'movie' as const,
    })),
    ...movieCredits.crew
      .filter((c) => c.job === 'Director' || c.job === 'Writer' || c.job === 'Screenplay')
      .map((c) => ({
        id: c.id,
        title: c.title ?? '',
        posterPath: c.poster_path,
        role: c.job,
        mediaType: 'movie' as const,
      })),
  ].filter((m) => {
    if (!m.posterPath || movieSeenIds.has(m.id)) return false;
    movieSeenIds.add(m.id);
    return true;
  }).slice(0, 30);

  // Build TV list: cast + crew (creator/director/writer), deduplicated
  const tvSeenIds = new Set<number>();
  const tvShows = [
    ...tvCredits.cast.map((s) => ({
      id: s.id,
      title: s.name,
      posterPath: s.poster_path,
      role: s.character || 'Actor',
      mediaType: 'tv' as const,
    })),
    ...tvCredits.crew
      .filter((c) => c.job === 'Director' || c.job === 'Writer' || c.job === 'Creator' || c.job === 'Executive Producer')
      .map((c) => ({
        id: c.id,
        title: c.name ?? '',
        posterPath: c.poster_path,
        role: c.job,
        mediaType: 'tv' as const,
      })),
  ].filter((s) => {
    if (!s.posterPath || tvSeenIds.has(s.id)) return false;
    tvSeenIds.add(s.id);
    return true;
  }).slice(0, 30);

  const isDirectorOrWriter = person.known_for_department === 'Directing' || person.known_for_department === 'Writing';

  return (
    <div className="cast-page">
      <Link href="/" className="back-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M12 5l-7 7 7 7"/>
        </svg>
        Back
      </Link>

      <div className="cast-header">
        <Image
          src={person.profile_path ? IMG_MEDIUM + person.profile_path : '/blank.png'}
          alt={person.name}
          width={180}
          height={180}
          className="cast-photo"
          priority
        />
        <div className="cast-bio">
          <h1>{person.name}</h1>
          <p className="cast-dept">{person.known_for_department}</p>
          {person.biography && <BioBio text={person.biography} />}
        </div>
      </div>

      {movies.length > 0 && (
        <div className="movie-list-div">
          <p className="section-title">{isDirectorOrWriter ? 'Filmography' : 'Movies'}</p>
          <div className="movie-list-wrapper">
            <div className="movie-list">
              {movies.map((film) => (
                <div key={`movie-${film.id}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                  <MediaCard
                    id={film.id}
                    title={film.title}
                    posterPath={film.posterPath}
                    mediaType="movie"
                  />
                  <p className="cast-filmography-title">{film.title}</p>
                  {isDirectorOrWriter && film.role !== 'Actor' && (
                    <p className="cast-filmography-role">{film.role}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tvShows.length > 0 && (
        <div className="movie-list-div">
          <p className="section-title">TV Shows</p>
          <div className="movie-list-wrapper">
            <div className="movie-list">
              {tvShows.map((show) => (
                <div key={`tv-${show.id}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                  <MediaCard
                    id={show.id}
                    title={show.title}
                    posterPath={show.posterPath}
                    mediaType="tv"
                  />
                  <p className="cast-filmography-title">{show.title}</p>
                  {isDirectorOrWriter && show.role !== 'Actor' && (
                    <p className="cast-filmography-role">{show.role}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
```

**Step 6: Verify**

Run: `npm run check`
Expected: PASS

**Step 7: Commit**

```bash
git add src/types/tmdb.ts src/lib/tmdb/people.ts src/lib/tmdb/client.ts src/app/cast/[id]/page.tsx src/app/globals.css
git commit -m "feat: extend person pages with TV credits and director/writer roles"
```

---

## Task 5: Final Verification & Build

**Step 1: Full build check**

Run: `npm run check:full`
Expected: PASS (lint + typecheck + build all succeed)

**Step 2: Visual verification**

Open the app and check:
- Movie detail page (e.g. `/movie/550` Fight Club) — verify rating badge, budget/revenue, merged recommendations
- TV detail page (e.g. `/tv/1396` Breaking Bad) — verify rating badge, merged recommendations
- Person page (e.g. `/cast/525` Christopher Nolan) — verify TV section, director labels
- Person page (e.g. `/cast/6193` Leonardo DiCaprio) — verify movies + TV sections

**Step 3: Create feature documentation**

Create `docs/2026-03-17-phase1-enrichment.md` documenting what was built, files changed, and new patterns.

**Step 4: Update memory**

Update `memory/MEMORY.md` and `memory/project_features_state.md` to reflect new features.
