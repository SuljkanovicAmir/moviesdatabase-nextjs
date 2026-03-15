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

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;

interface MediaMeta {
  genres: string[];
  runtime: number | undefined;
  director: string | undefined;
  country: string | undefined;
  year: number | undefined;
}

async function fetchMediaMeta(id: number, mediaType: 'movie' | 'tv'): Promise<MediaMeta> {
  try {
    const res = await fetch(
      `${TMDB_BASE}/${mediaType}/${id}?api_key=${TMDB_KEY}&append_to_response=credits`,
      { cache: 'no-store' }
    );
    if (!res.ok) return { genres: [], runtime: undefined, director: undefined, country: undefined, year: undefined };
    const d = await res.json();

    const genres: string[] = (d.genres ?? []).map((g: { name: string }) => g.name);

    let runtime: number | undefined;
    if (mediaType === 'movie') {
      runtime = typeof d.runtime === 'number' && d.runtime > 0 ? d.runtime : undefined;
    } else {
      const rt = (d.episode_run_time ?? [])[0];
      runtime = typeof rt === 'number' && rt > 0 ? rt : undefined;
    }

    let director: string | undefined;
    if (mediaType === 'movie') {
      const crew: { job: string; name: string }[] = d.credits?.crew ?? [];
      director = crew.find((c) => c.job === 'Director')?.name;
    } else {
      const creators: { name: string }[] = d.created_by ?? [];
      director = creators[0]?.name;
    }

    let country: string | undefined;
    if (mediaType === 'movie') {
      country = (d.production_countries ?? [])[0]?.iso_3166_1;
    } else {
      country = (d.origin_country ?? [])[0];
    }

    const dateStr: string | undefined = mediaType === 'movie' ? d.release_date : d.first_air_date;
    const year = dateStr ? new Date(dateStr).getFullYear() : undefined;

    return { genres, runtime, director, country, year };
  } catch {
    return { genres: [], runtime: undefined, director: undefined, country: undefined, year: undefined };
  }
}

export const addToWatched = async (
  uid: string,
  item: { id: number; title: string; poster?: string; mediaType?: 'movie' | 'tv'; note?: string; rating?: number; name?: string }
) => {
  const mediaType = item.mediaType ?? 'movie';
  const meta = await fetchMediaMeta(item.id, mediaType);

  await addDoc(collection(db, 'watched'), {
    userID: uid,
    movieID: String(item.id),
    id: item.id,
    title: item.title,
    poster: item.poster ?? '',
    mediaType,
    name: item.name ?? '',
    timeStamp: Timestamp.now(),
    watchedAt: Timestamp.now(),
    review: item.note ?? '',
    note: item.note ?? '',
    rating: item.rating ?? 0,
    genres: meta.genres,
    runtime: meta.runtime ?? null,
    director: meta.director ?? null,
    country: meta.country ?? null,
    year: meta.year ?? null,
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

export const backfillWatchedMeta = async (uid: string): Promise<void> => {
  const snap = await getDocs(
    query(collection(db, 'watched'), where('userID', '==', uid))
  );

  const needsBackfill = snap.docs.filter((d) => {
    const data = d.data();
    return data.genres === undefined || data.genres === null;
  });

  if (!needsBackfill.length) return;

  await Promise.allSettled(
    needsBackfill.map(async (docSnap) => {
      const data = docSnap.data();
      const id = Number(data.movieID ?? data.id ?? 0);
      const mediaType: 'movie' | 'tv' = (data.mediaType as 'movie' | 'tv') ?? 'movie';
      if (!id) return;
      const meta = await fetchMediaMeta(id, mediaType);
      await updateDoc(docSnap.ref, {
        genres: meta.genres,
        runtime: meta.runtime ?? null,
        director: meta.director ?? null,
        country: meta.country ?? null,
        year: meta.year ?? null,
      });
    })
  );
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
