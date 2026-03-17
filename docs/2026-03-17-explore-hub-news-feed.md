# Explore Hub + RSS News Feed (2026-03-17)

## What Was Built

Repurposed the `/discover` route into a tabbed **Explore hub** with three sections: News (RSS aggregator), Discover (existing filters), and Upcoming (placeholder). Navigation labels changed from "Discover" to "Explore" in both bottom nav and header.

The News tab aggregates articles from 6 film-focused RSS sources (Deadline, Variety, Collider, IndieWire, The Film Stage, Screen Rant), parsed server-side with zero npm dependencies. Client-side filter chips allow filtering by Movies, TV, Awards, and Reviews via keyword matching.

## Files Changed

**New:**
- `src/types/news.ts` — NewsArticle + NewsFilter types
- `src/lib/news/feeds.ts` — RSS feed config, fetch, XML parsing, entity decoding
- `src/app/discover/DiscoverClient.tsx` — extracted existing discover filter page
- `src/app/discover/ExploreHub.tsx` — tabbed hub component (News / Discover / Upcoming)
- `docs/plans/2026-03-17-explore-hub-news-feed.md` — design doc

**Modified:**
- `src/app/discover/page.tsx` — converted to Server Component (fetches RSS, revalidate: 900)
- `src/app/globals.css` — explore tabs, news cards, responsive styles
- `src/components/layout/BottomNav.tsx` — "Discover" → "Explore" + new icon
- `src/components/layout/Header.tsx` — "Discover" → "Explore"

## Key Patterns

- RSS XML parsed with regex, no `rss-parser` or `xml2js` dependency — keeps bundle lean
- Must decode **both** named (`&amp;`) and numeric (`&#8217;`) HTML entities in RSS content — initial build missed numeric entities causing garbled titles
- Tab state stored in URL search params (`?tab=news`) for shareability
- Server-side fetch with `revalidate: 900` (15 min ISR) — no client-side RSS fetching
- `unoptimized` prop on `<Image>` for external RSS images (unknown domains)
