# Cineboxd V2 — Design Document
Date: 2026-03-07

## Overview

Full rewrite of the Cineboxd movie/TV tracking app on a new branch (`refactor/v2`). Modernize the stack, fix all known bugs, move credentials to env vars, and add three new features: reviews/notes, stats page, and friends activity feed. Keep the existing visual aesthetic; modernize the implementation.

## Approach

Option A — Big Bang Rewrite on a fresh branch. Scaffold a new Next.js 15 + TypeScript + Tailwind project, port all features, add new ones, then merge when complete.

## Stack

| Layer | Current | New |
|---|---|---|
| Framework | Next.js 13.2.4 (JS) | Next.js 15 (TypeScript) |
| Styling | Single monolithic CSS | Tailwind CSS + shadcn/ui |
| Auth/DB/Storage | Firebase 9 | Firebase 11 |
| State | React Context (buggy) | React Context (cleaned up) |
| Data source | TMDB REST | TMDB REST (same) |
| Fonts | @next/font (deprecated) | next/font (built-in) |

## Folder Structure

```
src/
  app/
    (auth)/
      signin/page.tsx
      signup/page.tsx
    (main)/
      page.tsx                     # home
      movies/page.tsx
      tv/page.tsx
      search/page.tsx
      movie/[id]/page.tsx
      movie/[id]/cast/page.tsx
      movie/[id]/similar/page.tsx
      tv/[id]/page.tsx
      tv/[id]/similar/page.tsx
      cast/[id]/page.tsx
      [username]/page.tsx          # profile
      [username]/stats/page.tsx    # new: stats
      feed/page.tsx                # new: friends feed
    layout.tsx                     # server component, metadata API
  components/
    ui/                            # shadcn primitives
    layout/
      Header.tsx
    media/
      MediaCard.tsx
      Trending.tsx
      MediaGrid.tsx
      ScrollButtons.tsx
    profile/
      ProfileHeader.tsx
      ProfileFeed.tsx
      WatchedContent.tsx
      WatchlistContent.tsx
      Editor.tsx
    features/
      AddToListButton.tsx
      AddToWatchedForm.tsx         # now includes notes field
      ReviewCard.tsx               # new
      StatsChart.tsx               # new
      FriendActivity.tsx           # new
    shared/
      Loading.tsx
      Toast.ts
      Pagination.tsx
  lib/
    firebase/
      config.ts                    # reads from env vars only
      auth.ts
      db.ts
      storage.ts
    tmdb/
      client.ts                    # typed fetch helpers
      types.ts                     # TMDB response types
  context/
    UserContext.tsx                # cleaned up singleton init
  types/
    user.ts
    media.ts
```

## Architecture Decisions

### Server Components by Default
TMDB data fetches happen in server components (RSC) for SEO and performance. Only components requiring interactivity or Firebase real-time listeners are client components (`"use client"`).

### Firebase as Singleton
`initializeApp()` called once in `lib/firebase/config.ts`, exported as a singleton. No more re-initialization inside React providers.

### Credentials via Environment Variables
All Firebase config and TMDB API key moved to `.env.local`. Nothing hardcoded in source.

```env
NEXT_PUBLIC_TMDB_API_KEY=
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

## Bug Fixes

| Bug | Fix |
|---|---|
| `layout.tsx` is a client component | Convert to server component, use `metadata` export for page title |
| Firebase re-initialized on every render | Singleton in `lib/firebase/config.ts` |
| Firebase credentials hardcoded in source | Move to `.env.local` |
| Search stale closure | Debounced `useEffect` watching `query` state |
| Follow button non-functional | Wire up Firestore `arrayUnion` / `arrayRemove` |
| `loggedIn` always true after load | Fix derived state logic in UserContext |
| `imageLoad` never called in Header | Fix `onLoad={imageLoad}` (was `onLoad={() => imageLoad}`) |
| Sign-out reloads page | Remove `window.location.reload()`, just `router.push('/')` |
| All home components disable SSR | Use RSC for data fetching, remove `ssr: false` where unnecessary |

## Removed Dependencies

- `react-router-dom` — not needed in Next.js
- `react-helmet` — replaced by Next.js metadata API
- `@next/font` — merged into `next/font` since Next.js 13.2
- `dotenv-webpack` — not needed with Next.js built-in env support
- `@netlify/plugin-nextjs` — deployment-specific, removed from devDeps
- `encoding` — no longer needed

## New Dependencies

- `tailwindcss` + `@tailwindcss/typography`
- `shadcn/ui` (select components as needed)
- `firebase` ^11.x

## New Features

### 1. Reviews / Notes
When a user marks a film as watched via `AddToWatchedForm`, they can optionally write a short note/review.

**Firestore shape:**
```ts
// users/{uid}
watched: Array<{
  id: number        // TMDB id
  title: string
  poster: string
  mediaType: 'movie' | 'tv'
  watchedAt: Timestamp
  note?: string     // new
}>
```

Notes appear on the profile feed under each watched item. Other users can see notes on public profiles.

### 2. Stats Page (`/{username}/stats`)
Computed client-side from the user's `watched[]` array. No extra Firestore reads.

Sections:
- Total films watched / total episodes
- Estimated total runtime (minutes from TMDB data, cached)
- Top 5 genres (bar chart)
- Films per month (line/bar chart, last 12 months)
- Longest streak (consecutive days with a watch)

Library: native `<canvas>` or lightweight chart lib (e.g. `recharts` — already small).

### 3. Friends Activity Feed (`/feed`)
Shows recent watched activity from users the current user follows.

**Data flow:**
1. Read `currentUser.follows[]` from context
2. Firestore query: `where(documentId(), 'in', follows)` (max 30 follows per query batch)
3. Merge and sort all `watched[]` arrays by `watchedAt` descending
4. Render as a timeline feed

Each feed item shows: avatar, username, movie poster, title, watchedAt time, note (if any).

## Visual Design

Keep the existing Cineboxd aesthetic. Tailwind implements the same dark background, card layout, and typography. shadcn/ui provides accessible primitives (dialogs, buttons, inputs) styled to match. No visual redesign in this pass — future option: dark cinematic theme (Letterboxd-style).

## Milestones

1. Scaffold repo, install deps, configure Tailwind + shadcn, set up env vars
2. Firebase singleton + UserContext cleanup + auth pages
3. Root layout (server), Header, home page (RSC trending + sections)
4. Movie detail, TV detail, cast pages
5. Search page (debounced, fixed)
6. Profile page + watchlist/watched tabs + follow functionality
7. AddToWatchedForm with notes
8. Friends feed page
9. Stats page

## Future Roadmap (Out of Scope for V2)

- Star ratings (1-5) per watched item
- Custom curated lists
- Genre/year/rating filters in search
- Dark cinematic theme toggle
- Supabase migration for relational queries
