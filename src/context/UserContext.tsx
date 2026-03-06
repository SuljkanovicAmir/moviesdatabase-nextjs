'use client';

import React, { createContext, useState, useEffect, useContext } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { collection, onSnapshot, doc } from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';
import { auth } from '@/lib/firebase/auth';
import { db } from '@/lib/firebase/db';
import { storage } from '@/lib/firebase/storage';
import type { UserProfile, WatchedItem, WatchlistItem } from '@/types/user';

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
              watched: data.watched ?? [],
              goingToWatch: data.goingToWatch ?? [],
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

        return () => unsubscribeDoc();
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
        userWatched: userData.watched ?? [],
        userToWatch: userData.goingToWatch ?? [],
        signIn,
        signUp,
        signout,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}
