# Detail Page Tabs — More Like This / About / Reviews

**Date:** 2026-03-15

## What was built
Replaced the flat detail page layout (cast + similar as standalone sections) with a three-tab interface: **More Like This** (similar titles grid), **About** (languages, round cast row, backdrop gallery with lightbox), and **Reviews** (reviews from the `watched` collection). Works on both mobile and desktop.

## Files changed
- `src/app/movie/[id]/page.tsx` — fetch images, pass data to DetailTabs
- `src/app/tv/[id]/page.tsx` — same; EpisodeTracker stays above tabs
- `src/components/features/DetailTabs.tsx` — NEW: client tab component
- `src/components/features/CommentsSection.tsx` — NEW: reads reviews from `watched`
- `src/components/features/GalleryLightbox.tsx` — NEW: full-screen image viewer
- `src/components/media/CastRow.tsx` — added `variant="round"` (horizontal circular scroll)
- `src/lib/tmdb/client.ts` — added `getImages()` for backdrop gallery
- `src/lib/firebase/userActions.ts` — added `name` field to `addToWatched`
- `src/types/tmdb.ts` — added `TMDBLanguage`, `spoken_languages` to Movie + Show
- `src/app/globals.css` — tab bar, about meta, gallery, lightbox, cast-round, comments styles

## Key patterns / decisions
- **DetailTabs is a client component** receiving all pre-fetched data as props from server pages — avoids client-side fetching for tab content
- **Reviews = watched collection** — no separate reviews/comments collection; reviews are just watched entries with a non-empty `review` field, filtered client-side
- **CastRow variant prop** — `variant="round"` for About tab (horizontal circular scroll), `variant="poster"` (default) for everywhere else
- **Gallery lightbox** — shows 9 preview thumbnails in grid; clicking any or "See all N" opens full-screen lightbox with keyboard nav (ESC/arrows)
- **spoken_languages** used for both Subtitles and Audio Track rows in About tab (TMDB doesn't separate the two)
- **name field** added to `addToWatched` writes so reviews show correct author in the Reviews tab
