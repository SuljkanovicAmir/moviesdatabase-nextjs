# Cineboxd Modern Redesign — Design Document
**Date:** 2026-03-13
**Approach:** Apple TV+ / Netflix hybrid — dark cinematic, content-first

---

## 1. Color & Typography System

### Color Tokens
```css
--bg-base:        #0d0d0d
--bg-surface:     #141414
--bg-elevated:    #1c1c1e
--text-primary:   #ffffff
--text-secondary: #8e8e93
--text-tertiary:  #48484a
--accent:         #e5191e
--border:         rgba(255,255,255,0.08)
```

### Typography
- Font: `-apple-system, 'Inter', sans-serif` (Inter via `next/font`)
- Hero title: `56px / weight 700 / letter-spacing: -0.02em`
- Section headers: `18px / weight 600 / letter-spacing: 0.08em / uppercase`
- Card title: `14px / weight 500`
- Metadata: `12px / weight 400 / color: var(--text-secondary)`
- Body/bio: `15px / line-height: 1.7`

### Header
- `backdrop-filter: blur(20px) saturate(180%)`
- `border-bottom: 1px solid var(--border)`

### Liquid Glass Material System
Liquid Glass is the primary surface material for elevated UI elements (cards, modals, chips, score panels, section containers). It blurs and color-shifts content behind it, with a subtle light refraction highlight at the top edge.

**CSS tokens (add to `:root`):**
```css
--glass-bg:       rgba(255, 255, 255, 0.05);
--glass-border:   rgba(255, 255, 255, 0.10);
--glass-blur:     blur(20px) saturate(180%);
--glass-sheen:    inset 0 1px 0 rgba(255, 255, 255, 0.12);
--glass-shadow:   0 4px 24px rgba(0, 0, 0, 0.4);
```

**Base glass class:**
```css
.glass {
  background: var(--glass-bg);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  border: 1px solid var(--glass-border);
  border-top-color: rgba(255, 255, 255, 0.15); /* lighter top = light hits top edge */
  box-shadow: var(--glass-sheen), var(--glass-shadow);
}
.glass:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.15);
}
```

**Apply liquid glass to:**
- Score cards (IMDb / RT / Metacritic)
- Modal backdrop + modal box
- Watch provider chips
- Detail section separators / info blocks
- Bottom nav bar
- Header (already uses blur — upgrade to include sheen)

**Do NOT apply to:**
- Poster cards (opaque is intentional — content is the focus)
- Page backgrounds
- Text elements

---

## 2. Components

### Poster Cards
- `border-radius: 8px`, no border at rest
- Hover: `scale(1.06) translateY(-4px)` with spring ease `cubic-bezier(0.34, 1.56, 0.64, 1) 250ms`
- Title + year fade in below on hover

### Carousel Arrows
- Replace raw `‹ ›` text with styled SVG circle buttons
- Semi-transparent dark bg, white icon
- Desktop: appear on carousel hover only
- Mobile: always visible

### Section Headers
- Keep red left-border style
- Upgrade to Inter semibold + uppercase letter-spacing

### Empty Sections
- Hide entirely when no data (e.g. "ON AIR TV")

### Bottom Nav (mobile)
- All page content gets `padding-bottom: 80px`
- Nav gets `border-top: 1px solid var(--border)`

### Buttons
- Primary: red fill, `border-radius: 6px`
- Ghost/secondary: `border: 1px solid rgba(255,255,255,0.3)`, no fill
- **Tertiary/text** (e.g. Watch Trailer): no border, no fill — icon + label, `color: var(--text-secondary)`, hover lifts to `--text-primary`. Used for preview/informational actions that are lower priority than transactional ones.
- Header Sign In: ghost style (remove red fill)
- Mobile header: remove Sign In button (already in bottom nav)

---

## 3. Page Changes

### Home Page
- Hero gradient: sharper black fade at 60%, text lower-left
- `More Info` button: rounded corners
- Rail card height: `180px` mobile / `220px` desktop (consistent across all rails)
- Section spacing: `48px` between rails
- Hide empty "ON AIR TV" section

### Movie Detail Page
- Back button: `← Movies` below header, ghost style
- Hero: `max-height: 55vh` on mobile
- Poster: upgrade to `w342` image size
- Meta row: add release year
- Mobile: poster overlaps hero bottom by ~40px (Letterboxd style), title + meta to the right of poster in overlap zone, rest of content flows below full-width

**Detail page section structure** — content below the overview splits into three named sections, each with a thin `border-top: 1px solid var(--border)` and a section label:

1. **RATINGS** — Score cards (IMDb / RT / Metacritic) as liquid glass chips, then box office + awards as a metadata row below
2. **ACTIONS** — Three buttons in a row: `Mark as Watched` (primary), `+ Watchlist` (ghost), `▶ Trailer` (tertiary/text). All 40px tall. On mobile: Mark as Watched full-width top row, Watchlist + Trailer second row.
3. **WHERE TO WATCH** — WatchProviders component (see Task 4 in design-revamp plan): liquid glass chips grouped under Stream / Rent / Buy sublabels, logo + name per chip

### Cast Page
- Back button: `← Back` top-left
- Profile photo: `240px` circle on desktop, `120px` on mobile
- Bio: color `#ccc`, truncate at 3 lines with "Read more" toggle
- Filmography: show title text below each card
- Remove excess whitespace at bottom

### Stats Page
- Chart cursor: `fill: rgba(229,9,20,0.08)`, `stroke: none`
- Mobile: `padding-bottom: 80px`

---

## Bug Fixes Included
1. Bottom nav overlaps content on all mobile pages — `padding-bottom: 80px`
2. Bio text blue color on cast page → `#ccc`
3. Stats chart cursor white border
4. Movie title hidden behind bottom nav on detail page
