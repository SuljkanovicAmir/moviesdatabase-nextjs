# Deeper Stats Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Enrich watched items with TMDB metadata (genres, runtime, director, country, year) at write time, backfill existing items on first stats visit, and add 4 new stat sections (watchtime, genres, decades, directors, weekly rhythm) to the stats page.

**Architecture:** Metadata is stored directly on each `watched` Firestore doc. New items are enriched in `addToWatched` via a single TMDB `append_to_response` call. Existing items are backfilled once when the stats page loads — a query finds docs missing `genres`, fetches TMDB in parallel, and patches them. All subsequent stats page loads are pure Firestore reads.

**Tech Stack:** Next.js 15, Firebase Firestore, TMDB API (`NEXT_PUBLIC_TMDB_API_KEY`), recharts (already installed), custom CSS in `globals.css`

---

### Task 1: Extend WatchedItem type

**Files:**
- Modify: `src/types/user.ts`

**Step 1: Add the 5 new optional fields**

In `src/types/user.ts`, update `WatchedItem`:

```typescript
export interface WatchedItem {
  id: number;
  title: string;
  poster?: string;
  mediaType?: 'movie' | 'tv';
  watchedAt: Timestamp;
  note?: string;
  rating?: number;
  // enriched from TMDB at write time
  genres?: string[];
  runtime?: number;       // minutes
  director?: string;      // first director (movies) or first creator (TV)
  country?: string;       // production_countries[0].iso_3166_1
  year?: number;          // release year
}
```

**Step 2: Run typecheck**

```bash
npm run check
```
Expected: no new errors (all fields are optional).

**Step 3: Commit**

```bash
git add src/types/user.ts
git commit -m "feat: add TMDB metadata fields to WatchedItem type"
```

---

### Task 2: Add metadata fetcher + enrich addToWatched

**Files:**
- Modify: `src/lib/firebase/userActions.ts`

**Step 1: Add `fetchMediaMeta` helper at top of the file**

After the existing imports in `src/lib/firebase/userActions.ts`, add:

```typescript
const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;

interface MediaMeta {
  genres: string[];
  runtime: number | undefined;
  director: string | undefined;
  country: string | undefined;
  year: number | undefined;
}

async function fetchMediaMeta(id: number, mediaType: 'movie' | 'tv'): Promise<MediaMeta> {
  try {
    const res = await fetch(
      `${TMDB_BASE}/${mediaType}/${id}?api_key=${TMDB_KEY}&append_to_response=credits`,
      { cache: 'no-store' }
    );
    if (!res.ok) return { genres: [], runtime: undefined, director: undefined, country: undefined, year: undefined };
    const d = await res.json();

    const genres: string[] = (d.genres ?? []).map((g: { name: string }) => g.name);

    let runtime: number | undefined;
    if (mediaType === 'movie') {
      runtime = typeof d.runtime === 'number' && d.runtime > 0 ? d.runtime : undefined;
    } else {
      const rt = (d.episode_run_time ?? [])[0];
      runtime = typeof rt === 'number' && rt > 0 ? rt : undefined;
    }

    let director: string | undefined;
    if (mediaType === 'movie') {
      const crew: { job: string; name: string }[] = d.credits?.crew ?? [];
      director = crew.find((c) => c.job === 'Director')?.name;
    } else {
      const creators: { name: string }[] = d.created_by ?? [];
      director = creators[0]?.name;
    }

    let country: string | undefined;
    if (mediaType === 'movie') {
      country = (d.production_countries ?? [])[0]?.iso_3166_1;
    } else {
      country = (d.origin_country ?? [])[0];
    }

    const dateStr: string | undefined = mediaType === 'movie' ? d.release_date : d.first_air_date;
    const year = dateStr ? new Date(dateStr).getFullYear() : undefined;

    return { genres, runtime, director, country, year };
  } catch {
    return { genres: [], runtime: undefined, director: undefined, country: undefined, year: undefined };
  }
}
```

**Step 2: Update `addToWatched` to include meta**

Replace the existing `addToWatched` function body:

```typescript
export const addToWatched = async (
  uid: string,
  item: { id: number; title: string; poster?: string; mediaType?: 'movie' | 'tv'; note?: string; rating?: number }
) => {
  const mediaType = item.mediaType ?? 'movie';
  const meta = await fetchMediaMeta(item.id, mediaType);

  await addDoc(collection(db, 'watched'), {
    userID: uid,
    movieID: String(item.id),
    id: item.id,
    title: item.title,
    poster: item.poster ?? '',
    mediaType,
    timeStamp: Timestamp.now(),
    watchedAt: Timestamp.now(),
    review: item.note ?? '',
    note: item.note ?? '',
    rating: item.rating ?? 0,
    genres: meta.genres,
    runtime: meta.runtime ?? null,
    director: meta.director ?? null,
    country: meta.country ?? null,
    year: meta.year ?? null,
  });
};
```

**Step 3: Add `backfillWatchedMeta` export** (used by stats page)

Add after `removeFromWatched`:

```typescript
export const backfillWatchedMeta = async (uid: string): Promise<void> => {
  const snap = await getDocs(
    query(collection(db, 'watched'), where('userID', '==', uid))
  );

  const needsBackfill = snap.docs.filter((d) => {
    const data = d.data();
    return data.genres === undefined || data.genres === null;
  });

  if (!needsBackfill.length) return;

  await Promise.allSettled(
    needsBackfill.map(async (docSnap) => {
      const data = docSnap.data();
      const id = Number(data.movieID ?? data.id ?? 0);
      const mediaType: 'movie' | 'tv' = (data.mediaType as 'movie' | 'tv') ?? 'movie';
      if (!id) return;
      const meta = await fetchMediaMeta(id, mediaType);
      await updateDoc(docSnap.ref, {
        genres: meta.genres,
        runtime: meta.runtime ?? null,
        director: meta.director ?? null,
        country: meta.country ?? null,
        year: meta.year ?? null,
      });
    })
  );
};
```

**Step 4: Run typecheck**

```bash
npm run check
```
Expected: no errors.

**Step 5: Commit**

```bash
git add src/lib/firebase/userActions.ts
git commit -m "feat: enrich watched docs with TMDB metadata on write and backfill"
```

---

### Task 3: Pass new fields through normalizeWatched

**Files:**
- Modify: `src/context/UserContext.tsx`

**Step 1: Update `normalizeWatched`**

Replace the existing `normalizeWatched` function:

```typescript
function normalizeWatched(data: Record<string, unknown>): WatchedItem {
  return {
    id: Number(data.movieID ?? data.id ?? 0),
    title: (data.title as string) ?? '',
    poster: (data.poster as string) ?? '',
    mediaType: (data.mediaType as 'movie' | 'tv') ?? 'movie',
    watchedAt: (data.timeStamp ?? data.watchedAt) as Timestamp,
    note: (data.review as string) || (data.note as string) || undefined,
    rating: typeof data.rating === 'number' ? data.rating : undefined,
    genres: Array.isArray(data.genres) ? (data.genres as string[]) : undefined,
    runtime: typeof data.runtime === 'number' && data.runtime > 0 ? data.runtime : undefined,
    director: typeof data.director === 'string' && data.director ? data.director : undefined,
    country: typeof data.country === 'string' && data.country ? data.country : undefined,
    year: typeof data.year === 'number' && data.year > 0 ? data.year : undefined,
  };
}
```

**Step 2: Run typecheck**

```bash
npm run check
```

**Step 3: Commit**

```bash
git add src/context/UserContext.tsx
git commit -m "feat: pass TMDB metadata fields through normalizeWatched"
```

---

### Task 4: Upgrade stats computation + backfill trigger

**Files:**
- Modify: `src/app/[username]/stats/page.tsx`

**Step 1: Add imports**

At the top of the file, add/update imports:

```typescript
import { useEffect } from 'react';
import { backfillWatchedMeta } from '@/lib/firebase/userActions';
```

**Step 2: Add `formatWatchtime` helper**

After the `MONTH_ORDER` constant, add:

```typescript
function formatWatchtime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}
```

**Step 3: Extend `computeStats`**

Replace the entire `computeStats` function:

```typescript
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function computeStats(watched: WatchedItem[]) {
  const monthCounts: Record<string, number> = {};
  const ratingDist: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const genreCounts: Record<string, number> = {};
  const decadeCounts: Record<string, number> = {};
  const directorCounts: Record<string, number> = {};
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  let ratingSum = 0;
  let ratedCount = 0;
  let totalMinutes = 0;
  const thisYear = new Date().getFullYear();
  let thisYearCount = 0;

  watched.forEach((item) => {
    if (item.watchedAt) {
      const date = new Date(item.watchedAt.seconds * 1000);
      const key = date.toLocaleString('default', { month: 'short', year: '2-digit' });
      monthCounts[key] = (monthCounts[key] ?? 0) + 1;
      if (date.getFullYear() === thisYear) thisYearCount++;
      dayCounts[date.getDay()]++;
    }
    if (item.rating && item.rating >= 1 && item.rating <= 5) {
      ratingDist[Math.round(item.rating)] = (ratingDist[Math.round(item.rating)] ?? 0) + 1;
      ratingSum += item.rating;
      ratedCount++;
    }
    if (item.runtime) totalMinutes += item.runtime;
    item.genres?.forEach((g) => { genreCounts[g] = (genreCounts[g] ?? 0) + 1; });
    if (item.year) {
      const decade = Math.floor(item.year / 10) * 10;
      const key = `${decade}s`;
      decadeCounts[key] = (decadeCounts[key] ?? 0) + 1;
    }
    if (item.director) {
      directorCounts[item.director] = (directorCounts[item.director] ?? 0) + 1;
    }
  });

  const byMonth = Object.entries(monthCounts)
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => parseMonthKey(a.month) - parseMonthKey(b.month))
    .slice(-12);

  const topRated = [...watched]
    .filter((w) => w.rating && w.poster)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 6);

  const maxRating = Math.max(...Object.values(ratingDist), 1);
  const ratingBars = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: ratingDist[star] ?? 0,
    pct: Math.round(((ratingDist[star] ?? 0) / maxRating) * 100),
  }));

  const topGenres = Object.entries(genreCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([genre, count]) => ({ genre, count }));
  const maxGenre = topGenres[0]?.count ?? 1;

  const byDecade = Object.entries(decadeCounts)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([decade, count]) => ({ decade, count }));

  const topDirectors = Object.entries(directorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  const byDay = dayCounts.map((count, idx) => ({ day: DAY_NAMES[idx], count }));
  const peakDayIdx = dayCounts.indexOf(Math.max(...dayCounts));
  const peakDay = dayCounts[peakDayIdx] > 0 ? DAY_NAMES[peakDayIdx] : null;
  const maxDay = Math.max(...dayCounts, 1);

  const hasEnrichedData = watched.some((w) => w.genres !== undefined);

  return {
    total: watched.length,
    thisYearCount,
    avgRating: ratedCount > 0 ? (ratingSum / ratedCount).toFixed(1) : null,
    ratedCount,
    byMonth,
    topRated,
    ratingBars,
    watchtime: totalMinutes > 0 ? formatWatchtime(totalMinutes) : null,
    topGenres,
    maxGenre,
    byDecade,
    topDirectors,
    byDay,
    peakDay,
    maxDay,
    hasEnrichedData,
  };
}
```

**Step 4: Add backfill effect in `StatsPage`**

Inside `StatsPage`, after the `const stats = useMemo(...)` line, add:

```typescript
const { userID } = useUser();

useEffect(() => {
  if (!userID || stats.hasEnrichedData) return;
  if (userWatched.length === 0) return;
  backfillWatchedMeta(userID).catch(console.error);
}, [userID, userWatched.length, stats.hasEnrichedData]);
```

**Step 5: Add watchtime hero card**

In the hero stats row section, add a 5th card after the existing 4:

```tsx
{stats.watchtime && (
  <div className="stats-hero-card">
    <p className="stats-hero-number">{stats.watchtime}</p>
    <p className="stats-hero-label">Watch Time</p>
  </div>
)}
```

**Step 6: Add Genres section**

After the existing Activity chart section, add:

```tsx
{/* Genres */}
{stats.topGenres.length > 0 && (
  <div className="stats-section">
    <h2 className="stats-section-title">Top Genres</h2>
    <p className="stats-section-sub">Your most-watched genres</p>
    <div className="stats-genres">
      {stats.topGenres.map(({ genre, count }) => (
        <div key={genre} className="stats-genre-row">
          <span className="stats-genre-name">{genre}</span>
          <div className="stats-genre-track">
            <div
              className="stats-genre-fill"
              style={{ width: `${Math.round((count / stats.maxGenre) * 100)}%` }}
            />
          </div>
          <span className="stats-genre-count">{count}</span>
        </div>
      ))}
    </div>
  </div>
)}
```

**Step 7: Add Decades + Directors + Weekly Rhythm sections**

After the genres section, before the bottom two-column row:

```tsx
{/* Decades + Directors row */}
<div className="stats-bottom-row">
  {stats.byDecade.length > 0 && (
    <div className="stats-section stats-section--half">
      <h2 className="stats-section-title">By Decade</h2>
      <p className="stats-section-sub">When the films were made</p>
      <div className="stats-chart-wrap">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={stats.byDecade} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
            <XAxis
              dataKey="decade"
              tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11, fontFamily: 'inherit' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11, fontFamily: 'inherit' }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(229,9,20,0.08)', stroke: 'none' }} />
            <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={40} fill="rgba(229,9,20,0.55)" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )}

  {stats.topDirectors.length > 0 && (
    <div className="stats-section stats-section--half">
      <h2 className="stats-section-title">Top Directors</h2>
      <p className="stats-section-sub">Most-watched filmmakers</p>
      <div className="stats-directors">
        {stats.topDirectors.map(({ name, count }, i) => (
          <div key={name} className="stats-director-row">
            <span className="stats-director-rank">{i + 1}</span>
            <span className="stats-director-name">{name}</span>
            <span className="stats-director-count">{count} {count === 1 ? 'film' : 'films'}</span>
          </div>
        ))}
      </div>
    </div>
  )}
</div>

{/* Weekly Rhythm */}
{stats.peakDay && (
  <div className="stats-section">
    <h2 className="stats-section-title">Weekly Rhythm</h2>
    <p className="stats-section-sub">
      You watch most on <strong>{stats.peakDay}s</strong>
    </p>
    <div className="stats-weekday-bars">
      {stats.byDay.map(({ day, count }) => (
        <div key={day} className="stats-weekday-col">
          <div className="stats-weekday-track">
            <div
              className="stats-weekday-fill"
              style={{ height: `${Math.round((count / stats.maxDay) * 100)}%` }}
            />
          </div>
          <span className="stats-weekday-label">{day}</span>
        </div>
      ))}
    </div>
  </div>
)}
```

**Step 8: Run typecheck**

```bash
npm run check
```
Fix any type errors before continuing.

**Step 9: Commit**

```bash
git add src/app/[username]/stats/page.tsx
git commit -m "feat: add deeper stats sections — watchtime, genres, decades, directors, weekly rhythm"
```

---

### Task 5: Add CSS for new sections

**Files:**
- Modify: `src/app/globals.css`

**Step 1: Append these styles at the end of `globals.css`**

```css
/* ── Deeper Stats ──────────────────────────────────────────── */

/* Genres */
.stats-genres {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 16px;
}
.stats-genre-row {
  display: grid;
  grid-template-columns: 110px 1fr 32px;
  align-items: center;
  gap: 12px;
}
.stats-genre-name {
  font-size: 0.85rem;
  color: rgba(255,255,255,0.75);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.stats-genre-track {
  height: 6px;
  background: rgba(255,255,255,0.08);
  border-radius: 3px;
  overflow: hidden;
}
.stats-genre-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 3px;
  transition: width 0.4s ease;
}
.stats-genre-count {
  font-size: 0.8rem;
  color: rgba(255,255,255,0.4);
  text-align: right;
}

/* Directors */
.stats-directors {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 16px;
}
.stats-director-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.stats-director-rank {
  font-size: 0.75rem;
  color: rgba(255,255,255,0.25);
  width: 16px;
  text-align: right;
  flex-shrink: 0;
}
.stats-director-name {
  flex: 1;
  font-size: 0.9rem;
  color: rgba(255,255,255,0.85);
}
.stats-director-count {
  font-size: 0.8rem;
  color: rgba(255,255,255,0.4);
  flex-shrink: 0;
}

/* Weekly rhythm */
.stats-weekday-bars {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 100px;
  margin-top: 20px;
}
.stats-weekday-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  height: 100%;
}
.stats-weekday-track {
  flex: 1;
  width: 100%;
  background: rgba(255,255,255,0.06);
  border-radius: 3px;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}
.stats-weekday-fill {
  width: 100%;
  background: rgba(229,9,20,0.6);
  border-radius: 3px 3px 0 0;
  transition: height 0.4s ease;
  min-height: 3px;
}
.stats-weekday-label {
  font-size: 0.7rem;
  color: rgba(255,255,255,0.35);
}
```

**Step 2: Run full check**

```bash
npm run check
```

**Step 3: Commit**

```bash
git add src/app/globals.css
git commit -m "feat: add CSS for deeper stats sections"
```

---

### Task 6: Run full build check and verify

**Step 1: Run full build**

```bash
npm run check:full
```
Expected: no errors, no warnings that break the build.

**Step 2: Manual verification checklist**

- Log a new movie as watched → open Firestore console → confirm the watched doc has `genres`, `runtime`, `director`, `country`, `year` fields
- Visit `/[username]/stats` with existing watched items → confirm backfill runs once (TMDB calls fire in Network tab) → reload → confirm no TMDB calls on second visit
- Verify watchtime card appears in hero row if any items have runtime
- Verify genres section renders with progress bars
- Verify decades bar chart renders
- Verify top directors list renders
- Verify weekly rhythm vertical bars render with peak day label
- Test with 0 watched items → confirm graceful empty state (no sections render)

**Step 3: Final commit if any cleanup needed**

```bash
git add -A
git commit -m "fix: deeper stats cleanup after visual review"
```
