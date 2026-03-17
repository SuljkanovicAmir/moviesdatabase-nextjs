# Phase 1: Enrichment Sprint — Design Document

**Date:** 2026-03-17
**Branch:** `feature/phase1-enrichment`
**Goal:** Make detail pages feel complete with 4 low-effort, high-polish features.

---

## Feature 1: Content Ratings Badges (PG-13, R, TV-MA)

**Data source:** OMDb `Rated` field — already fetched via `getOmdbData()`, currently unused.

**Design:**
- Display as a small outlined pill badge on detail pages, next to the release year / runtime metadata line
- Example: "2024 · 2h 28m · Drama · `R`"
- New CSS class `.content-rating-badge` — border + text, no fill, matches cinematic aesthetic
- No rating on media cards (would require N OMDb calls per listing page — not worth it)
- Only render when `omdbData.Rated` exists and is not "N/A"

**Files to modify:**
- `src/app/movie/[id]/page.tsx` — render badge in metadata line
- `src/app/tv/[id]/page.tsx` — render badge in metadata line
- `src/app/globals.css` — `.content-rating-badge` style

---

## Feature 2: Merged Recommendations ("More Like This" Upgrade)

**Data source:** TMDB `/movie/{id}/recommendations` + `/tv/{id}/recommendations` (new) merged with existing `/similar`.

**Design:**
- Add `getMovieRecommendations(id)` to `src/lib/tmdb/movies.ts`
- Add `getShowRecommendations(id)` to `src/lib/tmdb/shows.ts`
- In detail pages, fetch recommendations + similar in parallel via `Promise.all()`
- Merge: deduplicate by ID, recommendations first, then similar fills remaining slots
- Display in existing "More Like This" tab via MediaGrid — no new tab
- Fallback: if recommendations empty (rare titles), similar-only seamlessly

**Files to modify:**
- `src/lib/tmdb/movies.ts` — add `getMovieRecommendations()`
- `src/lib/tmdb/shows.ts` — add `getShowRecommendations()`
- `src/app/movie/[id]/page.tsx` — fetch both, merge, pass to DetailTabs
- `src/app/tv/[id]/page.tsx` — same
- `src/components/features/DetailTabs.tsx` — no change needed (receives merged array)

---

## Feature 3: Box Office / Budget Display

**Data source:** TMDB `budget` + `revenue` fields (already returned by API, not typed). OMDb `BoxOffice` already displayed.

**Design:**
- Add `budget?: number` and `revenue?: number` to `TMDBMovie` interface
- Display in ScoresPanel below existing scores: "Budget: $35M · Revenue: $350M · ROI: 10x"
- Reuse `formatBoxOffice`-style formatting ($M / $B shorthand)
- Only show when values > 0 (many films have 0/null)
- Movie-only — TV shows don't have budget/revenue on TMDB
- Keep existing OMDb BoxOffice (US domestic) alongside TMDB global revenue

**Files to modify:**
- `src/types/tmdb.ts` — add `budget`, `revenue` to TMDBMovie
- `src/components/features/ScoresPanel.tsx` — render budget/revenue/ROI row

---

## Feature 4: Director/Writer Pages (Extend Cast Route)

**Data source:** TMDB `/person/{id}/tv_credits` (new) + existing `/person/{id}/movie_credits`.

**Design:**
- Add `getCastTVCredits(id)` to `src/lib/tmdb/people.ts`
- Fetch movie + TV credits in parallel on `/cast/[id]` page
- Display two sections: **Movies** and **TV Shows** (each as horizontal scroll of MediaCards)
- Show both cast AND crew credits per section (currently only cast)
- Use `known_for_department` to label person as "Director", "Writer", "Actor" etc.
- Add subtitle under person name showing primary department
- Deduplicate entries where person appears as both cast and crew on same title

**Files to modify:**
- `src/lib/tmdb/people.ts` — add `getCastTVCredits()`
- `src/app/cast/[id]/page.tsx` — fetch TV credits, render sections, show crew roles
- `src/types/tmdb.ts` — add crew credit type if needed
- `src/app/globals.css` — section heading styles if needed

---

## Build Order

1. **Content Ratings Badges** — smallest change, immediate polish
2. **Box Office / Budget** — small type + component change
3. **Merged Recommendations** — new TMDB functions + merge logic
4. **Director/Writer Pages** — largest scope, new data + layout changes

Each feature is independent — can be built and verified in isolation.

## Verification

After each feature: `npm run check` (lint + typecheck).
After all 4: `npm run check:full` (lint + typecheck + build).
