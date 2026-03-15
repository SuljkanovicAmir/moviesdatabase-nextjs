# AI Mood Discovery Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a "✨ Mood" button to the header that lets users describe a vibe in natural language, calls Gemini Flash to parse it into TMDB discover params, and navigates to `/mood?q=...` showing matched results.

**Architecture:** User types mood text in a header overlay → navigates to `/mood?q=...` → page calls `POST /api/mood` server-side with Gemini → returns structured TMDB params → page fetches `/discover` → renders `MediaGrid`.

**Tech Stack:** Next.js App Router API routes, Google Gemini 1.5 Flash (free tier), existing `discoverMovies`/`discoverShows`/`DiscoverParams` from `src/lib/tmdb/client.ts`.

---

### Task 1: Add GEMINI_API_KEY to environment

**Files:**
- Modify: `.env.local` (user action — not committed)

**Step 1: Get the API key**

Go to https://aistudio.google.com → Sign in → "Get API key" → Create API key in new project.

**Step 2: Add to `.env.local`**

```
GEMINI_API_KEY=your_key_here
```

Note: This is a **server-only** variable (no `NEXT_PUBLIC_` prefix). It will only be accessible in API routes and server components — never exposed to the browser.

**Step 3: Verify it's gitignored**

Run: `grep ".env.local" .gitignore`
Expected: `.env.local` is listed.

---

### Task 2: Create the `/api/mood` route

**Files:**
- Create: `src/app/api/mood/route.ts`

**Step 1: Create the file**

```typescript
import { NextRequest, NextResponse } from 'next/server';

export interface MoodParams {
  genres: number[];
  decade: string | null;
  minRating: number;
  mediaType: 'movie' | 'tv';
  sortBy: string;
}

const SYSTEM_PROMPT = `You are a movie/TV recommendation assistant. Given a user's mood description, return ONLY a JSON object with these exact fields:
- genres: array of TMDB genre IDs. Movie genres: 28=Action, 12=Adventure, 16=Animation, 35=Comedy, 80=Crime, 99=Documentary, 18=Drama, 10751=Family, 14=Fantasy, 36=History, 27=Horror, 10402=Music, 9648=Mystery, 10749=Romance, 878=Science Fiction, 53=Thriller, 10752=War, 37=Western. TV genres: 10759=Action & Adventure, 35=Comedy, 80=Crime, 99=Documentary, 18=Drama, 10751=Family, 10762=Kids, 9648=Mystery, 10763=News, 10764=Reality, 10765=Sci-Fi & Fantasy, 10766=Soap, 10767=Talk, 10768=War & Politics, 37=Western
- decade: one of "1950s","1960s","1970s","1980s","1990s","2000s","2010s","2020s" or null
- minRating: number 0-8 (0 = any, 7 = quality filter)
- mediaType: "movie" or "tv"
- sortBy: one of "popularity.desc", "vote_average.desc", "primary_release_date.desc"
Return only valid JSON, no markdown, no explanation.`;

const FALLBACK: MoodParams = {
  genres: [],
  decade: null,
  minRating: 0,
  mediaType: 'movie',
  sortBy: 'popularity.desc',
};

export async function POST(req: NextRequest) {
  const { prompt } = await req.json() as { prompt?: string };

  if (!prompt?.trim()) {
    return NextResponse.json({ error: 'prompt required' }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'AI not configured' }, { status: 503 });
  }

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 256 },
        }),
      }
    );

    if (!geminiRes.ok) {
      console.error('Gemini error:', geminiRes.status);
      return NextResponse.json(FALLBACK);
    }

    const data = await geminiRes.json() as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    // Strip markdown code fences if present
    const cleaned = raw.replace(/```json?\n?/g, '').replace(/```/g, '').trim();

    const parsed = JSON.parse(cleaned) as MoodParams;
    return NextResponse.json(parsed);
  } catch (err) {
    console.error('Mood parse error:', err);
    return NextResponse.json(FALLBACK);
  }
}
```

**Step 2: Run check**

```bash
npm run check
```
Expected: no errors.

**Step 3: Commit**

```bash
git add src/app/api/mood/route.ts
git commit -m "feat: add /api/mood route — Gemini Flash mood-to-TMDB-params"
```

---

### Task 3: Create the `/mood` results page

**Files:**
- Create: `src/app/mood/page.tsx`

The discover page (`src/app/discover/page.tsx`) uses `discoverMovies`/`discoverShows` with `DiscoverParams`. The mood page calls `/api/mood` first, maps the result to `DiscoverParams`, then fetches.

**Step 1: Create the file**

```typescript
'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import MediaCard from '@/components/media/MediaCard';
import { discoverMovies, discoverShows } from '@/lib/tmdb/client';
import type { TMDBMovie, TMDBShow } from '@/types/tmdb';
import type { MoodParams } from '@/app/api/mood/route';

export default function MoodPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get('q') ?? '';

  const [results, setResults] = useState<(TMDBMovie | TMDBShow)[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [moodParams, setMoodParams] = useState<MoodParams | null>(null);

  useEffect(() => {
    if (!query.trim()) return;

    setLoading(true);
    setError(false);

    void fetch('/api/mood', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: query }),
    })
      .then((r) => r.json() as Promise<MoodParams>)
      .then((params) => {
        setMoodParams(params);
        const discoverParams = {
          genreIds: params.genres,
          decade: params.decade ?? undefined,
          minRating: params.minRating || undefined,
          sortBy: params.sortBy,
          page: 1,
        };
        return params.mediaType === 'tv'
          ? discoverShows(discoverParams)
          : discoverMovies(discoverParams);
      })
      .then((r) => setResults(r.results))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [query]);

  return (
    <main>
      <div className="mood-page">
        <div className="mood-page-hero">
          <div className="mood-page-label">AI Mood Results</div>
          <h1 className="mood-page-query">&ldquo;{query}&rdquo;</h1>
          <div className="mood-page-meta">
            {moodParams && (
              <span className="mood-page-type-badge">
                {moodParams.mediaType === 'tv' ? 'TV Shows' : 'Movies'}
              </span>
            )}
            <button className="mood-page-retry" onClick={() => router.back()}>
              ← Try another vibe
            </button>
          </div>
        </div>

        {loading && (
          <div className="mood-skeleton-grid">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="skeleton mood-skeleton-card" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="mood-empty">
            <p>Something went wrong. Try rephrasing your vibe.</p>
            <button className="btn-primary" onClick={() => router.back()}>Go back</button>
          </div>
        )}

        {!loading && !error && results.length === 0 && (
          <div className="mood-empty">
            <p>No results found. Try a different description.</p>
            <button className="btn-primary" onClick={() => router.back()}>Go back</button>
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="media-grid">
            {results.map((item) => (
              <MediaCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
```

**Step 2: Run check**

```bash
npm run check
```
Expected: no errors.

**Step 3: Commit**

```bash
git add src/app/mood/page.tsx
git commit -m "feat: add /mood results page"
```

---

### Task 4: Add mood button and overlay to Header

**Files:**
- Modify: `src/components/layout/Header.tsx`

The header already manages `searchOpen` state with `useRef` and click-outside handlers. The mood overlay follows the same pattern. Insert the mood button **after** the `</li>` that closes the `header-search-wrap` li (around line 181), and add mood state alongside the existing search state.

**Step 1: Add mood state variables** — add after the existing search state (after line 27, alongside `debouncedSearch`):

```typescript
// Mood state
const [moodOpen, setMoodOpen] = useState(false);
const [moodQuery, setMoodQuery] = useState('');
const [moodLoading, setMoodLoading] = useState(false);
const moodRef = useRef<HTMLLIElement>(null);
const moodInputRef = useRef<HTMLInputElement>(null);
```

**Step 2: Add mood focus effect** — add after the existing search focus `useEffect` (after line 47):

```typescript
useEffect(() => {
  if (moodOpen) {
    moodInputRef.current?.focus();
  } else {
    void Promise.resolve().then(() => { setMoodQuery(''); setMoodLoading(false); });
  }
}, [moodOpen]);
```

**Step 3: Add mood click-outside handler** — add after the search click-outside `useEffect` (after line 72):

```typescript
useEffect(() => {
  const handler = (e: MouseEvent) => {
    if (moodRef.current && !moodRef.current.contains(e.target as Node)) {
      setMoodOpen(false);
    }
  };
  if (moodOpen) document.addEventListener('mousedown', handler);
  return () => document.removeEventListener('mousedown', handler);
}, [moodOpen]);
```

**Step 4: Add mood submit handler** — add after `handleSignOut` (after line 91):

```typescript
const handleMoodSubmit = () => {
  if (!moodQuery.trim() || moodLoading) return;
  setMoodLoading(true);
  setMoodOpen(false);
  router.push(`/mood?q=${encodeURIComponent(moodQuery.trim())}`);
};
```

**Step 5: Add the mood `<li>` to the nav** — insert the following JSX **between** the `header-search-wrap` closing `</li>` and the profile icon `<li>` (after line 181):

```tsx
<li className="header-mood-wrap" ref={moodRef}>
  {moodOpen ? (
    <div className="header-mood-active">
      <input
        ref={moodInputRef}
        className="header-mood-input"
        type="text"
        placeholder="Describe a vibe… e.g. slow burn thriller in the rain"
        value={moodQuery}
        onChange={(e) => setMoodQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleMoodSubmit();
          if (e.key === 'Escape') setMoodOpen(false);
        }}
      />
      <button
        className="btn-primary header-mood-submit"
        onClick={handleMoodSubmit}
        disabled={!moodQuery.trim() || moodLoading}
      >
        {moodLoading ? '...' : '✨'}
      </button>
      <button className="header-search-close" onClick={() => setMoodOpen(false)} aria-label="Close mood">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </button>
    </div>
  ) : (
    <button className="header-mood-btn" onClick={() => setMoodOpen(true)} aria-label="AI mood search" title="Discover by mood">
      ✨
    </button>
  )}
</li>
```

**Step 6: Run check**

```bash
npm run check
```
Expected: no errors.

**Step 7: Commit**

```bash
git add src/components/layout/Header.tsx
git commit -m "feat: add mood overlay to header"
```

---

### Task 5: Add CSS for mood components

**Files:**
- Modify: `src/app/globals.css`

Append the following at the end of `src/app/globals.css`:

```css
/* ── Mood overlay (header) ──────────────────────────────── */
.header-mood-wrap {
  position: relative;
}

.header-mood-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.2rem;
  padding: 6px 8px;
  border-radius: 8px;
  transition: background 0.2s;
  line-height: 1;
  color: var(--text-primary);
  opacity: 0.7;
}
.header-mood-btn:hover {
  opacity: 1;
  background: rgba(255,255,255,0.07);
}

.header-mood-active {
  display: flex;
  align-items: center;
  gap: 8px;
  animation: searchExpand 0.2s ease;
}

.header-mood-input {
  width: 320px;
  background: rgba(255,255,255,0.07);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 8px 14px;
  color: var(--text-primary);
  font-size: 0.875rem;
  font-family: var(--font-dm-sans);
  outline: none;
  transition: border-color 0.2s, background 0.2s;
}
.header-mood-input::placeholder { color: var(--text-muted); }
.header-mood-input:focus {
  border-color: var(--accent);
  background: rgba(255,255,255,0.1);
}

.header-mood-submit {
  padding: 8px 14px;
  font-size: 1rem;
  line-height: 1;
  flex-shrink: 0;
}
.header-mood-submit:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .header-mood-input { width: 200px; }
}

/* ── Mood results page ──────────────────────────────────── */
.mood-page {
  max-width: 1400px;
  margin: 0 auto;
  padding: 40px 24px 80px;
}

.mood-page-hero {
  margin-bottom: 48px;
}

.mood-page-label {
  font-size: 0.75rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 12px;
  font-family: var(--font-dm-sans);
}

.mood-page-query {
  font-family: var(--font-dm-serif);
  font-size: clamp(1.8rem, 4vw, 3rem);
  color: var(--text-primary);
  margin: 0 0 16px;
  line-height: 1.2;
}

.mood-page-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.mood-page-type-badge {
  background: rgba(255,255,255,0.08);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 4px 14px;
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.mood-page-retry {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-muted);
  font-size: 0.875rem;
  padding: 0;
  transition: color 0.2s;
  font-family: var(--font-dm-sans);
}
.mood-page-retry:hover { color: var(--text-primary); }

.mood-skeleton-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 20px;
}

.mood-skeleton-card {
  aspect-ratio: 2/3;
  border-radius: 10px;
}

.mood-empty {
  text-align: center;
  padding: 80px 24px;
  color: var(--text-muted);
}
.mood-empty p { margin-bottom: 24px; font-size: 1rem; }
```

**Step 2: Run check**

```bash
npm run check
```
Expected: no errors.

**Step 3: Commit**

```bash
git add src/app/globals.css
git commit -m "feat: add mood overlay and results page CSS"
```

---

### Task 6: Manual smoke test

**Step 1:** Start dev server: `npm run dev`

**Step 2:** Open browser at `http://localhost:3000`

**Step 3:** Click the `✨` button in the header — mood input should slide in

**Step 4:** Type `slow burn psychological thriller` and press Enter

**Step 5:** Should navigate to `/mood?q=slow+burn+psychological+thriller` and show movie results

**Step 6:** Click "← Try another vibe" — should go back

**Step 7:** Try `something funny like a sitcom from the 90s` — should return TV results in a 90s decade

**Step 8:** Run final check:

```bash
npm run check:full
```
Expected: no errors, build succeeds.

---

### Task 7: Post-task protocol

```bash
npx @claude-flow/cli@latest hooks post-task --session-id "$SESSION_ID" 2>/dev/null || true

npx @claude-flow/cli@latest memory store \
  --key "gemini-api-route-pattern" \
  --value "Gemini 1.5 Flash called server-side in /api/mood/route.ts. Key is GEMINI_API_KEY (no NEXT_PUBLIC_ prefix). Strip markdown fences from response before JSON.parse. Always return FALLBACK on any error so the page still loads." \
  --namespace "cineboxd-patterns" 2>/dev/null || true

npx @claude-flow/cli@latest neural optimize --background 2>/dev/null || true
```
