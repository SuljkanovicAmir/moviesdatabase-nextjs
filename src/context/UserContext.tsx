'use client';

import React, { createContext, useContext, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { collection, onSnapshot, doc, query, where } from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';
import { auth } from '@/lib/firebase/auth';
import { db } from '@/lib/firebase/db';
import { storage } from '@/lib/firebase/storage';
import { normalizeWatched, normalizeWatchlist } from '@/lib/firebase/normalizers';
import { enrichPosters } from '@/lib/tmdb/poster-utils';
import { useUserStore } from '@/store/userStore';
import type { UserProfile, WatchedItem, WatchlistItem } from '@/types/user';

const BLANK_IMAGE = '/blank.png';

interface UserContextValue {
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signout: () => Promise<void>;
}

const UserContext = createContext<UserContextValue>({} as UserContextValue);

/** Backward-compat hook — reads from Zustand store + exposes auth actions. */
export const useUser = () => {
  const store = useUserStore();
  const { signIn, signUp, signout } = useContext(UserContext);
  return { ...store, signIn, signUp, signout };
};

export function UserProvider({ children }: { children: React.ReactNode }) {
  const { setCurrentUser, setUserID, setPending, setProfile, setWatched, setToWatch, reset } = useUserStore();

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        reset();
        return;
      }

      setCurrentUser(user);
      setUserID(user.uid);

      const unsubDoc = onSnapshot(
        doc(collection(db, 'users'), user.uid),
        async (snap) => {
          const data = snap.data() as UserProfile;
          const image = await getDownloadURL(ref(storage, `avatars/${user.uid}.png`))
            .catch(() => BLANK_IMAGE);

          setProfile({
            userName:      data.name ?? '',
            userAt:        data.at ?? '',
            userBio:       data.bio ?? '',
            userFollows:   data.follows ?? [],
            userFollowers: data.followers ?? [],
            userImage:     image,
          });
          setPending(false);
        },
        (err) => {
          console.error('Firestore snapshot error:', err);
          setPending(false);
        }
      );

      const unsubWatched = onSnapshot(
        query(collection(db, 'watched'), where('userID', '==', user.uid)),
        async (snap) => {
          const raw = snap.docs
            .map((d) => normalizeWatched(d.data() as Record<string, unknown>))
            .sort((a, b) => (b.watchedAt?.seconds ?? 0) - (a.watchedAt?.seconds ?? 0));
          const enriched = await enrichPosters(raw);
          setWatched(enriched as WatchedItem[]);
        }
      );

      const unsubWatchlist = onSnapshot(
        query(collection(db, 'watchlist'), where('userID', '==', user.uid)),
        async (snap) => {
          const raw = snap.docs.map((d) => normalizeWatchlist(d.data() as Record<string, unknown>));
          const enriched = await enrichPosters(raw);
          setToWatch(enriched as WatchlistItem[]);
        }
      );

      return () => { unsubDoc(); unsubWatched(); unsubWatchlist(); };
    });

    return () => unsubAuth();
  }, [setCurrentUser, setUserID, setPending, setProfile, setWatched, setToWatch, reset]);

  const signIn    = (email: string, password: string) => signInWithEmailAndPassword(auth, email, password).then(() => undefined);
  const signUp    = (email: string, password: string) => createUserWithEmailAndPassword(auth, email, password).then(() => undefined);
  const signout   = () => signOut(auth);

  return (
    <UserContext.Provider value={{ signIn, signUp, signout }}>
      {children}
    </UserContext.Provider>
  );
}
