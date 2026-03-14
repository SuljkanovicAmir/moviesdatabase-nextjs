'use client';

import React, { createContext, useState, useEffect, useContext } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { collection, onSnapshot, doc, query, where } from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';
import { auth } from '@/lib/firebase/auth';
import { db } from '@/lib/firebase/db';
import { storage } from '@/lib/firebase/storage';
import type { UserProfile, WatchedItem, WatchlistItem } from '@/types/user';
import type { Timestamp } from 'firebase/firestore';

const BLANK_IMAGE = '/blank.png';

interface UserContextValue {
  currentUser: User | null;
  userID: string | null;
  pending: boolean;
  userName: string;
  userImage: string;
  userAt: string;
  userBio: string;
  userFollows: string[];
  userFollowers: string[];
  userWatched: WatchedItem[];
  userToWatch: WatchlistItem[];
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signout: () => Promise<void>;
}

export const UserContext = createContext<UserContextValue>({} as UserContextValue);

export const useUser = () => useContext(UserContext);

function normalizeWatched(data: Record<string, unknown>): WatchedItem {
  return {
    id: Number(data.movieID ?? data.id ?? 0),
    title: (data.title as string) ?? '',
    poster: (data.poster as string) ?? '',
    mediaType: (data.mediaType as 'movie' | 'tv') ?? 'movie',
    watchedAt: (data.timeStamp ?? data.watchedAt) as Timestamp,
    note: (data.review as string) || (data.note as string) || undefined,
    rating: typeof data.rating === 'number' ? data.rating : undefined,
    genres: Array.isArray(data.genres) ? (data.genres as string[]) : undefined,
    runtime: typeof data.runtime === 'number' && data.runtime > 0 ? data.runtime : undefined,
    director: typeof data.director === 'string' && data.director ? data.director : undefined,
    country: typeof data.country === 'string' && data.country ? data.country : undefined,
    year: typeof data.year === 'number' && data.year > 0 ? data.year : undefined,
  };
}

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;

async function enrichPosters<T extends { id: number; poster?: string; mediaType?: 'movie' | 'tv' }>(
  items: T[]
): Promise<T[]> {
  const missing = items.filter((i) => !i.poster);
  if (!missing.length) return items;

  const fetched = await Promise.allSettled(
    missing.map((item) => {
      const type = item.mediaType ?? 'movie';
      return fetch(`${TMDB_BASE}/${type}/${item.id}?api_key=${TMDB_KEY}`)
        .then((r) => r.json())
        .then((d) => ({ id: item.id, poster: (d.poster_path as string) ?? '' }));
    })
  );

  const posterMap = new Map<number, string>();
  fetched.forEach((r) => {
    if (r.status === 'fulfilled') posterMap.set(r.value.id, r.value.poster);
  });

  return items.map((i) =>
    posterMap.has(i.id) ? { ...i, poster: posterMap.get(i.id)! } : i
  );
}

function normalizeWatchlist(data: Record<string, unknown>): WatchlistItem {
  return {
    id: Number(data.movieID ?? data.id ?? 0),
    title: (data.title as string) ?? '',
    poster: (data.poster as string) ?? '',
    mediaType: (data.mediaType as 'movie' | 'tv') ?? 'movie',
    addedAt: (data.timeStamp ?? data.addedAt) as Timestamp,
  };
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userID, setUserID] = useState<string | null>(null);
  const [pending, setPending] = useState(true);
  const [userData, setUserData] = useState<Partial<UserProfile> & { image?: string }>({});

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        setUserID(user.uid);

        const unsubscribeDoc = onSnapshot(
          doc(collection(db, 'users'), user.uid),
          (snap) => {
            const data = snap.data() as UserProfile;
            setUserData((prev) => ({
              ...prev,
              name: data.name,
              bio: data.bio ?? '',
              at: data.at,
              follows: data.follows ?? [],
              followers: data.followers ?? [],
            }));

            getDownloadURL(ref(storage, `avatars/${user.uid}.png`))
              .then((url) => setUserData((prev) => ({ ...prev, image: url })))
              .catch(() => setUserData((prev) => ({ ...prev, image: BLANK_IMAGE })))
              .finally(() => setPending(false));
          },
          (err) => {
            console.error('Firestore snapshot error:', err);
            setPending(false);
          }
        );

        const unsubWatched = onSnapshot(
          query(collection(db, 'watched'), where('userID', '==', user.uid)),
          async (snap) => {
            const raw = snap.docs.map((d) => normalizeWatched(d.data() as Record<string, unknown>));
            raw.sort((a, b) => (b.watchedAt?.seconds ?? 0) - (a.watchedAt?.seconds ?? 0));
            const enriched = await enrichPosters(raw);
            setUserData((prev) => ({ ...prev, watched: enriched }));
          }
        );

        const unsubWatchlist = onSnapshot(
          query(collection(db, 'watchlist'), where('userID', '==', user.uid)),
          async (snap) => {
            const raw = snap.docs.map((d) => normalizeWatchlist(d.data() as Record<string, unknown>));
            const enriched = await enrichPosters(raw);
            setUserData((prev) => ({ ...prev, goingToWatch: enriched }));
          }
        );

        return () => { unsubscribeDoc(); unsubWatched(); unsubWatchlist(); };
      } else {
        setCurrentUser(null);
        setUserID(null);
        setUserData({ image: BLANK_IMAGE });
        setPending(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async (email: string, password: string) => {
    await createUserWithEmailAndPassword(auth, email, password);
  };

  const signout = async () => {
    await signOut(auth);
  };

  return (
    <UserContext.Provider
      value={{
        currentUser,
        userID,
        pending,
        userName: userData.name ?? '',
        userImage: userData.image ?? BLANK_IMAGE,
        userAt: userData.at ?? '',
        userBio: userData.bio ?? '',
        userFollows: userData.follows ?? [],
        userFollowers: userData.followers ?? [],
        userWatched: (userData.watched as WatchedItem[]) ?? [],
        userToWatch: (userData.goingToWatch as WatchlistItem[]) ?? [],
        signIn,
        signUp,
        signout,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}
