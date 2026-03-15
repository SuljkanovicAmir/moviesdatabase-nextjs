# Watch Providers + Episode Tracker Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add streaming Watch Providers to movie/TV detail pages, and add a full episode-level progress tracker for TV shows with Firebase persistence.

**Architecture:** Watch Providers are a server-side TMDB fetch added to existing detail pages. Episode tracker is a new client component (`EpisodeTracker`) that fetches season data from TMDB and syncs watched episodes to a new `tv_progress` Firestore collection. Season completion is derived client-side when all episodes in a season are checked.

**Tech Stack:** Next.js 15 (App Router), TypeScript, Firebase Firestore, TMDB API, existing CSS globals (no Tailwind).

---

## Task 1: Add TMDB client functions for Watch Providers + Season episodes

**Files:**
- Modify: `src/lib/tmdb/client.ts`
- Modify: `src/types/tmdb.ts` (add new types)

**Step 1: Read existing types file**

```bash
cat src/types/tmdb.ts
```

**Step 2: Add new types to `src/types/tmdb.ts`**

Append these interfaces:

```typescript
export interface TMDBProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

export interface TMDBWatchProviders {
  link: string;
  flatrate?: TMDBProvider[];
  rent?: TMDBProvider[];
  buy?: TMDBProvider[];
}

export interface TMDBEpisode {
  id: number;
  episode_number: number;
  name: string;
  overview: string;
  air_date: string;
  still_path: string | null;
  runtime: number | null;
}

export interface TMDBSeason {
  id: number;
  season_number: number;
  name: string;
  episode_count: number;
  air_date: string;
  poster_path: string | null;
  episodes: TMDBEpisode[];
}
```

**Step 3: Add TMDB fetch functions to `src/lib/tmdb/client.ts`**

Append to the bottom of the file:

```typescript
export const getWatchProviders = async (
  mediaType: 'movie' | 'tv',
  id: string,
  region = 'US'
): Promise<{ results: Record<string, TMDBWatchProviders> }> =>
  tmdb<{ results: Record<string, TMDBWatchProviders> }>(
    `/${mediaType}/${id}/watch/providers`
  );

export const getSeasonDetails = (showId: string, seasonNumber: number) =>
  tmdb<TMDBSeason>(`/tv/${showId}/season/${seasonNumber}`);
```

**Step 4: Run check**

```bash
npm run check
```
Expected: no errors.

**Step 5: Commit**

```bash
git add src/lib/tmdb/client.ts src/types/tmdb.ts
git commit -m "feat: add TMDB watch providers and season details API functions"
```

---

## Task 2: Add Firebase functions for episode tracking

**Files:**
- Modify: `src/lib/firebase/userActions.ts`

**Step 1: Append these functions to `src/lib/firebase/userActions.ts`**

```typescript
// ── TV Episode Progress ──────────────────────────────────────────────────────

export interface WatchedEpisodeKey {
  userID: string;
  showID: string;
  seasonNumber: number;
  episodeNumber: number;
}

export const markEpisodeWatched = async (key: WatchedEpisodeKey) => {
  await addDoc(collection(db, 'tv_progress'), {
    ...key,
    watchedAt: Timestamp.now(),
  });
};

export const unmarkEpisodeWatched = async (key: WatchedEpisodeKey) => {
  const snap = await getDocs(
    query(
      collection(db, 'tv_progress'),
      where('userID', '==', key.userID),
      where('showID', '==', key.showID),
      where('seasonNumber', '==', key.seasonNumber),
      where('episodeNumber', '==', key.episodeNumber)
    )
  );
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
};

export const getWatchedEpisodesForShow = async (
  userID: string,
  showID: string
): Promise<{ seasonNumber: number; episodeNumber: number }[]> => {
  const snap = await getDocs(
    query(
      collection(db, 'tv_progress'),
      where('userID', '==', userID),
      where('showID', '==', showID)
    )
  );
  return snap.docs.map((d) => ({
    seasonNumber: d.data().seasonNumber as number,
    episodeNumber: d.data().episodeNumber as number,
  }));
};
```

**Step 2: Run check**

```bash
npm run check
```

**Step 3: Commit**

```bash
git add src/lib/firebase/userActions.ts
git commit -m "feat: add Firebase episode tracking functions (tv_progress collection)"
```

---

## Task 3: Build the WatchProviders component

**Files:**
- Create: `src/components/features/WatchProviders.tsx`
- Modify: `src/app/globals.css` (add styles)

**Step 1: Create `src/components/features/WatchProviders.tsx`**

```tsx
import { IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBWatchProviders } from '@/types/tmdb';

interface Props {
  providers: TMDBWatchProviders | null;
}

export default function WatchProviders({ providers }: Props) {
  if (!providers || (!providers.flatrate?.length && !providers.rent?.length && !providers.buy?.length)) {
    return null;
  }

  const streaming = providers.flatrate ?? [];
  const rent = providers.rent ?? [];

  return (
    <div className="watch-providers">
      {streaming.length > 0 && (
        <div className="wp-group">
          <span className="wp-label">Stream</span>
          <div className="wp-logos">
            {streaming.slice(0, 6).map((p) => (
              <a
                key={p.provider_id}
                href={providers.link}
                target="_blank"
                rel="noopener noreferrer"
                title={p.provider_name}
              >
                <img
                  src={IMG_SMALL + p.logo_path}
                  alt={p.provider_name}
                  className="wp-logo"
                  width={40}
                  height={40}
                />
              </a>
            ))}
          </div>
        </div>
      )}
      {rent.length > 0 && (
        <div className="wp-group">
          <span className="wp-label">Rent / Buy</span>
          <div className="wp-logos">
            {rent.slice(0, 4).map((p) => (
              <a
                key={p.provider_id}
                href={providers.link}
                target="_blank"
                rel="noopener noreferrer"
                title={p.provider_name}
              >
                <img
                  src={IMG_SMALL + p.logo_path}
                  alt={p.provider_name}
                  className="wp-logo wp-logo--dim"
                  width={40}
                  height={40}
                />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
```

**Step 2: Add styles to `src/app/globals.css`**

Append to the bottom:

```css
/* ── Watch Providers ───────────────────────────────────────────────── */
.watch-providers {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 12px;
}
.wp-group {
  display: flex;
  align-items: center;
  gap: 10px;
}
.wp-label {
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
  white-space: nowrap;
}
.wp-logos {
  display: flex;
  gap: 6px;
}
.wp-logo {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  object-fit: cover;
  transition: transform 0.15s, opacity 0.15s;
  border: 1px solid rgba(255,255,255,0.1);
}
.wp-logo:hover {
  transform: scale(1.1);
  opacity: 1;
}
.wp-logo--dim {
  opacity: 0.65;
}

/* ── Episode Tracker ───────────────────────────────────────────────── */
.season-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0 16px 32px;
}
.season-card {
  background: var(--bg-card, #111);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
}
.season-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  cursor: pointer;
  user-select: none;
  transition: background 0.15s;
}
.season-header:hover {
  background: rgba(255,255,255,0.04);
}
.season-check {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: border-color 0.2s, background 0.2s;
}
.season-check.done {
  background: var(--accent);
  border-color: var(--accent);
}
.season-check svg {
  width: 12px;
  height: 12px;
  stroke: #fff;
}
.season-title {
  flex: 1;
  font-weight: 600;
  font-size: 0.95rem;
}
.season-progress {
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-left: auto;
}
.season-chevron {
  width: 16px;
  height: 16px;
  color: var(--text-muted);
  transition: transform 0.2s;
}
.season-chevron.open {
  transform: rotate(180deg);
}
.mark-all-btn {
  margin: 0 16px 12px auto;
  display: block;
  background: none;
  border: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 0.72rem;
  padding: 4px 10px;
  border-radius: 6px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.mark-all-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}
.episode-list {
  border-top: 1px solid var(--border);
}
.episode-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  border-bottom: 1px solid rgba(255,255,255,0.04);
  transition: background 0.1s;
}
.episode-row:last-child {
  border-bottom: none;
}
.episode-row:hover {
  background: rgba(255,255,255,0.03);
}
.episode-still {
  width: 80px;
  height: 45px;
  border-radius: 6px;
  object-fit: cover;
  flex-shrink: 0;
  background: #1a1a1a;
}
.episode-still-placeholder {
  width: 80px;
  height: 45px;
  border-radius: 6px;
  background: #1a1a1a;
  flex-shrink: 0;
}
.episode-info {
  flex: 1;
  min-width: 0;
}
.episode-num {
  font-size: 0.68rem;
  color: var(--text-muted);
  margin-bottom: 2px;
}
.episode-name {
  font-size: 0.85rem;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.episode-cb {
  width: 20px;
  height: 20px;
  accent-color: var(--accent);
  cursor: pointer;
  flex-shrink: 0;
}
```

**Step 3: Run check**

```bash
npm run check
```

**Step 4: Commit**

```bash
git add src/components/features/WatchProviders.tsx src/app/globals.css
git commit -m "feat: add WatchProviders component and episode tracker CSS"
```

---

## Task 4: Build the EpisodeTracker client component

**Files:**
- Create: `src/components/features/EpisodeTracker.tsx`

**Step 1: Create `src/components/features/EpisodeTracker.tsx`**

```tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { useUser } from '@/context/UserContext';
import { getSeasonDetails } from '@/lib/tmdb/client';
import {
  markEpisodeWatched,
  unmarkEpisodeWatched,
  getWatchedEpisodesForShow,
} from '@/lib/firebase/userActions';
import { IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBEpisode } from '@/types/tmdb';

interface SeasonMeta {
  season_number: number;
  name: string;
  episode_count: number;
}

interface Props {
  showId: string;
  seasons: SeasonMeta[];
}

type WatchedSet = Set<string>; // `${seasonNumber}-${episodeNumber}`

const key = (s: number, e: number) => `${s}-${e}`;

export default function EpisodeTracker({ showId, seasons }: Props) {
  const { user } = useUser();
  const [watched, setWatched] = useState<WatchedSet>(new Set());
  const [openSeason, setOpenSeason] = useState<number | null>(null);
  const [episodes, setEpisodes] = useState<Record<number, TMDBEpisode[]>>({});
  const [loading, setLoading] = useState<number | null>(null);

  // Load watched episodes from Firebase on mount
  useEffect(() => {
    if (!user) return;
    getWatchedEpisodesForShow(user.uid, showId).then((list) => {
      setWatched(new Set(list.map((e) => key(e.seasonNumber, e.episodeNumber))));
    });
  }, [user, showId]);

  const toggleSeason = useCallback(
    async (seasonNum: number) => {
      if (openSeason === seasonNum) {
        setOpenSeason(null);
        return;
      }
      setOpenSeason(seasonNum);
      if (episodes[seasonNum]) return; // already loaded
      setLoading(seasonNum);
      try {
        const data = await getSeasonDetails(showId, seasonNum);
        setEpisodes((prev) => ({ ...prev, [seasonNum]: data.episodes }));
      } finally {
        setLoading(null);
      }
    },
    [openSeason, episodes, showId]
  );

  const toggleEpisode = useCallback(
    async (seasonNum: number, episodeNum: number) => {
      if (!user) return;
      const k = key(seasonNum, episodeNum);
      const isWatched = watched.has(k);

      setWatched((prev) => {
        const next = new Set(prev);
        isWatched ? next.delete(k) : next.add(k);
        return next;
      });

      const episodeKey = {
        userID: user.uid,
        showID: showId,
        seasonNumber: seasonNum,
        episodeNumber: episodeNum,
      };

      if (isWatched) {
        await unmarkEpisodeWatched(episodeKey);
      } else {
        await markEpisodeWatched(episodeKey);
      }
    },
    [user, showId, watched]
  );

  const markAllInSeason = useCallback(
    async (seasonNum: number) => {
      if (!user) return;
      const eps = episodes[seasonNum];
      if (!eps) return;
      const allWatched = eps.every((e) => watched.has(key(seasonNum, e.episode_number)));

      const updates = eps.map((e) => {
        const k = key(seasonNum, e.episode_number);
        const isCurrentlyWatched = watched.has(k);
        const episodeKey = {
          userID: user.uid,
          showID: showId,
          seasonNumber: seasonNum,
          episodeNumber: e.episode_number,
        };
        if (allWatched && isCurrentlyWatched) return unmarkEpisodeWatched(episodeKey);
        if (!allWatched && !isCurrentlyWatched) return markEpisodeWatched(episodeKey);
        return Promise.resolve();
      });

      setWatched((prev) => {
        const next = new Set(prev);
        eps.forEach((e) => {
          const k = key(seasonNum, e.episode_number);
          allWatched ? next.delete(k) : next.add(k);
        });
        return next;
      });

      await Promise.all(updates);
    },
    [user, showId, watched, episodes]
  );

  const seasonWatchedCount = (s: SeasonMeta) => {
    let count = 0;
    for (let i = 1; i <= s.episode_count; i++) {
      if (watched.has(key(s.season_number, i))) count++;
    }
    return count;
  };

  // Filter out specials (season 0) and future seasons with no air date handled upstream
  const validSeasons = seasons.filter((s) => s.season_number > 0);

  if (!user) return null;

  return (
    <div>
      <p className="section-heading">Episodes</p>
      <div className="season-list">
        {validSeasons.map((s) => {
          const watchedCount = seasonWatchedCount(s);
          const isDone = watchedCount === s.episode_count && s.episode_count > 0;
          const isOpen = openSeason === s.season_number;
          const eps = episodes[s.season_number];
          const allWatched = eps?.every((e) => watched.has(key(s.season_number, e.episode_number)));

          return (
            <div key={s.season_number} className="season-card">
              <div className="season-header" onClick={() => toggleSeason(s.season_number)}>
                <div className={`season-check ${isDone ? 'done' : ''}`}>
                  {isDone && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  )}
                </div>
                <span className="season-title">{s.name}</span>
                <span className="season-progress">
                  {watchedCount} / {s.episode_count}
                </span>
                <svg
                  className={`season-chevron ${isOpen ? 'open' : ''}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>

              {isOpen && (
                <>
                  {loading === s.season_number ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      Loading episodes…
                    </div>
                  ) : eps ? (
                    <>
                      <button
                        className="mark-all-btn"
                        onClick={() => markAllInSeason(s.season_number)}
                      >
                        {allWatched ? 'Unmark all' : 'Mark all watched'}
                      </button>
                      <div className="episode-list">
                        {eps.map((ep) => {
                          const isWatched = watched.has(key(s.season_number, ep.episode_number));
                          return (
                            <div key={ep.episode_number} className="episode-row">
                              {ep.still_path ? (
                                <Image
                                  src={IMG_SMALL + ep.still_path}
                                  alt={ep.name}
                                  width={80}
                                  height={45}
                                  className="episode-still"
                                />
                              ) : (
                                <div className="episode-still-placeholder" />
                              )}
                              <div className="episode-info">
                                <div className="episode-num">E{ep.episode_number}</div>
                                <div className="episode-name">{ep.name}</div>
                              </div>
                              <input
                                type="checkbox"
                                className="episode-cb"
                                checked={isWatched}
                                onChange={() => toggleEpisode(s.season_number, ep.episode_number)}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : null}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

**Step 2: Run check**

```bash
npm run check
```

**Step 3: Commit**

```bash
git add src/components/features/EpisodeTracker.tsx
git commit -m "feat: add EpisodeTracker client component with Firebase sync"
```

---

## Task 5: Wire Watch Providers into movie detail page

**Files:**
- Modify: `src/app/movies/[id]/page.tsx`

**Step 1: Read the file first**

```bash
cat src/app/movies/\[id\]/page.tsx
```

**Step 2: Add to the import at the top**

```typescript
import { getWatchProviders } from '@/lib/tmdb/client';
import WatchProviders from '@/components/features/WatchProviders';
```

**Step 3: Add `getWatchProviders` to the `Promise.all` fetch**

```typescript
const [movie, credits, similar, providersData] = await Promise.all([
  getMovie(id),
  getMovieCast(id),
  getSimilarMovies(id).catch(() => ({ results: [] })),
  getWatchProviders('movie', id).catch(() => ({ results: {} })),
]);
const providers = providersData.results?.US ?? null;
```

**Step 4: Add `<WatchProviders>` in JSX, below `<AddToListButton>`**

```tsx
<AddToListButton mediaId={id} title={movie.title} mediaType="movie" poster={movie.poster_path} />
<WatchProviders providers={providers} />
```

**Step 5: Run check**

```bash
npm run check
```

**Step 6: Commit**

```bash
git add src/app/movies/[id]/page.tsx
git commit -m "feat: show watch providers on movie detail page"
```

---

## Task 6: Wire Watch Providers + EpisodeTracker into TV detail page

**Files:**
- Modify: `src/app/tv/[id]/page.tsx`

**Step 1: Add imports at top**

```typescript
import { getWatchProviders } from '@/lib/tmdb/client';
import WatchProviders from '@/components/features/WatchProviders';
import EpisodeTracker from '@/components/features/EpisodeTracker';
```

**Step 2: Add `getWatchProviders` to `Promise.all`**

```typescript
const [show, credits, similar, providersData] = await Promise.all([
  getShow(id),
  getShowCast(id),
  getSimilarShows(id).catch(() => ({ results: [] })),
  getWatchProviders('tv', id).catch(() => ({ results: {} })),
]);
const providers = providersData.results?.US ?? null;
```

**Step 3: Add `<WatchProviders>` below `<AddToListButton>` in `detail-info`**

```tsx
<AddToListButton mediaId={id} title={show.name} mediaType="tv" />
<WatchProviders providers={providers} />
```

**Step 4: Add `<EpisodeTracker>` below the Cast section (before Similar Shows)**

```tsx
<EpisodeTracker
  showId={id}
  seasons={show.seasons ?? []}
/>
```

Note: `show.seasons` is an array of season objects returned by TMDB's `/tv/{id}` endpoint. Confirm the field exists in `TMDBShow` type; add it if missing:

```typescript
// In src/types/tmdb.ts, inside TMDBShow interface:
seasons?: { season_number: number; name: string; episode_count: number }[];
```

**Step 5: Run check**

```bash
npm run check
```

**Step 6: Commit**

```bash
git add src/app/tv/[id]/page.tsx src/types/tmdb.ts
git commit -m "feat: show watch providers and episode tracker on TV detail page"
```

---

## Task 7: Final verification

**Step 1:** Run dev server and open a TV show detail page. Verify:
- Watch Provider logos appear in the detail info section
- Episode accordion renders all seasons
- Clicking a season loads episodes with stills
- Checking all episodes in a season shows the green checkmark on the season header
- "Mark all watched" / "Unmark all" button works
- Refresh page — checked episodes persist (Firebase)

**Step 2:** Open a movie detail page. Verify Watch Providers appear.

**Step 3:** Run final check

```bash
npm run check:full
```

**Step 4: Final commit if clean**

```bash
git commit --allow-empty -m "feat: watch providers + episode tracker — complete"
```
