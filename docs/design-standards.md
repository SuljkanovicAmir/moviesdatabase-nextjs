# Cineboxd Design Standards

**Audience:** AI agents and future contributors. Every rule is prescriptive. "Never" means never. "Always" means always. When in doubt, match existing patterns — do not invent new ones.

**Aesthetic:** Cinematic dark (Netflix-dark base) + Apple TV+ polish + selective liquid/frosted glass. Richer typography via DM Serif Display for content titles.

---

## 1. Foundations

### 1.1 Color Tokens

All colors MUST reference CSS variables from `:root`. Never use hardcoded hex values in components or new CSS classes.

```css
--bg-base:        #000000   /* page background */
--bg-surface:     #141414   /* cards, sections */
--bg-elevated:    #1c1c1e   /* dropdowns, tooltips */
--text-primary:   #ffffff
--text-secondary: #8e8e93
--text-tertiary:  #48484a
--accent:         #e5191e   /* THE red — only one accent red in this project */
--border:         rgba(255, 255, 255, 0.08)
```

**Rules:**
- `--accent` is the single source of truth for red. The value `#e50914` is deprecated — replace on sight.
- Never add new color variables without updating this document.
- Never use `opacity` to derive color variants — use explicit `rgba()` values.

---

### 1.2 Glass / Liquid Frost Material

A distinct surface material for UI elements that float above page content.

```css
--glass-bg:     rgba(255, 255, 255, 0.06)
--glass-border: rgba(255, 255, 255, 0.12)
--glass-blur:   blur(20px) saturate(180%)
```

**Allowed on:** nav/header, modals, bottom navigation bar, watch provider chips, tooltips, dropdown menus.

**Forbidden on:** poster cards, hero overlays, page backgrounds, section containers, any element that is part of the scrolling content layer.

Implementation pattern:
```css
background: var(--glass-bg);
backdrop-filter: var(--glass-blur);
-webkit-backdrop-filter: var(--glass-blur);
border: 1px solid var(--glass-border);
```

---

### 1.3 Spacing Scale

All padding, margin, and gap values MUST be multiples of 4px. No arbitrary values.

```
4px  8px  12px  16px  20px  24px  32px  40px  48px  64px
```

---

### 1.4 Border Radius Tiers

Four tiers only. Never use values outside this set.

| Value | Use |
|---|---|
| `4px` | Inline badges, small chips, progress bars |
| `8px` | Cards, inputs, buttons, provider chips |
| `12px` | Modals, panels, sheet surfaces |
| `9999px` | Pills only (e.g. genre tags) |

---

### 1.5 Typography

**Fonts:**

| Variable | Font | Role |
|---|---|---|
| `--font-ui` | DM Sans | All UI text: body, labels, navigation, buttons, captions |
| `--font-display` | DM Serif Display | Content titles only (film/show names) at ≥ 1.6rem |

Fallback stack: `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`

**Scale:**

| Role | Font | Size | Weight | Line-height | Notes |
|---|---|---|---|---|---|
| Hero title | DM Serif Display | 3.4rem | 400 | 1.05 | italic optional |
| Movie/TV title (detail page) | DM Serif Display | 2.4rem | 400 | 1.1 | — |
| Section heading | DM Sans | 1rem | 700 | 1.2 | tracking: -0.01em |
| Body | DM Sans | 0.9rem | 400 | 1.75 | — |
| Button / CTA | DM Sans | 0.82rem | 700 | — | uppercase, letter-spacing: 1.5px |
| Caption / badge label | DM Sans | 0.72rem | 600 | — | uppercase, letter-spacing: 0.08em |
| Numbers / ratings | DM Sans | inherit | 700 | — | font-variant-numeric: tabular-nums |

**Rules:**
- `--font-display` is only for titles of *content* (films, shows, people). Never for UI labels, nav items, or buttons.
- Never mix both fonts in the same line of text.
- `DM Serif Display` below `1.6rem` is too small to read well — use DM Sans 700 instead.
- Never declare `font-family` inline in components — use CSS classes only.

---

### 1.6 Motion

| Duration | Use |
|---|---|
| `0.2s ease` | Default: hover states, opacity, color transitions |
| `0.3s ease` | Slide-in panels, modal appear, nav hide/show |
| `0.9s ease` | Hero backdrop crossfade only |

**Rules:**
- Never use custom durations outside this set.
- Always add `@media (prefers-reduced-motion: reduce)` to disable transitions and animations for affected components.

```css
@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; animation: none !important; }
}
```

---

## 2. Component Patterns

### 2A. Loading States *(revamp target)*

**Current problem:** The `.spinner` class uses off-brand colors (`#2093ed`, `#ff2b63`). The loading overlay uses an unrelated purple/blue gradient.

**Target pattern — Skeleton screens:**

Every async data fetch MUST render a skeleton placeholder, not blank space and not a spinner. Skeleton shape must match the final content layout.

```css
/* Skeleton base */
.skeleton {
  background: var(--bg-surface);
  border-radius: 8px;
  position: relative;
  overflow: hidden;
}

/* Shimmer sweep */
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
```

Skeleton shape rules:
- Poster card → `120px × 180px` rectangle, `border-radius: 8px`
- Hero → full-width × `75vh` rectangle
- Text line → `height: 14px`, `border-radius: 4px`, width varies (60–90%)

**Full-page loading overlay:**
- Background: `var(--bg-base)` solid — no gradient
- Content: centered logo/wordmark only — no spinner, no animation
- Never use `.spinner` for new features

**Progress bar (page transitions):**
- `height: 2px`, `background: var(--accent)`, fixed at top of viewport
- This is the ONLY place `--accent` appears in loading UI

---

### 2B. Modals & Forms *(revamp target)*

**Target pattern:**

Modal backdrop:
```css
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
```

Modal box (glass surface):
```css
.modal-box {
  background: rgba(20, 20, 20, 0.85);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  width: min(520px, 92vw);
  padding: 32px;
}
```

Inputs:
```css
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

Form labels: `font-family: var(--font-ui)`, `font-size: 0.8rem`, `font-weight: 500`, `color: var(--text-secondary)`. Always placed above the input — never use placeholder as the sole label.

Buttons:
```css
/* Primary action */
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

.btn-primary:hover { background: #ff1a24; transform: scale(1.03); }

/* Secondary / cancel */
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

.btn-ghost:hover { border-color: rgba(255,255,255,0.2); color: var(--text-primary); }
```

**Rules:**
- Never render a modal without backdrop blur.
- Never use `border-radius` values outside the four defined tiers.
- Always pair one `.btn-primary` with one `.btn-ghost` — never two primaries.
- Modal width is always `min(520px, 92vw)` — never full-screen on desktop.

---

### 2C. Watch Providers *(revamp target)*

**Current problem:** Provider logos render as a flat unstyled list — no visual grouping, no design treatment.

**Target pattern:**

Section container:
```css
.providers-section {
  border-top: 1px solid var(--border);
  padding-top: 24px;
  margin-top: 24px;
}
```

Group label (above each group — "Stream", "Rent", "Buy"):
```css
.providers-group-label {
  font-family: var(--font-ui);
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
  margin-bottom: 8px;
}
```

Provider chip (glass):
```css
.provider-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 8px;
  padding: 6px 10px;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.provider-chip:hover {
  background: rgba(255, 255, 255, 0.09);
  border-color: rgba(255, 255, 255, 0.2);
}

.provider-chip img {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  object-fit: cover;
}

.provider-chip span {
  font-family: var(--font-ui);
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--text-primary);
}
```

**Rules:**
- Always render three separate groups: "Stream", "Rent", "Buy" — never flatten into one list.
- If a group has no data, omit that group entirely — do not render an empty group.
- If no providers are available at all, render a single `--text-tertiary` caption: "Not available in your region" — never an empty section.
- Provider chip hover uses background/border change only — no scale transform.
- Never show a region selector UI unless the user has explicitly navigated to it.

---

### 2D. Poster Cards & Horizontal Lists *(maintain — do not change)*

Current `.movie-div` / `.movie-list` pattern is correct. Maintain exactly:
- Poster aspect ratio: `2:3` always
- Card width: `120px` min, `160px` default in horizontal scroll
- Hover overlay: fade in title + rating at `transition: 0.2s ease`
- Scroll arrows: visible only on `.movie-list-wrapper:hover`

---

### 2E. Hero / Trending *(maintain — typography update only)*

Current hero layout is correct. One update required: hero title must use `var(--font-display)` (DM Serif Display), not DM Sans.

Maintain: `75vh` height, dual gradient overlay, `bottom: 18% / left: 6%` content position, dot navigation, `0.9s ease` crossfade.

---

### 2F. Navigation Header *(maintain)*

Glassmorphism header is correct and must not change:
```css
background: rgba(0, 0, 0, 0.72);
backdrop-filter: blur(20px) saturate(180%);
border-bottom: 1px solid var(--border);
height: 64px;
```

---

## 3. New Feature Checklist

Every new feature must pass all checks before it is considered complete. Agents must verify each item explicitly — do not skip.

### Tokens
- [ ] No hardcoded hex values — all colors use `var(--*)` from `:root`
- [ ] No arbitrary spacing — all padding/margin/gap use the 4px scale
- [ ] No border-radius values outside `4px / 8px / 12px / 9999px`
- [ ] `#e50914` does not appear anywhere in new code (use `var(--accent)`)

### Typography
- [ ] `--font-display` used only for content titles (films, shows) at ≥ 1.6rem
- [ ] All UI text uses `--font-ui` (DM Sans)
- [ ] No inline `font-family` declarations in components

### Glass / Blur
- [ ] `--glass-bg` + `--glass-blur` used only on floating surfaces (nav, modals, bottom nav, chips, tooltips)
- [ ] Glass never applied to cards, page backgrounds, or hero overlays

### Loading
- [ ] Every async fetch renders a `.skeleton` placeholder — not blank space, not `.spinner`
- [ ] Skeleton shape matches the final content layout

### Motion
- [ ] All transitions use defined durations: `0.2s / 0.3s / 0.9s`
- [ ] `prefers-reduced-motion` disables all transitions and animations

### Mobile
- [ ] Layout tested at 390px width (iPhone 14 baseline)
- [ ] Bottom nav clearance: `padding-bottom: 62px` on page content
- [ ] All touch targets ≥ 44×44px

### Accessibility
- [ ] Body text contrast ratio ≥ 4.5:1 against background
- [ ] Large text contrast ratio ≥ 3:1
- [ ] Interactive elements have visible focus states using accent ring: `box-shadow: 0 0 0 3px rgba(229,25,30,0.15)`
- [ ] All `<img>` elements have `alt` text; decorative images use `alt=""`
