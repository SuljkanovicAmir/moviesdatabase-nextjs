# Modern Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Elevate Cineboxd to a modern, clean Apple TV+/Netflix-style dark cinematic UI.

**Architecture:** All styling lives in `src/app/globals.css`. Typography via `next/font/google` (Inter). A few component changes for back buttons, bio toggle, filmography titles, and the main-wrapper fix.

**Tech Stack:** Next.js 15, React 19, TypeScript, CSS (no Tailwind), `next/font/google`

**Commit style:** Clear descriptive messages, no Co-Authored-By credits.

---

## Task 1: Fix the mobile bottom-nav overlap (critical bug)

**Problem:** `layout.tsx` renders `{children}` as bare elements — not inside `<main>`. The CSS rule `main { padding-bottom: 62px }` at line 593 of globals.css is therefore dead. Every page's content scrolls behind the fixed bottom nav on mobile.

**Files:**
- Modify: `src/app/layout.tsx`

**Step 1: Wrap children in `<main>`**

In `src/app/layout.tsx`, change:
```tsx
<ToastContainer transition={Flip} />
{children}
<BottomNav />
```
to:
```tsx
<ToastContainer transition={Flip} />
<main>{children}</main>
<BottomNav />
```

**Step 2: Verify**

Run: `npm run check`
Expected: no errors.

**Step 3: Commit**
```bash
git add src/app/layout.tsx
git commit -m "fix: wrap layout children in main so mobile bottom-nav padding applies"
```

---

## Task 2: Design tokens, body background & font

**Problem:** The `:root` still has old Next.js boilerplate CSS vars. Body background is a gradient. Font is Montserrat weight 400 only.

**Files:**
- Modify: `src/app/globals.css` (lines 1–41 — the `:root` block, and line 84–99 the `body` block)
- Modify: `src/app/layout.tsx` (font import)

**Step 1: Replace `:root` block in globals.css**

Replace lines 1–41 (the entire `:root { ... }` and `@media (prefers-color-scheme: dark) { :root { ... } }` block) with:
```css
:root {
  --bg-base:        #0d0d0d;
  --bg-surface:     #141414;
  --bg-elevated:    #1c1c1e;
  --text-primary:   #ffffff;
  --text-secondary: #8e8e93;
  --text-tertiary:  #48484a;
  --accent:         #e5191e;
  --border:         rgba(255, 255, 255, 0.08);
  --font-mono: ui-monospace, Menlo, Monaco, 'Cascadia Mono', 'Segoe UI Mono',
    'Roboto Mono', 'Oxygen Mono', 'Ubuntu Monospace', 'Source Code Pro',
    'Fira Mono', 'Droid Sans Mono', 'Courier New', monospace;
}
```

**Step 2: Update body styles in globals.css**

Replace the `body { ... }` block (lines 90–99):
```css
body {
  color: var(--text-primary);
  background-color: var(--bg-base);
  font-family: var(--font-inter), -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
}
```

**Step 3: Add `html { color-scheme: dark; }` permanently**

Replace the `@media (prefers-color-scheme: dark) { html { color-scheme: dark; } }` block (around line 106) with just:
```css
html {
  color-scheme: dark;
}
```

**Step 4: Switch font to Inter in layout.tsx**

Replace:
```tsx
import { Montserrat } from "next/font/google";
const montserrat = Montserrat({ weight: "400", subsets: ["latin"] });
```
with:
```tsx
import { Inter } from "next/font/google";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
```

And update the body className:
```tsx
<body className={inter.variable}>
```

**Step 5: Verify**
```bash
npm run check
```

**Step 6: Commit**
```bash
git add src/app/globals.css src/app/layout.tsx
git commit -m "feat: design tokens, Inter font, dark background"
```

---

## Task 3: Header — stronger blur + ghost Sign In button

**Files:**
- Modify: `src/app/globals.css` (header block ~line 117)
- Modify: `src/app/globals.css` (.sign-in-btn ~line 170)

**Step 1: Upgrade header blur**

Find and update the header CSS (lines 117–130):
```css
header,
header > nav {
  height: 64px;
  width: 100%;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-bottom: 1px solid var(--border);
  z-index: 50;
  transition: transform 0.3s ease;
}
```

**Step 2: Ghost Sign In button**

Replace the `.sign-in-btn` rule (lines 170–175):
```css
.sign-in-btn {
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 6px;
  padding: 0;
}
.sign-in-btn a {
  display: block;
  padding: 6px 14px;
  font-size: 0.85em;
  color: rgba(255, 255, 255, 0.9);
  transition: background 0.2s, border-color 0.2s;
}
.sign-in-btn:hover {
  border-color: rgba(255, 255, 255, 0.6);
  background: rgba(255, 255, 255, 0.06);
}
```

**Step 3: Verify**
```bash
npm run check
```

**Step 4: Commit**
```bash
git add src/app/globals.css
git commit -m "feat: header stronger blur, ghost sign-in button"
```

---

## Task 4: Card hover — scale + lift transform

**Problem:** `.movie-div` hover only fades in a blurry overlay. No transform. Needs scale+lift.

**Files:**
- Modify: `src/app/globals.css` (.movie-div, .poster, .img-description blocks)

**Step 1: Add transform to .movie-div hover**

After the existing `.movie-div:hover .img-description` rule (~line 226), add:
```css
.movie-div {
  /* add to existing rule */
  transition: transform 250ms cubic-bezier(0.34, 1.56, 0.64, 1);
  cursor: pointer;
}

.movie-div:hover {
  transform: scale(1.06) translateY(-4px);
}
```

Also update `.poster` border-radius from `4px` to `8px` (line 182).

**Step 2: Update .img-description for cleaner info panel**

Replace the `.img-description` block (~lines 212–229):
```css
.img-description {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(to top, rgba(0,0,0,0.92) 0%, transparent 100%);
  color: #fff;
  visibility: hidden;
  opacity: 0;
  transition: opacity 200ms ease, visibility 200ms ease;
  display: flex;
  align-items: flex-end;
  padding: 10px 8px;
}

.movie-div:hover .img-description {
  visibility: visible;
  opacity: 1;
}

.img-description-details {
  width: 100%;
}

.img-description-details h1 {
  font-size: 0.78em;
  font-weight: 600;
  line-height: 1.3;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
```

**Step 3: Verify**
```bash
npm run check
```

**Step 4: Commit**
```bash
git add src/app/globals.css
git commit -m "feat: card hover scale+lift with gradient info panel"
```

---

## Task 5: Carousel arrows — circular pill style

**Problem:** `.scroll-arrow` CSS makes them `32px × 56px` rectangular. Design calls for round circle buttons.

**Files:**
- Modify: `src/app/globals.css` (.scroll-arrow block ~line 400)

**Step 1: Replace .scroll-arrow rules**

Replace lines 400–435 (`.scroll-arrow`, `.scroll-arrow-left`, `.scroll-arrow-right`, `.scroll-arrow:hover`):
```css
.scroll-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 10;
  background: rgba(20, 20, 20, 0.85);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #fff;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.18s, border-color 0.18s, transform 0.18s;
  opacity: 0;
}

.movie-list-wrapper:hover .scroll-arrow {
  opacity: 1;
}

.scroll-arrow-left  { left: 6px; }
.scroll-arrow-right { right: 6px; }

.scroll-arrow:hover {
  background: rgba(229, 9, 20, 0.85);
  border-color: rgba(229, 9, 20, 0.4);
  transform: translateY(-50%) scale(1.08);
}

@media (max-width: 640px) {
  .scroll-arrow { opacity: 1; width: 28px; height: 28px; }
}
```

**Step 2: Verify**
```bash
npm run check
```

**Step 3: Commit**
```bash
git add src/app/globals.css
git commit -m "feat: circular carousel arrows, show on hover desktop"
```

---

## Task 6: Section spacing & empty section guard

**Problem:** Sections are cramped. "ON AIR TV" renders empty on mobile.

**Files:**
- Modify: `src/app/globals.css` (.movie-list-div, .section-title)
- Modify: `src/app/page.tsx` (check what renders the home page rails)

**Step 1: Increase rail spacing in globals.css**

Update `.movie-list-div`:
```css
.movie-list-div {
  width: 100%;
  padding: 24px 0;
}
```

**Step 2: Find the home page**

Read `src/app/page.tsx` to see how rails are rendered and where the "ON AIR TV" section comes from.

**Step 3: Add empty guard to home page rails**

For any rail that uses `MediaGrid`, it already renders nothing if `items` is empty because `MediaGrid` renders the scroll container. Wrap each rail section with a check: only render if `items.length > 0`.

Example pattern:
```tsx
{onAirTv.results.length > 0 && (
  <MediaGrid title="On Air TV" items={onAirTv.results} mediaType="tv" />
)}
```

**Step 4: Verify**
```bash
npm run check
```

**Step 5: Commit**
```bash
git add src/app/globals.css src/app/page.tsx
git commit -m "feat: section spacing, hide empty rails"
```

---

## Task 7: Movie detail page — back button, release year

**Files:**
- Modify: `src/app/movie/[id]/page.tsx`
- Modify: `src/app/tv/[id]/page.tsx` (same treatment)
- Modify: `src/app/globals.css` (add .back-btn style)

**Step 1: Add .back-btn CSS to globals.css**

Add after the `.detail-page` styles (~line 944):
```css
.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.82em;
  color: rgba(255, 255, 255, 0.6);
  padding: 8px 0 8px 32px;
  margin-top: 16px;
  transition: color 0.15s;
  cursor: pointer;
}
.back-btn:hover { color: #fff; }
.back-btn svg { width: 14px; height: 14px; }
```

**Step 2: Add back button + release year to movie detail page**

In `src/app/movie/[id]/page.tsx`, add back button before `.detail-hero`, and add `movie.release_date?.slice(0, 4)` to the meta row:

```tsx
import Link from 'next/link';

// Add above <div className="detail-page">:
<Link href="/movies" className="back-btn">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
  Movies
</Link>

// Add release year in meta row after runtime:
{movie.release_date && (
  <>
    <span className="dot">·</span>
    <span>{movie.release_date.slice(0, 4)}</span>
  </>
)}
```

**Step 3: Same treatment for TV detail**

Apply identical back button (linking to `/tv`) and air year from `show.first_air_date` in `src/app/tv/[id]/page.tsx`.

**Step 4: Verify**
```bash
npm run check
```

**Step 5: Commit**
```bash
git add src/app/globals.css src/app/movie/[id]/page.tsx src/app/tv/[id]/page.tsx
git commit -m "feat: back button and release year on detail pages"
```

---

## Task 8: Cast page — client bio toggle, photo style, filmography titles, back button

**Problem:** Cast page is a server component. Bio "Read more" requires client-side toggle. Bio text appears blue (link color). Filmography cards have no titles. No back button.

**Files:**
- Modify: `src/app/cast/[id]/page.tsx` — extract bio into a new client component
- Create: `src/components/features/BioBio.tsx` — client component for bio + toggle
- Modify: `src/app/globals.css` (add .cast-page styles)

**Step 1: Add cast page CSS**

Add to globals.css:
```css
/* Cast page */
.cast-page {
  padding-top: 70px;
  max-width: 1000px;
  margin: 0 auto;
  padding-left: 24px;
  padding-right: 24px;
  padding-bottom: 60px;
}

.cast-header {
  display: flex;
  gap: 32px;
  align-items: flex-start;
  margin: 24px 0 40px;
}

.cast-photo {
  width: 180px;
  height: 180px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 3px solid var(--border);
}

.cast-bio h1 { font-size: 1.8em; font-weight: 700; margin-bottom: 4px; }
.cast-bio .cast-dept {
  font-size: 0.8em;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-secondary);
  margin-bottom: 12px;
}
.cast-bio .cast-biography {
  font-size: 0.9em;
  line-height: 1.8;
  color: rgba(255, 255, 255, 0.75);
}

.cast-bio-toggle {
  background: none;
  border: none;
  color: var(--accent);
  font-size: 0.85em;
  cursor: pointer;
  padding: 6px 0 0;
  display: block;
}

.cast-filmography-title {
  font-size: 0.75em;
  color: var(--text-secondary);
  margin-top: 6px;
  text-align: center;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  max-width: 185px;
}

@media (max-width: 640px) {
  .cast-header { flex-direction: column; align-items: center; text-align: center; gap: 16px; }
  .cast-photo { width: 120px; height: 120px; }
  .cast-bio h1 { font-size: 1.4em; }
}
```

**Step 2: Create `src/components/features/BioBio.tsx`**

```tsx
'use client';

import { useState } from 'react';

const LIMIT = 400;

export default function BioBio({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const short = text.length > LIMIT;
  const displayed = expanded || !short ? text : text.slice(0, LIMIT) + '…';

  return (
    <div>
      <p className="cast-biography">{displayed}</p>
      {short && (
        <button className="cast-bio-toggle" onClick={() => setExpanded((p) => !p)}>
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}
```

**Step 3: Update `src/app/cast/[id]/page.tsx`**

- Add `import Link from 'next/link'`
- Add `import BioBio from '@/components/features/BioBio'`
- Add back button before the cast header
- Replace the bio `<p>` with `<BioBio text={person.biography} />`
- Add `.cast-dept` class to the department paragraph
- Add title text below each filmography card:

```tsx
// Replace the filmography map:
{films.map((film) => (
  <div key={film.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <MediaCard
      id={film.id}
      title={film.title}
      posterPath={film.poster_path}
      mediaType="movie"
    />
    <p className="cast-filmography-title">{film.title}</p>
  </div>
))}
```

- Also wrap filmography in a `MediaGrid`-style horizontal scroll by adding it to the existing `movie-list-div` structure (it already uses that class).

**Step 4: Verify**
```bash
npm run check
```

**Step 5: Commit**
```bash
git add src/app/cast/[id]/page.tsx src/components/features/BioBio.tsx src/app/globals.css
git commit -m "feat: cast page bio toggle, circular photo, filmography titles, back button"
```

---

## Task 9: Stats page — mobile padding

**Note:** The chart cursor (`stroke: 'none'`) is already set in the stats page. Only need mobile padding.

**Files:**
- Modify: `src/app/globals.css` (stats-page responsive)

**Step 1: Add mobile responsive stats**

Add inside the `@media (max-width: 640px)` block:
```css
.stats-page { padding: 80px 16px 80px; }
.stats-hero-row { grid-template-columns: repeat(2, 1fr); }
.stats-bottom-row { grid-template-columns: 1fr; }
```

**Step 2: Verify**
```bash
npm run check
```

**Step 3: Commit**
```bash
git add src/app/globals.css
git commit -m "fix: stats page mobile padding and responsive grid"
```

---

## Task 10: Post-task — update memory and CLAUDE.md

After all tasks pass `npm run check`:

**Step 1: Store patterns in ruFlo memory**
```bash
npx @claude-flow/cli@latest memory store \
  --key "pattern-redesign-2026-03-13" \
  --value "Modern redesign: Inter font via next/font variable, design tokens in :root, children wrapped in <main> for mobile padding, cast bio uses client component BioBio, circular scroll arrows hidden on desktop until hover" \
  --namespace "cineboxd-patterns" 2>/dev/null || true
```

**Step 2: Update CLAUDE.md user preference**

Add to CLAUDE.md under `## Behavioral Rules`:
```
- Never add Co-Authored-By credits in commit messages
```

**Step 3: Final verify**
```bash
npm run check:full
```
