import {
  doc,
  collection,
  addDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  updateDoc,
  arrayUnion,
  arrayRemove,
  Timestamp,
} from 'firebase/firestore';
import { db } from './db';

export const addToWatched = async (
  uid: string,
  item: { id: number; title: string; poster?: string; mediaType?: 'movie' | 'tv'; note?: string; rating?: number }
) => {
  await addDoc(collection(db, 'watched'), {
    userID: uid,
    movieID: String(item.id),
    id: item.id,
    title: item.title,
    poster: item.poster ?? '',
    mediaType: item.mediaType ?? 'movie',
    timeStamp: Timestamp.now(),
    watchedAt: Timestamp.now(),
    review: item.note ?? '',
    note: item.note ?? '',
    rating: item.rating ?? 0,
  });
};

export const addToWatchlist = async (
  uid: string,
  item: { id: number; title: string; poster?: string; mediaType?: 'movie' | 'tv' }
) => {
  await addDoc(collection(db, 'watchlist'), {
    userID: uid,
    movieID: String(item.id),
    id: item.id,
    title: item.title,
    poster: item.poster ?? '',
    mediaType: item.mediaType ?? 'movie',
    timeStamp: Timestamp.now(),
    addedAt: Timestamp.now(),
  });
};

export const removeFromWatched = async (uid: string, movieId: number) => {
  const snap = await getDocs(
    query(collection(db, 'watched'), where('userID', '==', uid), where('movieID', '==', String(movieId)))
  );
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
};

export const removeFromWatchlist = async (uid: string, movieId: number) => {
  const snap = await getDocs(
    query(collection(db, 'watchlist'), where('userID', '==', uid), where('movieID', '==', String(movieId)))
  );
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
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

// ── TV Episode Progress ──────────────────────────────────────────────────────

export interface WatchedEpisodeKey {
  userID: string;
  showID: string;
  seasonNumber: number;
  episodeNumber: number;
}

export const markEpisodeWatched = async (key: WatchedEpisodeKey) => {
  await addDoc(collection(db, 'tv_progress'), {
    ...key,
    watchedAt: Timestamp.now(),
  });
};

export const unmarkEpisodeWatched = async (key: WatchedEpisodeKey) => {
  const snap = await getDocs(
    query(
      collection(db, 'tv_progress'),
      where('userID', '==', key.userID),
      where('showID', '==', key.showID),
      where('seasonNumber', '==', key.seasonNumber),
      where('episodeNumber', '==', key.episodeNumber)
    )
  );
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
};

export const getWatchedEpisodesForShow = async (
  userID: string,
  showID: string
): Promise<{ seasonNumber: number; episodeNumber: number }[]> => {
  const snap = await getDocs(
    query(
      collection(db, 'tv_progress'),
      where('userID', '==', userID),
      where('showID', '==', showID)
    )
  );
  return snap.docs.map((d) => ({
    seasonNumber: d.data().seasonNumber as number,
    episodeNumber: d.data().episodeNumber as number,
  }));
};
