# Movie Night Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build real-time Movie Night rooms where friends join via shareable link, add movies via TMDB search, vote, and pick a winner with an optional tie-breaker wheel spinner.

**Architecture:** New `/movie-night` route with create page and dynamic `[roomId]` page. Firestore real-time listeners (`onSnapshot`) for live updates. Client components for all interactivity. Session-based identity (sessionStorage UUID) so no login required. Wheel spinner is CSS-only animation.

**Tech Stack:** Next.js 16 (App Router), Firebase Firestore (real-time), TMDB search API, CSS animations

---

## Task 1: Create Room Page

The entry point — a simple page where users create a new Movie Night room.

**Files:**
- Create: `src/app/movie-night/create/page.tsx`

**Step 1: Create the create page**

Create `src/app/movie-night/create/page.tsx`:

```tsx
'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

import { db } from '@/lib/firebase/db';
import { useUserStore } from '@/store/userStore';

function generateMemberId(): string {
  return crypto.randomUUID();
}

export default function CreateMovieNight() {
  const router = useRouter();
  const userName = useUserStore((s) => s.userName);
  const [hostName, setHostName] = useState(userName || '');
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!hostName.trim()) return;
    setCreating(true);
    try {
      const memberId = generateMemberId();
      sessionStorage.setItem('movieNightMemberId', memberId);
      sessionStorage.setItem('movieNightMemberName', hostName.trim());

      const roomRef = await addDoc(collection(db, 'movie_nights'), {
        hostId: memberId,
        hostName: hostName.trim(),
        status: 'lobby',
        createdAt: serverTimestamp(),
        winner: null,
      });

      // Add host as first member
      const { doc: docRef, setDoc } = await import('firebase/firestore');
      await setDoc(docRef(db, 'movie_nights', roomRef.id, 'members', memberId), {
        name: hostName.trim(),
        joinedAt: serverTimestamp(),
      });

      router.push(`/movie-night/${roomRef.id}`);
    } catch (err) {
      console.error('Failed to create room:', err);
      setCreating(false);
    }
  };

  return (
    <div className="mn-create-page">
      <h1 className="mn-create-title">Movie Night</h1>
      <p className="mn-create-subtitle">Create a room and invite friends to pick what to watch</p>

      <div className="mn-create-form">
        <label className="mn-label" htmlFor="hostName">Your Name</label>
        <input
          id="hostName"
          className="mn-input"
          type="text"
          placeholder="Enter your name"
          value={hostName}
          onChange={(e) => setHostName(e.target.value)}
          maxLength={20}
        />
        <button
          className="btn-primary mn-create-btn"
          onClick={handleCreate}
          disabled={creating || !hostName.trim()}
        >
          {creating ? 'Creating...' : 'Create Room'}
        </button>
      </div>
    </div>
  );
}
```

**Step 2: Verify**

Run: `npm run check`

**Step 3: Commit**

```bash
git add src/app/movie-night/create/page.tsx
git commit -m "feat: add Movie Night create room page"
```

---

## Task 2: Movie Night Room — Core Component

The main room component with join flow, real-time state, and lobby view.

**Files:**
- Create: `src/app/movie-night/[roomId]/page.tsx`
- Create: `src/app/movie-night/[roomId]/MovieNightRoom.tsx`

**Step 1: Create the server component wrapper**

Create `src/app/movie-night/[roomId]/page.tsx`:

```tsx
import { Suspense } from 'react';

import MovieNightRoom from './MovieNightRoom';

export default async function MovieNightPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;

  return (
    <Suspense fallback={<div className="mn-loading">Loading room...</div>}>
      <MovieNightRoom roomId={roomId} />
    </Suspense>
  );
}
```

**Step 2: Create the main client component**

Create `src/app/movie-night/[roomId]/MovieNightRoom.tsx`:

```tsx
'use client';

import Image from 'next/image';
import { useState, useEffect, useCallback, useRef } from 'react';

import {
  doc,
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  getDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from '@/lib/firebase/db';
import { IMG_SMALL } from '@/lib/tmdb/base';
import { searchMulti } from '@/lib/tmdb/client';
import { useUserStore } from '@/store/userStore';
import type { TMDBSearchResult } from '@/types/tmdb';

import WheelSpinner from './WheelSpinner';

// --- Types ---

interface RoomData {
  hostId: string;
  hostName: string;
  status: 'lobby' | 'voting' | 'result';
  winner: { id: number; title: string; posterPath: string | null } | null;
}

interface MemberData {
  id: string;
  name: string;
}

interface MovieEntry {
  docId: string;
  id: number;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  year: string;
  addedBy: string;
  votes: string[];
}

// --- Helpers ---

function getMemberId(): string | null {
  return sessionStorage.getItem('movieNightMemberId');
}

function getMemberName(): string | null {
  return sessionStorage.getItem('movieNightMemberName');
}

// --- Component ---

export default function MovieNightRoom({ roomId }: { roomId: string }) {
  const userName = useUserStore((s) => s.userName);

  const [room, setRoom] = useState<RoomData | null>(null);
  const [members, setMembers] = useState<MemberData[]>([]);
  const [movies, setMovies] = useState<MovieEntry[]>([]);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [joinName, setJoinName] = useState(userName || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<TMDBSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showWheel, setShowWheel] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>();

  // Check if already joined
  useEffect(() => {
    const id = getMemberId();
    const name = getMemberName();
    if (id && name) {
      setMemberId(id);
      setJoined(true);
    }
  }, []);

  // Subscribe to room
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'movie_nights', roomId), (snap) => {
      if (snap.exists()) {
        setRoom(snap.data() as RoomData);
      } else {
        setNotFound(true);
      }
    });
    return unsub;
  }, [roomId]);

  // Subscribe to members
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'movie_nights', roomId, 'members'), (snap) => {
      setMembers(snap.docs.map((d) => ({ id: d.id, name: (d.data() as { name: string }).name })));
    });
    return unsub;
  }, [roomId]);

  // Subscribe to movies
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'movie_nights', roomId, 'movies'), (snap) => {
      setMovies(
        snap.docs.map((d) => ({ docId: d.id, ...(d.data() as Omit<MovieEntry, 'docId'>) })),
      );
    });
    return unsub;
  }, [roomId]);

  // Join room
  const handleJoin = useCallback(async () => {
    if (!joinName.trim()) return;
    const id = crypto.randomUUID();
    sessionStorage.setItem('movieNightMemberId', id);
    sessionStorage.setItem('movieNightMemberName', joinName.trim());
    await setDoc(doc(db, 'movie_nights', roomId, 'members', id), {
      name: joinName.trim(),
      joinedAt: serverTimestamp(),
    });
    setMemberId(id);
    setJoined(true);
  }, [joinName, roomId]);

  // Search movies
  const handleSearch = useCallback(
    (query: string) => {
      setSearchQuery(query);
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
      if (!query.trim()) {
        setSearchResults([]);
        return;
      }
      searchTimeout.current = setTimeout(async () => {
        setSearching(true);
        try {
          const results = await searchMulti(query);
          setSearchResults(results.filter((r) => r.media_type === 'movie').slice(0, 6));
        } catch {
          setSearchResults([]);
        } finally {
          setSearching(false);
        }
      }, 300);
    },
    [],
  );

  // Add movie
  const handleAddMovie = useCallback(
    async (result: TMDBSearchResult) => {
      if (!memberId) return;
      // Check duplicate
      if (movies.some((m) => m.id === result.id)) return;
      // Max 20 movies
      if (movies.length >= 20) return;

      await addDoc(collection(db, 'movie_nights', roomId, 'movies'), {
        id: result.id,
        title: result.title ?? result.name ?? '',
        posterPath: result.poster_path,
        backdropPath: null,
        year: (result.release_date ?? result.first_air_date ?? '').slice(0, 4),
        addedBy: getMemberName() ?? 'Anonymous',
        votes: [],
      });
      setSearchQuery('');
      setSearchResults([]);
    },
    [memberId, movies, roomId],
  );

  // Vote
  const handleVote = useCallback(
    async (movieDocId: string) => {
      if (!memberId) return;
      const movie = movies.find((m) => m.docId === movieDocId);
      if (!movie) return;
      const ref = doc(db, 'movie_nights', roomId, 'movies', movieDocId);
      if (movie.votes.includes(memberId)) {
        await updateDoc(ref, { votes: arrayRemove(memberId) });
      } else {
        await updateDoc(ref, { votes: arrayUnion(memberId) });
      }
    },
    [memberId, movies, roomId],
  );

  // Remove movie (only the person who added it)
  const handleRemove = useCallback(
    async (movieDocId: string) => {
      await deleteDoc(doc(db, 'movie_nights', roomId, 'movies', movieDocId));
    },
    [roomId],
  );

  // Start voting (host only)
  const handleStartVoting = useCallback(async () => {
    await updateDoc(doc(db, 'movie_nights', roomId), { status: 'voting' });
  }, [roomId]);

  // Pick winner (host only)
  const handlePickWinner = useCallback(async () => {
    if (movies.length === 0) return;
    const sorted = [...movies].sort((a, b) => b.votes.length - a.votes.length);
    const topVotes = sorted[0].votes.length;
    const tied = sorted.filter((m) => m.votes.length === topVotes);

    if (tied.length > 1) {
      setShowWheel(true);
      return;
    }

    const winner = sorted[0];
    await updateDoc(doc(db, 'movie_nights', roomId), {
      status: 'result',
      winner: { id: winner.id, title: winner.title, posterPath: winner.posterPath },
    });
  }, [movies, roomId]);

  // Wheel spinner result
  const handleWheelResult = useCallback(
    async (winner: MovieEntry) => {
      setShowWheel(false);
      await updateDoc(doc(db, 'movie_nights', roomId), {
        status: 'result',
        winner: { id: winner.id, title: winner.title, posterPath: winner.posterPath },
      });
    },
    [roomId],
  );

  // New round
  const handleNewRound = useCallback(async () => {
    // Delete all movies
    for (const movie of movies) {
      await deleteDoc(doc(db, 'movie_nights', roomId, 'movies', movie.docId));
    }
    await updateDoc(doc(db, 'movie_nights', roomId), { status: 'lobby', winner: null });
  }, [movies, roomId]);

  // Copy link
  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/movie-night/${roomId}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }, [roomId]);

  // --- Not Found ---
  if (notFound) {
    return (
      <div className="mn-create-page">
        <h1 className="mn-create-title">Room Not Found</h1>
        <p className="mn-create-subtitle">This Movie Night room doesn&apos;t exist or has expired.</p>
      </div>
    );
  }

  // --- Loading ---
  if (!room) {
    return <div className="mn-loading">Loading room...</div>;
  }

  // --- Join Screen ---
  if (!joined) {
    return (
      <div className="mn-create-page">
        <h1 className="mn-create-title">Join Movie Night</h1>
        <p className="mn-create-subtitle">Hosted by {room.hostName}</p>
        <div className="mn-create-form">
          <label className="mn-label" htmlFor="joinName">Your Name</label>
          <input
            id="joinName"
            className="mn-input"
            type="text"
            placeholder="Enter your name"
            value={joinName}
            onChange={(e) => setJoinName(e.target.value)}
            maxLength={20}
          />
          <button
            className="btn-primary mn-create-btn"
            onClick={handleJoin}
            disabled={!joinName.trim()}
          >
            Join Room
          </button>
        </div>
      </div>
    );
  }

  const isHost = memberId === room.hostId;
  const sortedMovies = [...movies].sort((a, b) => b.votes.length - a.votes.length);

  // --- Wheel Spinner Overlay ---
  if (showWheel) {
    const topVotes = sortedMovies[0]?.votes.length ?? 0;
    const tiedMovies = sortedMovies.filter((m) => m.votes.length === topVotes);
    return <WheelSpinner movies={tiedMovies} onResult={handleWheelResult} />;
  }

  return (
    <div className="mn-room">
      {/* Header */}
      <div className="mn-header">
        <div>
          <h1 className="mn-room-title">Movie Night</h1>
          <div className="mn-members">
            {members.map((m) => (
              <span key={m.id} className="mn-member-tag">
                {m.name}{m.id === room.hostId ? ' (host)' : ''}
              </span>
            ))}
          </div>
        </div>
        <button className="btn-ghost mn-copy-btn" onClick={handleCopyLink}>
          {copied ? 'Copied!' : 'Invite'}
        </button>
      </div>

      {/* Result State */}
      {room.status === 'result' && room.winner && (
        <div className="mn-result">
          <p className="mn-result-label">Tonight&apos;s Pick</p>
          <div className="mn-result-card">
            {room.winner.posterPath && (
              <Image
                src={IMG_SMALL + room.winner.posterPath}
                alt={room.winner.title}
                width={185}
                height={278}
                className="mn-result-poster"
              />
            )}
            <h2 className="mn-result-title">{room.winner.title}</h2>
          </div>
          {isHost && (
            <button className="btn-primary mn-action-btn" onClick={handleNewRound}>
              New Round
            </button>
          )}
        </div>
      )}

      {/* Lobby + Voting States */}
      {room.status !== 'result' && (
        <>
          {/* Search (lobby only) */}
          {room.status === 'lobby' && (
            <div className="mn-search">
              <input
                className="mn-input"
                type="text"
                placeholder="Search for a movie to add..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
              />
              {searching && <p className="mn-search-hint">Searching...</p>}
              {searchResults.length > 0 && (
                <div className="mn-search-results">
                  {searchResults.map((r) => (
                    <button
                      key={r.id}
                      className="mn-search-result"
                      onClick={() => handleAddMovie(r)}
                    >
                      {r.poster_path && (
                        <Image
                          src={IMG_SMALL + r.poster_path}
                          alt=""
                          width={40}
                          height={60}
                          className="mn-search-poster"
                        />
                      )}
                      <div>
                        <p className="mn-search-title">{r.title ?? r.name}</p>
                        <p className="mn-search-year">
                          {(r.release_date ?? r.first_air_date ?? '').slice(0, 4)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Movie List */}
          {movies.length === 0 ? (
            <p className="mn-empty">No movies added yet. Search above to add some!</p>
          ) : (
            <div className="mn-movie-list">
              {sortedMovies.map((movie) => (
                <div key={movie.docId} className="mn-movie-card glass">
                  {movie.posterPath && (
                    <Image
                      src={IMG_SMALL + movie.posterPath}
                      alt=""
                      width={60}
                      height={90}
                      className="mn-movie-poster"
                    />
                  )}
                  <div className="mn-movie-info">
                    <p className="mn-movie-title">{movie.title}</p>
                    <p className="mn-movie-meta">{movie.year} · added by {movie.addedBy}</p>
                  </div>
                  <div className="mn-movie-actions">
                    {room.status === 'voting' && (
                      <button
                        className={`mn-vote-btn${movie.votes.includes(memberId!) ? ' voted' : ''}`}
                        onClick={() => handleVote(movie.docId)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill={movie.votes.includes(memberId!) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                          <path d="M14 9V5a3 3 0 00-6 0v4H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2h-5z" />
                        </svg>
                        <span>{movie.votes.length}</span>
                      </button>
                    )}
                    {room.status === 'lobby' && movie.addedBy === getMemberName() && (
                      <button
                        className="mn-remove-btn"
                        onClick={() => handleRemove(movie.docId)}
                        aria-label="Remove"
                      >
                        &#x2715;
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Host Actions */}
          {isHost && room.status === 'lobby' && movies.length >= 2 && (
            <button className="btn-primary mn-action-btn" onClick={handleStartVoting}>
              Start Voting
            </button>
          )}
          {isHost && room.status === 'voting' && movies.length > 0 && (
            <button className="btn-primary mn-action-btn" onClick={handlePickWinner}>
              Pick Winner
            </button>
          )}

          {!isHost && room.status === 'voting' && (
            <p className="mn-waiting">Vote for your picks — host will pick the winner</p>
          )}
        </>
      )}
    </div>
  );
}
```

**Step 2: Verify**

Run: `npm run check`
Note: Will fail until WheelSpinner exists — that's Task 3.

**Step 3: Commit (after Task 3)**

---

## Task 3: Wheel Spinner Component

CSS-animated wheel spinner for tie-breaking.

**Files:**
- Create: `src/app/movie-night/[roomId]/WheelSpinner.tsx`

**Step 1: Create the wheel spinner**

Create `src/app/movie-night/[roomId]/WheelSpinner.tsx`:

```tsx
'use client';

import { useState, useCallback, useEffect } from 'react';

interface MovieEntry {
  docId: string;
  id: number;
  title: string;
  posterPath: string | null;
  votes: string[];
}

interface WheelSpinnerProps {
  movies: MovieEntry[];
  onResult: (winner: MovieEntry) => void;
}

export default function WheelSpinner({ movies, onResult }: WheelSpinnerProps) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [winner, setWinner] = useState<MovieEntry | null>(null);

  const spin = useCallback(() => {
    if (spinning) return;
    setSpinning(true);
    setWinner(null);

    // Pick random winner
    const winnerIndex = Math.floor(Math.random() * movies.length);
    const segmentAngle = 360 / movies.length;
    // Spin 5-8 full rotations + land on winner segment
    const fullSpins = (5 + Math.floor(Math.random() * 3)) * 360;
    const targetAngle = fullSpins + (360 - winnerIndex * segmentAngle - segmentAngle / 2);

    setRotation(targetAngle);

    setTimeout(() => {
      setSpinning(false);
      setWinner(movies[winnerIndex]);
    }, 4000);
  }, [spinning, movies]);

  // Auto-spin on mount
  useEffect(() => {
    const timer = setTimeout(spin, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const segmentAngle = 360 / movies.length;

  return (
    <div className="mn-wheel-overlay">
      <h2 className="mn-wheel-title">
        {winner ? `${winner.title} wins!` : 'Breaking the tie...'}
      </h2>

      <div className="mn-wheel-container">
        <div className="mn-wheel-pointer">&#x25BC;</div>
        <div
          className="mn-wheel"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? 'transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)' : 'none',
          }}
        >
          {movies.map((movie, i) => (
            <div
              key={movie.docId}
              className={`mn-wheel-segment${winner?.docId === movie.docId ? ' winner' : ''}`}
              style={{
                transform: `rotate(${i * segmentAngle}deg) skewY(-${90 - segmentAngle}deg)`,
              }}
            >
              <span
                className="mn-wheel-label"
                style={{
                  transform: `skewY(${90 - segmentAngle}deg) rotate(${segmentAngle / 2}deg)`,
                }}
              >
                {movie.title.length > 15 ? movie.title.slice(0, 15) + '...' : movie.title}
              </span>
            </div>
          ))}
        </div>
      </div>

      {winner && (
        <button
          className="btn-primary mn-action-btn"
          onClick={() => onResult(winner)}
        >
          Let&apos;s Watch It!
        </button>
      )}
    </div>
  );
}
```

**Step 2: Verify**

Run: `npm run check`

**Step 3: Commit**

```bash
git add src/app/movie-night/
git commit -m "feat: add Movie Night rooms with voting, search, and wheel spinner"
```

---

## Task 4: Movie Night CSS Styles

**Files:**
- Create: `src/app/styles/_movie-night.css`
- Modify: `src/app/globals.css`

**Step 1: Create the styles**

Create `src/app/styles/_movie-night.css`:

```css
/* ===== Movie Night ===== */

/* Create / Join page */
.mn-create-page {
  max-width: 400px;
  margin: 0 auto;
  padding: 80px 16px;
  text-align: center;
}

.mn-create-title {
  font-family: var(--font-dm-serif);
  font-size: 2rem;
  margin-bottom: 8px;
}

.mn-create-subtitle {
  color: rgba(255, 255, 255, 0.5);
  font-size: 0.9rem;
  margin-bottom: 32px;
}

.mn-create-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  text-align: left;
}

.mn-label {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.5);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.mn-input {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 12px 16px;
  font-size: 0.95rem;
  color: #fff;
  outline: none;
  transition: border-color 0.2s;
  width: 100%;
}

.mn-input:focus {
  border-color: rgba(255, 255, 255, 0.3);
}

.mn-create-btn {
  margin-top: 8px;
  padding: 12px;
  font-size: 1rem;
}

.mn-loading {
  text-align: center;
  padding: 80px 16px;
  color: rgba(255, 255, 255, 0.5);
}

/* Room */
.mn-room {
  max-width: 600px;
  margin: 0 auto;
  padding: 24px 16px;
}

.mn-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.mn-room-title {
  font-family: var(--font-dm-serif);
  font-size: 1.5rem;
  margin-bottom: 8px;
}

.mn-members {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mn-member-tag {
  font-size: 0.75rem;
  padding: 2px 8px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.6);
}

.mn-copy-btn {
  white-space: nowrap;
  padding: 8px 16px;
  font-size: 0.85rem;
}

/* Search */
.mn-search {
  margin-bottom: 20px;
  position: relative;
}

.mn-search-hint {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.4);
  margin-top: 8px;
}

.mn-search-results {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: var(--bg-base);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  margin-top: 4px;
  z-index: 10;
  max-height: 300px;
  overflow-y: auto;
}

.mn-search-result {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  width: 100%;
  background: none;
  border: none;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  color: #fff;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s;
}

@media (hover: hover) {
  .mn-search-result:hover {
    background: rgba(255, 255, 255, 0.05);
  }
}

.mn-search-poster {
  border-radius: 4px;
  flex-shrink: 0;
}

.mn-search-title {
  font-size: 0.9rem;
  font-weight: 500;
}

.mn-search-year {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.4);
}

/* Movie list */
.mn-movie-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
}

.mn-movie-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 12px;
}

.mn-movie-poster {
  border-radius: 6px;
  flex-shrink: 0;
}

.mn-movie-info {
  flex: 1;
  min-width: 0;
}

.mn-movie-title {
  font-size: 0.9rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mn-movie-meta {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.4);
  margin-top: 2px;
}

.mn-movie-actions {
  flex-shrink: 0;
}

.mn-vote-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 8px 12px;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  font-size: 0.85rem;
  transition: all 0.2s;
}

.mn-vote-btn.voted {
  background: rgba(229, 25, 30, 0.15);
  border-color: var(--accent);
  color: var(--accent);
}

.mn-remove-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.3);
  cursor: pointer;
  font-size: 0.9rem;
  padding: 4px 8px;
}

.mn-empty {
  text-align: center;
  color: rgba(255, 255, 255, 0.4);
  padding: 40px 0;
  font-size: 0.9rem;
}

.mn-action-btn {
  display: block;
  width: 100%;
  padding: 14px;
  font-size: 1rem;
  margin-top: 16px;
}

.mn-waiting {
  text-align: center;
  color: rgba(255, 255, 255, 0.4);
  font-size: 0.85rem;
  margin-top: 16px;
  font-style: italic;
}

/* Result */
.mn-result {
  text-align: center;
  padding: 24px 0;
}

.mn-result-label {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.5);
  text-transform: uppercase;
  letter-spacing: 2px;
  margin-bottom: 16px;
}

.mn-result-card {
  display: inline-block;
}

.mn-result-poster {
  border-radius: 12px;
  margin-bottom: 16px;
}

.mn-result-title {
  font-family: var(--font-dm-serif);
  font-size: 1.8rem;
}

/* Wheel spinner */
.mn-wheel-overlay {
  text-align: center;
  padding: 40px 16px;
  max-width: 400px;
  margin: 0 auto;
}

.mn-wheel-title {
  font-family: var(--font-dm-serif);
  font-size: 1.5rem;
  margin-bottom: 32px;
}

.mn-wheel-container {
  position: relative;
  width: 280px;
  height: 280px;
  margin: 0 auto 32px;
}

.mn-wheel-pointer {
  position: absolute;
  top: -20px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 1.5rem;
  color: var(--accent);
  z-index: 2;
}

.mn-wheel {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  position: relative;
  overflow: hidden;
  border: 3px solid rgba(255, 255, 255, 0.1);
}

.mn-wheel-segment {
  position: absolute;
  width: 50%;
  height: 50%;
  top: 0;
  right: 0;
  transform-origin: 0% 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mn-wheel-segment:nth-child(odd) {
  background: rgba(229, 25, 30, 0.3);
}

.mn-wheel-segment:nth-child(even) {
  background: rgba(255, 255, 255, 0.08);
}

.mn-wheel-segment.winner {
  background: rgba(74, 222, 128, 0.3);
}

.mn-wheel-label {
  font-size: 0.65rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
  text-align: center;
  padding: 4px;
  display: block;
  width: 100%;
}
```

**Step 2: Add import to globals.css**

In `src/app/globals.css`, before the `_error.css` import, add:

```css
@import './styles/_movie-night.css';
```

**Step 3: Verify**

Run: `npm run check`

**Step 4: Commit**

```bash
git add src/app/styles/_movie-night.css src/app/globals.css
git commit -m "style: add Movie Night room styles with wheel spinner"
```

---

## Task 5: Final Verification

**Step 1: Full build check**

Run: `npm run check:full`

**Step 2: Visual verification**

- Go to `/movie-night/create` — enter name, create room
- Copy link, open in another tab — join as different user
- Search and add movies
- Host clicks "Start Voting" → both tabs see voting state
- Vote on movies → counts update in real-time
- Host clicks "Pick Winner" → winner shown
- Test tie: add 2 movies, give each 1 vote → wheel should spin

**Step 3: Create feature documentation**

Create `docs/2026-03-18-movie-night.md`.

**Step 4: Update memory**

Update `memory/MEMORY.md` and `memory/project_features_state.md`.

**Step 5: Commit docs**

```bash
git add docs/ src/
git commit -m "docs: add Movie Night feature documentation"
```
