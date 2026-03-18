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
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);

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
    const id = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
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
          <div className="mn-result-actions">
            <a href={`/movie/${room.winner.id}`} className="btn-primary mn-action-btn">
              View Movie
            </a>
            <button
              className="btn-ghost mn-action-btn"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    `We're watching ${room.winner!.title} tonight! 🎬🍿`,
                  );
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {}
              }}
            >
              {copied ? 'Copied!' : 'Share Pick'}
            </button>
            {isHost && (
              <button className="btn-ghost mn-action-btn" onClick={handleNewRound}>
                New Round
              </button>
            )}
          </div>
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
