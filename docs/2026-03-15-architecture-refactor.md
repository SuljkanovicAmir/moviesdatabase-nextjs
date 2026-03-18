# Architecture Refactor — Separation of Concerns

**Date:** 2026-03-15

## What Was Built

Full separation-of-concerns refactor: Zustand replaces React Context state, TMDB client split into domain modules with proper caching, all domain interfaces moved to `src/types/`, movies/TV listing pages converted to Server Components with ISR, shared utilities extracted.

## Files Changed

### New files
- `src/lib/tmdb/base.ts` — core `tmdb()` fetch fn + image constants
- `src/lib/tmdb/movies.ts` — movie-specific fetchers
- `src/lib/tmdb/shows.ts` — TV show-specific fetchers
- `src/lib/tmdb/people.ts` — cast/person fetchers
- `src/lib/tmdb/search.ts` — searchMulti, discoverMovies/Shows, DiscoverParams
- `src/lib/tmdb/poster-utils.ts` — enrichPosters (was duplicated in UserContext + FriendActivity)
- `src/lib/firebase/normalizers.ts` — normalizeWatched, normalizeWatchlist
- `src/store/userStore.ts` — Zustand store (replaces Context state)
- `src/hooks/useFriendFeed.ts` — friend feed Firebase hook
- `src/components/shared/Skeletons.tsx` — SkeletonRow + SkeletonGrid (was duplicated in movies + tv pages)
- `src/app/movies/MoviesClient.tsx` — genre filter client component
- `src/app/tv/TVClient.tsx` — genre filter client component
- `src/types/feed.ts` — FeedItem
- `src/types/omdb.ts` — OmdbData
- `src/types/mood.ts` — MoodResult, MoodApiResponse

### Modified files
- `src/lib/tmdb/client.ts` — now a barrel re-export (backward compat preserved)
- `src/lib/utils.ts` — added chunkArray, formatTimestamp
- `src/types/tmdb.ts` — added TMDBSeasonMeta, DiscoverResult
- `src/types/user.ts` — added MediaMeta, WatchedEpisodeKey, Review
- `src/app/movies/page.tsx` — converted to Server Component (revalidate: 1800)
- `src/app/tv/page.tsx` — converted to Server Component (revalidate: 1800)
- `src/context/UserContext.tsx` — now only holds Firebase listeners + auth actions; writes to Zustand store
- `src/components/features/FriendActivity.tsx` — uses useFriendFeed hook
- `src/components/features/EpisodeTracker.tsx` — uses TMDBSeasonMeta from types
- `src/components/features/CommentsSection.tsx` — uses Review from types/user
- `src/app/api/mood/route.ts` — uses MoodResult/MoodApiResponse from types/mood
- `src/lib/firebase/userActions.ts` — uses MediaMeta/WatchedEpisodeKey from types/user
- `src/lib/omdb/client.ts` — uses OmdbData from types/omdb
- `src/app/discover/page.tsx` — uses TMDBGenre + DiscoverResult from types/tmdb

## Key Patterns / Decisions

- **Caching fix**: `client.ts` had `cache: "no-store"` on ALL calls. Now: genres=24h, listings=30min, details=1h, search=no-store.
- **Zustand compat shim**: `useUser()` still works in all 12 consumer components unchanged — it reads from `useUserStore()` and adds auth actions from a thin UserContext. Components can opt into selectors (`useUserStore(s => s.watched)`) for granular subscriptions.
- **Barrel pattern**: `client.ts` kept as a re-export barrel so zero import paths broke across the app.
- **Props interfaces stay co-located** with their component — only domain/shared interfaces moved to `src/types/`.
- **Build output**: `/movies` and `/tv` now show `30m 1y` ISR cache in Next.js build output.
