# Movie Night Feature (2026-03-18)

Real-time Movie Night rooms where friends join via shareable link, add movies, vote, and pick a winner with a color wheel spinner.

## What Was Built

- `/movie-night/create` — create room, enter name, get shareable link
- `/movie-night/[roomId]` — join room, search + add movies, vote, pick winner
- Canvas-based color wheel spinner for tie-breaking
- Floating action button (FAB) on every page for quick access
- Post-winner actions: View Movie, Share Pick, New Round

## Firestore Collections

```
movie_nights/{roomId} → { hostId, hostName, status, winner, createdAt }
movie_nights/{roomId}/members/{memberId} → { name, joinedAt }
movie_nights/{roomId}/movies/{movieId} → { id, title, posterPath, year, addedBy, votes[] }
```

## Files Created

- `src/app/movie-night/create/page.tsx` — create room page
- `src/app/movie-night/[roomId]/page.tsx` — server component wrapper
- `src/app/movie-night/[roomId]/MovieNightRoom.tsx` — main client component (real-time)
- `src/app/movie-night/[roomId]/WheelSpinner.tsx` — canvas wheel spinner
- `src/components/features/MovieNightFab.tsx` — floating action button
- `src/app/styles/_movie-night.css` — all styles

## Files Modified

- `src/app/globals.css` — import `_movie-night.css`
- `src/app/layout.tsx` — add MovieNightFab
- `firestore.rules` — add movie_nights rules (open read/write)

## Key Patterns

- **No auth required:** Session-based identity via `sessionStorage` UUID. Anyone with link can join.
- **crypto.randomUUID fallback:** Fails on HTTP non-localhost. Use `Math.random().toString(36)` fallback.
- **Canvas wheel > CSS pie segments:** CSS `skewY` pie charts break with variable segment counts. Canvas `arc()` + text rotation is reliable.
- **Firestore real-time:** `onSnapshot` on room, members, and movies collections for instant updates across all participants.
- **Search dropdown opacity:** Semi-transparent glass backgrounds cause text bleed-through. Use opaque `rgb()` for dropdowns.

## Room States

1. **Lobby** — members join, add movies via TMDB search
2. **Voting** — toggle votes, real-time counts visible
3. **Result** — winner displayed with View Movie / Share / New Round options
4. **Tie** — canvas wheel spinner picks randomly from tied movies
