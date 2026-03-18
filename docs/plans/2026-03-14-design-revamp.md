# Design Revamp Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Apply the design standards from `docs/design-standards.md` — new font system, skeleton loading, glass modals, and redesigned watch provider chips.

**Architecture:** All changes are purely CSS/component-level. No data model changes, no new routes, no Firebase changes. Each task is independent and self-contained. Order matters only for Task 1 (fonts must come first since other tasks reference `--font-ui` and `--font-display`).

**Tech Stack:** Next.js `next/font/google`, plain CSS in `src/app/globals.css`, React components in `src/components/`

---

## Task 1: Font System — DM Sans + DM Serif Display

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`

**Step 1: Update layout.tsx to load both fonts**

Replace lines 1–10 of `src/app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { DM_Sans, DM_Serif_Display } from "next/font/google";
import "./globals.css";
import { UserProvider } from "@/context/UserContext";
import Header from "@/components/layout/Header";
import BottomNav from "@/components/layout/BottomNav";
import { ToastContainer, Flip } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
});

const dmSerifDisplay = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});
```

Replace the `<body>` tag (line 24) to include both font variables:

```tsx
<body className={`${dmSans.variable} ${dmSerifDisplay.variable}`}>
```

Remove the old `const inter = Inter(...)` line entirely.

**Step 2: Update CSS variables and body font in globals.css**

In `src/app/globals.css`, in the `:root` block, add after the existing variables:

```css
--font-ui: 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
--font-display: 'DM Serif Display', Georgia, serif;
```

Update the `body` rule — change `font-family` from:
```css
font-family: var(--font-inter), -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```
to:
```css
font-family: var(--font-ui);
```

**Step 3: Apply display font to hero and detail titles**

In `globals.css`, find `.hero-title` and add:
```css
font-family: var(--font-display);
```

Find `.detail-title` (or equivalent title class on movie/TV detail pages) and add:
```css
font-family: var(--font-display);
```

**Step 4: Verify**

```bash
npm run check
```
Expected: no errors. Open the app — hero title should render in DM Serif Display (serif), body text in DM Sans.

**Step 5: Commit**

```bash
git add src/app/layout.tsx src/app/globals.css
git commit -m "feat: switch to DM Sans + DM Serif Display font system"
```

---

## Task 2: Skeleton Loading — Replace Spinner

**Files:**
- Modify: `src/components/shared/Loading.tsx`
- Modify: `src/app/globals.css`

**Step 1: Add skeleton CSS to globals.css**

Append to `src/app/globals.css`:

```css
/* ── Skeleton loading ───────────────────────────────── */
.skeleton {
  background: var(--bg-surface);
  border-radius: 8px;
  position: relative;
  overflow: hidden;
}

.skeleton::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 255, 255, 0.04) 50%,
    transparent 100%
  );
  animation: skeleton-sweep 1.5s infinite;
}

@keyframes skeleton-sweep {
  from { transform: translateX(-100%); }
  to   { transform: translateX(100%); }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton::after { animation: none; }
}

/* Poster-shaped skeleton (2:3 ratio) */
.skeleton-poster {
  width: 120px;
  height: 180px;
}

/* Hero-shaped skeleton */
.skeleton-hero {
  width: 100%;
  height: 75vh;
  min-height: 480px;
  border-radius: 0;
}

/* Text line skeletons */
.skeleton-text {
  height: 14px;
  border-radius: 4px;
  margin-bottom: 8px;
}

.skeleton-text--wide  { width: 80%; }
.skeleton-text--mid   { width: 60%; }
.skeleton-text--short { width: 40%; }

/* Full-page loading overlay */
.loading-overlay {
  position: fixed;
  inset: 0;
  background: var(--bg-base);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 55;
}

.loading-wordmark {
  font-family: var(--font-ui);
  font-size: 1.1rem;
  font-weight: 800;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: var(--accent);
}
```

**Step 2: Rewrite Loading.tsx**

Replace the entire contents of `src/components/shared/Loading.tsx`:

```tsx
export default function Loading() {
  return (
    <div className="loading-overlay">
      <span className="loading-wordmark">CINEBOXD</span>
    </div>
  );
}
```

**Step 3: Verify**

```bash
npm run check
```
Expected: no errors. Navigate to any page — the spinner is gone, replaced by the wordmark overlay. The old `.spinner`, `.bounce1`, `.bounce2` CSS can be left in globals.css for now (it's unused but harmless — clean-up is a separate task).

**Step 4: Commit**

```bash
git add src/components/shared/Loading.tsx src/app/globals.css
git commit -m "feat: replace spinner with skeleton loading system"
```

---

## Task 3: Glass Modals & Form Inputs

**Files:**
- Modify: `src/app/globals.css` only (the component `AddToWatchedForm.tsx` already uses the right class names — `.modal-backdrop`, `.modal-box`, `.form-input`, `.form-label`, `.btn-primary`, `.btn-ghost`)

**Step 1: Find and replace the modal CSS in globals.css**

Find the existing `.modal-backdrop` and `.modal-box` rules in `globals.css` and replace them with:

```css
/* ── Modals ─────────────────────────────────────────── */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-box {
  background: rgba(20, 20, 20, 0.85);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  width: min(520px, 92vw);
  padding: 32px;
}

.modal-title {
  font-family: var(--font-ui);
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  margin-bottom: 4px;
  color: var(--text-primary);
}

.modal-actions {
  display: flex;
  gap: 8px;
  margin-top: 24px;
}
```

**Step 2: Find and replace form input CSS in globals.css**

Find the existing `.form-input`, `.form-label`, `.form-group` rules and replace with:

```css
/* ── Form inputs ─────────────────────────────────────── */
.form-group {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  font-family: var(--font-ui);
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

.form-input {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 14px;
  color: var(--text-primary);
  font-family: var(--font-ui);
  font-size: 0.9rem;
  width: 100%;
  transition: border-color 0.2s ease;
}

.form-input:focus {
  border-color: var(--accent);
  outline: none;
  box-shadow: 0 0 0 3px rgba(229, 25, 30, 0.15);
}
```

**Step 3: Find and replace button CSS in globals.css**

Find the existing `.btn-primary` and `.btn-ghost` rules and replace:

```css
/* ── Buttons ─────────────────────────────────────────── */
.btn-primary {
  background: var(--accent);
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 10px 24px;
  font-family: var(--font-ui);
  font-size: 0.82rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1.5px;
  cursor: pointer;
  transition: background 0.2s ease, transform 0.15s ease;
}

.btn-primary:hover {
  background: #ff1a24;
  transform: scale(1.03);
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

.btn-ghost {
  background: transparent;
  color: var(--text-secondary);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 24px;
  font-family: var(--font-ui);
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.2s ease, color 0.2s ease;
}

.btn-ghost:hover {
  border-color: rgba(255, 255, 255, 0.2);
  color: var(--text-primary);
}
```

**Step 4: Add --glass-border to :root if not already present**

In the `:root` block in `globals.css`, ensure this variable exists:

```css
--glass-bg:     rgba(255, 255, 255, 0.06);
--glass-border: rgba(255, 255, 255, 0.12);
--glass-blur:   blur(20px) saturate(180%);
```

**Step 5: Verify**

```bash
npm run check
```
Expected: no errors. Open any movie detail page and click "Mark as Watched" — modal should appear with frosted glass background, proper input focus ring in accent red, correctly styled buttons.

**Step 6: Commit**

```bash
git add src/app/globals.css
git commit -m "feat: apply glass surface to modals and redesign form inputs"
```

---

## Task 4: Watch Provider Chips

**Files:**
- Modify: `src/components/features/WatchProviders.tsx`
- Modify: `src/app/globals.css`

**Step 1: Add watch provider CSS to globals.css**

Find existing `.watch-providers`, `.wp-group`, `.wp-label`, `.wp-logos`, `.wp-logo` rules and replace entirely with:

```css
/* ── Watch Providers ──────────────────────────────────── */
.watch-providers {
  border-top: 1px solid var(--border);
  padding-top: 24px;
  margin-top: 24px;
}

.wp-group {
  margin-bottom: 20px;
}

.wp-group-label {
  font-family: var(--font-ui);
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.wp-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.wp-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 8px;
  padding: 6px 10px;
  text-decoration: none;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.wp-chip:hover {
  background: rgba(255, 255, 255, 0.09);
  border-color: rgba(255, 255, 255, 0.2);
}

.wp-chip img {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  object-fit: cover;
}

.wp-chip-name {
  font-family: var(--font-ui);
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--text-primary);
}

.wp-empty {
  font-family: var(--font-ui);
  font-size: 0.82rem;
  color: var(--text-tertiary);
}
```

**Step 2: Rewrite WatchProviders.tsx**

Replace the entire contents of `src/components/features/WatchProviders.tsx`:

```tsx
import { IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBWatchProviders } from '@/types/tmdb';

interface Props {
  providers: TMDBWatchProviders | null;
}

interface ProviderGroup {
  label: string;
  items: TMDBWatchProviders['flatrate'];
  limit: number;
}

export default function WatchProviders({ providers }: Props) {
  const streaming = providers?.flatrate ?? [];
  const rent = providers?.rent ?? [];
  const buy = providers?.buy ?? [];

  const hasAny = streaming.length > 0 || rent.length > 0 || buy.length > 0;

  const groups: ProviderGroup[] = [
    { label: 'Stream', items: streaming, limit: 6 },
    { label: 'Rent',   items: rent,      limit: 4 },
    { label: 'Buy',    items: buy,       limit: 4 },
  ];

  return (
    <div className="watch-providers">
      {!hasAny ? (
        <p className="wp-empty">Not available in your region</p>
      ) : (
        groups
          .filter((g) => g.items && g.items.length > 0)
          .map((g) => (
            <div key={g.label} className="wp-group">
              <p className="wp-group-label">{g.label}</p>
              <div className="wp-chips">
                {g.items!.slice(0, g.limit).map((p) => (
                  <a
                    key={p.provider_id}
                    href={providers!.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="wp-chip"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={IMG_SMALL + p.logo_path}
                      alt={p.provider_name}
                      width={28}
                      height={28}
                    />
                    <span className="wp-chip-name">{p.provider_name}</span>
                  </a>
                ))}
              </div>
            </div>
          ))
      )}
    </div>
  );
}
```

**Step 3: Verify**

```bash
npm run check
```
Expected: no errors. Open a movie detail page with watch providers — providers should appear as glass chips grouped under "Stream", "Rent", "Buy" labels. If no providers: "Not available in your region" text appears.

**Step 4: Commit**

```bash
git add src/components/features/WatchProviders.tsx src/app/globals.css
git commit -m "feat: redesign watch providers as glass chips with grouped layout"
```

---

## Final Check

After all four tasks are complete:

```bash
npm run check:full
```

Expected: lint, typecheck, and build all pass with no errors.
