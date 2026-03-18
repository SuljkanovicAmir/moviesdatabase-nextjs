# Trivia Game Feature (2026-03-17)

Film & TV trivia quiz game in the Explore hub, replacing the disabled "Upcoming" tab.

## What Was Built

- 10-question multiple-choice trivia (5 Film + 5 TV from Open Trivia DB)
- Difficulty selector: Easy / Medium / Hard
- Answer feedback: green glow (correct) / red glow (wrong), 1.5s auto-advance
- Results screen with tier messages and "New Best!" badge
- Firestore score persistence for logged-in users; anonymous play for everyone

## Data Source

Open Trivia DB — free, no API key, 50 requests per session.
- Category 11 = Film, Category 14 = Television
- HTML entities decoded via textarea trick

## Firestore Schema

```
trivia_scores/{uid} → { uid, highScore, lastScore, gamesPlayed, lastPlayedAt }
```

Single doc per user, upserted on each game completion.

## Files Changed

- **Created:** `src/app/discover/TriviaGame.tsx` — client component with full game logic
- **Modified:** `src/app/discover/ExploreHub.tsx` — replaced Upcoming tab with Trivia
- **Modified:** `src/app/globals.css` — trivia styles (container, progress bar, answer grid, results)

## Key Patterns

- Fisher-Yates shuffle for answer randomization
- `document.createElement('textarea')` for HTML entity decoding (client-only, safe in `'use client'` component)
- Async IIFE pattern in useEffect for Firestore reads (project convention: no `.then()` chains)
- Existing `.genre-chip`, `.btn-primary`, `.glass` classes reused — no new design system additions
- Tab state in URL params (`?tab=trivia`) for shareability

## URL

`/discover?tab=trivia`
