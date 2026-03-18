# Phase 1: Enrichment Sprint (2026-03-17)

Four features shipped to make detail pages feel complete.

## Feature 1: Content Ratings Badges

PG-13 / R / TV-MA pill badges on movie and TV detail pages, next to the year/runtime metadata.

- **Data:** OMDb `Rated` field (already fetched, was unused)
- **Files:** `movie/[id]/page.tsx`, `tv/[id]/page.tsx`, `globals.css`
- **CSS:** `.content-rating-badge` — outlined pill, no fill

## Feature 2: Budget, Revenue & ROI

TMDB `budget` and `revenue` displayed in ScoresPanel on movie detail pages.

- **Data:** TMDB fields (added to TMDBMovie type), OMDb BoxOffice (already present)
- **Display:** Budget ($ icon), Revenue (uptrend icon), ROI multiplier in green
- **Files:** `types/tmdb.ts`, `ScoresPanel.tsx`, `movie/[id]/page.tsx`, `globals.css`
- **Pattern:** `formatMoney(num)` helper for TMDB numeric values; existing `formatBoxOffice(str)` kept for OMDb strings

## Feature 3: Merged Recommendations

"More Like This" tab now uses TMDB `/recommendations` (algorithmic, higher quality) merged with `/similar`.

- **Data:** New TMDB endpoints `/movie/{id}/recommendations`, `/tv/{id}/recommendations`
- **Merge logic:** Recommendations first, similar fills remaining, deduplicated by ID via Set
- **Files:** `movies.ts`, `shows.ts`, `client.ts`, both detail pages
- **New functions:** `getMovieRecommendations()`, `getShowRecommendations()`

## Feature 4: Extended Person Pages

`/cast/[id]` now shows TV credits + crew roles (directing, writing), not just movie acting.

- **Data:** TMDB `/person/{id}/tv_credits` (new), `/person/{id}/movie_credits` (now includes crew)
- **Display:** Movies section + TV Shows section, each with cast + crew entries deduplicated
- **Crew filter:** Director, Writer, Screenplay (movies); Director, Writer, Creator, Executive Producer (TV)
- **Conditional labels:** Directors/writers see role labels under cards; section titled "Filmography" vs "Movies"
- **Files:** `types/tmdb.ts`, `people.ts`, `client.ts`, `cast/[id]/page.tsx`, `globals.css`
- **New types:** `TMDBCrewCredit`
- **New functions:** `getCastTVCredits()`

## New Types

- `TMDBCrewCredit` — crew credit with job, department, poster_path
- `TMDBMovie.budget`, `TMDBMovie.revenue` — optional number fields

## New TMDB Client Functions

- `getMovieRecommendations(id)` — `/movie/{id}/recommendations`
- `getShowRecommendations(id)` — `/tv/{id}/recommendations`
- `getCastTVCredits(id)` — `/person/{id}/tv_credits`

## New CSS Classes

- `.content-rating-badge` — outlined pill for content ratings
- `.score-roi` — green text for ROI display
- `.cast-filmography-role` — muted text for crew role under cards
