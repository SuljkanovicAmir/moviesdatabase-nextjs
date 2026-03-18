# Movie Night — Design Document

**Date:** 2026-03-18
**Goal:** Real-time Movie Night rooms where friends join via link, add movies, vote, and pick a winner with an optional tie-breaker wheel spinner.

---

## Overview

Host creates a room, gets a shareable link, sends to group chat. Friends join (no account needed), everyone adds movies via TMDB search, votes, and the top-voted movie wins. Ties broken by animated wheel spinner.

## Route

`/movie-night/[roomId]` — single page, all states handled client-side.
`/movie-night/create` — create a new room.

## Flow

```
Host creates room → gets shareable link → sends to group chat
Friends open link → enter display name (or auto-fill if logged in)
Everyone searches + adds movies → everyone votes (thumbs up)
Host clicks "Pick Winner" → top-voted movie wins
If tie → animated wheel spinner breaks the tie
```

## Firestore Schema

```
movie_nights/{roomId} → {
  hostId: string,
  hostName: string,
  status: 'lobby' | 'voting' | 'result',
  createdAt: Timestamp,
  winner: { id: number, title: string, posterPath: string | null } | null,
}

movie_nights/{roomId}/members/{memberId} → {
  name: string,
  joinedAt: Timestamp,
}

movie_nights/{roomId}/movies/{movieId} → {
  id: number,
  title: string,
  posterPath: string | null,
  backdropPath: string | null,
  year: string,
  addedBy: string,
  votes: string[],  // array of member IDs who voted
}
```

Real-time via `onSnapshot` — all participants see updates instantly.

## Room States

### Lobby
- Members join, see who's in the room
- Everyone can search TMDB and add movies to the pool
- Host sees "Start Voting" button (enabled when >= 2 movies)
- Copy link button to share room

### Voting
- Each member can vote for as many movies as they want (toggle on/off)
- Vote counts visible in real-time
- Host sees "Pick Winner" button

### Result
- Winner displayed prominently with backdrop image
- If tied: animated wheel spinner picks randomly from tied movies
- "New Round" button to reset back to lobby

## Wheel Spinner

CSS-only animated wheel for tie-breaking:
- Circular segments with movie titles
- Spin animation: fast → ease-out → stop on winner
- Random final rotation determined before animation starts
- Only shown when 2+ movies are tied for top votes

## UI Components

### Room Header
- Room name, member count (avatars)
- Copy link button (clipboard)
- Room status indicator

### Movie Search (Lobby)
- Inline search bar using existing `searchMulti` from TMDB client
- Results dropdown with poster + title + year
- Click to add to the pool

### Movie Grid (Lobby + Voting)
- Cards: poster + title + year + vote count
- Vote button: toggle, shows your vote highlighted
- Added by: small label showing who suggested it

### Member List
- Small row of member names/initials
- Host badge on the host

## Access & Identity

- Anyone with the link can join — no login required
- Logged-in users: auto-fill display name from `useUserStore`
- Anonymous users: prompted to enter a display name
- Host identified by `memberId` stored in `sessionStorage`
- `memberId` is a random UUID generated on room creation/join

## Files

- **Create:** `src/app/movie-night/create/page.tsx` — create room page
- **Create:** `src/app/movie-night/[roomId]/page.tsx` — server component wrapper
- **Create:** `src/app/movie-night/[roomId]/MovieNightRoom.tsx` — main client component
- **Create:** `src/app/movie-night/[roomId]/WheelSpinner.tsx` — tie-breaker wheel
- **Create:** `src/app/styles/_movie-night.css` — all movie night styles
- **Modify:** `src/app/globals.css` — import `_movie-night.css`

## Edge Cases

- Room expires after 24 hours (or host can delete)
- If host leaves, room stays (anyone can still vote)
- If all movies removed, "Start Voting" disabled
- Empty room with no members for 1 hour → stale (no auto-delete, just stops being useful)
- Maximum 20 movies per room to prevent clutter
- Duplicate movie prevention (check by TMDB ID before adding)
