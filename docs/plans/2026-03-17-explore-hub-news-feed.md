# Explore Hub + News Feed — Design Doc

**Date:** 2026-03-17
**Status:** Approved
**Branch:** `feature/explore-news-feed`

---

## Summary

Repurpose the existing `/discover` route into an **Explore hub** with tabbed sections: **News**, **Discover** (existing filters), and **Upcoming** (future). Add an RSS-based entertainment news feed as the first tab. Rename "Discover" to "Explore" in bottom nav + header.

---

## Architecture

### File Structure

```
src/
  app/discover/
    page.tsx                → Server Component: fetches RSS + passes to client
    DiscoverClient.tsx      → Existing discover filters (extracted, renamed)
    ExploreHub.tsx          → Client Component: tab switcher + lazy content
  lib/news/
    feeds.ts                → RSS feed config, fetch + parse logic
  types/
    news.ts                 → NewsArticle interface
```

### Data Flow

```
                        Server Component (page.tsx)
                               │
                    ┌──────────┼──────────┐
                    │          │          │
              fetch RSS    (static)   (future)
              6 sources     pass       pass
                    │       genres      upcoming
                    ▼          │          │
                 ExploreHub.tsx (client)
                    │
          ┌────────┼────────┐
          │        │        │
       News    Discover   Upcoming
       tab      tab        tab
       (RSS)   (existing)  (future)
```

### Server Component: `discover/page.tsx`

- Fetches RSS feeds at build/revalidation time (`revalidate: 900` = 15 min)
- Fetches genre lists (already does this for discover)
- Passes both to `ExploreHub` client component
- Error-resilient: each feed fails independently, page still renders

### Client Component: `ExploreHub.tsx`

- Tab bar at top using `genre-chip` style (reuse existing CSS)
- Tabs: **News** | **Discover** | **Upcoming** (disabled/coming soon)
- Default active tab: **News** (most frequent use case)
- Tab state in URL search param (`?tab=news`, `?tab=discover`) for shareability
- Lazy rendering: only mount active tab content

### Extracted: `DiscoverClient.tsx`

- Move existing `discover/page.tsx` filter logic into this component
- Zero functional changes — just extract into its own file
- Receives genres as props (already does)

---

## RSS News Feed

### Sources (Film-Focused + Cinephile)

```typescript
// src/lib/news/feeds.ts
export const NEWS_FEEDS = [
  { id: 'deadline',    name: 'Deadline',       url: 'https://deadline.com/feed/',       category: 'industry' },
  { id: 'variety',     name: 'Variety',        url: 'https://variety.com/feed/',        category: 'industry' },
  { id: 'collider',    name: 'Collider',       url: 'https://collider.com/feed/',       category: 'movies-tv' },
  { id: 'indiewire',   name: 'IndieWire',      url: 'https://www.indiewire.com/feed/',  category: 'cinephile' },
  { id: 'filmstage',   name: 'The Film Stage', url: 'https://thefilmstage.com/feed/',   category: 'cinephile' },
  { id: 'screenrant',  name: 'Screen Rant',    url: 'https://screenrant.com/feed/',     category: 'movies-tv' },
] as const;
```

### Parsing Strategy

- Use built-in `fetch()` + regex-based XML extraction (no npm dependency)
- Extract: `<title>`, `<link>`, `<description>`, `<pubDate>`, `<media:thumbnail>` or `<media:content>`
- Normalize into `NewsArticle` interface
- Merge all feeds, sort by date descending, deduplicate by title similarity
- Cap at 50 articles per fetch

### NewsArticle Interface

```typescript
// src/types/news.ts
export interface NewsArticle {
  id: string;            // hash of url
  title: string;
  url: string;
  description: string;   // first ~150 chars, stripped HTML
  source: string;        // "Deadline", "Variety", etc.
  sourceId: string;      // "deadline", "variety", etc.
  publishedAt: string;   // ISO date string
  imageUrl?: string;     // from media:thumbnail or media:content
}
```

### Filter Chips (inside News tab)

- **All** (default)
- **Movies** — keyword match in title/description: "movie", "film", "box office", "trailer", "theater"
- **TV** — keyword match: "tv", "series", "season", "episode", "show", "streaming"
- **Awards** — keyword match: "oscar", "emmy", "golden globe", "cannes", "sundance", "bafta", "award"
- **Reviews** — keyword match: "review", "critic", "rated", "stars out of"

Client-side filtering only — no re-fetch needed.

---

## UI Design

### Tab Bar

```
┌─────────────────────────────────────────────┐
│  [ News ]    [ Discover ]    [ Upcoming ]   │
│   active       inactive       disabled      │
└─────────────────────────────────────────────┘
```

- Reuse `.genre-chip` / `.genre-chip.active` CSS
- Active tab: solid accent background
- Disabled tab: dimmed, "Coming Soon" tooltip

### News Article Card

```
Desktop (side by side):
┌──────────────────────────────────────────────┐
│ ┌─────────┐                                  │
│ │  image  │  Deadline · 2h ago               │
│ │ 160×90  │  Article Title Goes Here and     │
│ │         │  Can Wrap to Two Lines Max       │
│ └─────────┘  Brief excerpt from the article  │
│              description text clipped...      │
└──────────────────────────────────────────────┘

Mobile (stacked):
┌──────────────────────────────┐
│ ┌──────────────────────────┐ │
│ │       image (full width) │ │
│ │         16:9 ratio       │ │
│ └──────────────────────────┘ │
│ Deadline · 2h ago            │
│ Article Title Goes Here      │
│ Brief excerpt clipped...     │
└──────────────────────────────┘
```

### Styling

- Card: dark background (`var(--bg-card, rgba(255,255,255,0.03))`), subtle border
- Hover: glass effect (existing `.glass` hover pattern)
- Source name: `var(--accent)` color, small caps
- Time: `var(--text-muted)`, relative format ("2h ago", "Yesterday")
- Title: `var(--font-dm-sans)`, bold, 2-line clamp
- Excerpt: `var(--text-secondary)`, 2-line clamp
- Image: rounded corners, fallback gradient if no image (IndieWire)
- Opens in new tab (`target="_blank" rel="noopener"`)

### Skeleton Loading

- 6 skeleton cards matching article card shape
- Reuse existing `.skeleton` / `.skeleton-text` classes

---

## Navigation Changes

### Bottom Nav

```
Before:  Home | Movies | TV | Discover | Profile
After:   Home | Movies | TV | Explore  | Profile
```

- Change label "Discover" → "Explore"
- Change icon: compass → telescope/explore icon
- Link stays `/discover` (no route change needed)

### Header Nav

```
Before:  Logo  Movies  TV Shows  Discover  [Feed]  ...
After:   Logo  Movies  TV Shows  Explore   [Feed]  ...
```

- Change label "Discover" → "Explore"
- Link stays `/discover`

---

## Implementation Plan

### Step 1: Types + RSS lib (`lib/news/` + `types/news.ts`)
- Create `NewsArticle` interface
- Create `feeds.ts` with feed config + `fetchAllNews()` function
- XML parsing via regex (no dependencies)

### Step 2: Extract discover filters (`DiscoverClient.tsx`)
- Move existing `page.tsx` client code into `DiscoverClient.tsx`
- Keep all functionality identical

### Step 3: Server component + ExploreHub
- New `page.tsx` as Server Component (fetch RSS + genres)
- New `ExploreHub.tsx` with tab switcher
- News tab renders article cards
- Discover tab renders `DiscoverClient`

### Step 4: News article cards + filter chips
- Article card component with responsive layout
- Filter chips (All, Movies, TV, Awards, Reviews)
- Relative time display
- Skeleton loading state

### Step 5: CSS in globals.css
- `.explore-tabs` — tab bar
- `.news-card` — article card (desktop + mobile)
- `.news-filter-chips` — category filters
- `.news-skeleton` — loading skeleton

### Step 6: Navigation updates
- Bottom nav: "Discover" → "Explore" label + icon
- Header: "Discover" → "Explore" label

### Step 7: Verify + polish
- `npm run check` — lint + typecheck
- Test all tabs, filters, responsive layout
- Test RSS feed failure resilience

---

## What We're NOT Building (YAGNI)

- No RSS caching layer beyond Next.js revalidation
- No "save article" or "read later" functionality
- No article detail view (opens source in new tab)
- No user preferences for sources (all sources shown, filter by category)
- No Upcoming tab content yet (just disabled chip)
- No npm dependencies for RSS parsing
