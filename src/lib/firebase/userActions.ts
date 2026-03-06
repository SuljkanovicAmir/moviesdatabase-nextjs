import { doc, updateDoc, arrayUnion, arrayRemove, Timestamp } from 'firebase/firestore';
import { db } from './db';

// Temporary inline types until src/types/user.ts is created in Task 4
interface WatchedItem {
  id: number;
  title: string;
  poster: string;
  mediaType: 'movie' | 'tv';
  watchedAt: Timestamp;
  note?: string;
}

interface WatchlistItem {
  id: number;
  title: string;
  poster: string;
  mediaType: 'movie' | 'tv';
  addedAt: Timestamp;
}

export const addToWatched = async (
  uid: string,
  item: Omit<WatchedItem, 'watchedAt'> & { note?: string }
) => {
  await updateDoc(doc(db, 'users', uid), {
    watched: arrayUnion({ ...item, watchedAt: Timestamp.now() }),
  });
};

export const addToWatchlist = async (
  uid: string,
  item: Omit<WatchlistItem, 'addedAt'>
) => {
  await updateDoc(doc(db, 'users', uid), {
    goingToWatch: arrayUnion({ ...item, addedAt: Timestamp.now() }),
  });
};

export const removeFromWatched = async (uid: string, item: WatchedItem) => {
  await updateDoc(doc(db, 'users', uid), { watched: arrayRemove(item) });
};

export const removeFromWatchlist = async (uid: string, item: WatchlistItem) => {
  await updateDoc(doc(db, 'users', uid), { goingToWatch: arrayRemove(item) });
};

export const followUser = async (uid: string, targetUid: string) => {
  await Promise.all([
    updateDoc(doc(db, 'users', uid), { follows: arrayUnion(targetUid) }),
    updateDoc(doc(db, 'users', targetUid), { followers: arrayUnion(uid) }),
  ]);
};

export const unfollowUser = async (uid: string, targetUid: string) => {
  await Promise.all([
    updateDoc(doc(db, 'users', uid), { follows: arrayRemove(targetUid) }),
    updateDoc(doc(db, 'users', targetUid), { followers: arrayRemove(uid) }),
  ]);
};
