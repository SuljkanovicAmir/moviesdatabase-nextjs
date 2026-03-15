# Cineboxd V2 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Full rewrite of Cineboxd on branch `refactor/v2` — Next.js 15 + TypeScript + Tailwind + Firebase 11, fixing all bugs and adding reviews/notes, stats page, and friends feed.

**Architecture:** Big-bang rewrite in a new branch. Scaffold fresh Next.js 15 app, port all existing features with fixes, then add new features. Server Components for TMDB data, Client Components only for Firebase real-time and interactivity. Firebase initialized as singleton from env vars.

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, Firebase 11, TMDB REST API, Framer Motion, react-toastify, recharts (stats)

**Design doc:** `docs/plans/2026-03-07-cineboxd-v2-design.md`

---

## Task 1: Create branch and scaffold Next.js 15 project

**Files:**
- Create: `refactor/v2` git branch (no files, just branch)

**Step 1: Create the new branch**

```bash
git checkout -b refactor/v2
```

Expected: Switched to a new branch 'refactor/v2'

**Step 2: Scaffold Next.js 15 app with TypeScript + Tailwind into a temp dir, then copy src/**

```bash
npx create-next-app@latest cineboxd-v2 --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --no-git
```

Then manually move contents of `cineboxd-v2/` into the repo root, merging with existing structure. Keep existing `public/`, `docs/`, `.git/`, `.env.local`.

**Step 3: Remove temp dir**

```bash
rm -rf cineboxd-v2
```

**Step 4: Verify app boots**

```bash
npm run dev
```

Expected: Next.js 15 app running at localhost:3000 with default page.

**Step 5: Commit scaffold**

```bash
git add -A
git commit -m "feat: scaffold Next.js 15 TypeScript Tailwind app on refactor/v2"
```

---

## Task 2: Install dependencies

**Files:**
- Modify: `package.json`

**Step 1: Install runtime deps**

```bash
npm install firebase@^11 framer-motion@^11 react-toastify@^10 recharts@^2 next-themes@^0.4
```

**Step 2: Install shadcn/ui**

```bash
npx shadcn@latest init
```

Choose: Default style, Slate base color, CSS variables yes.

**Step 3: Add core shadcn components**

```bash
npx shadcn@latest add button dialog input label textarea badge avatar tabs card
```

**Step 4: Remove old/unused deps from package.json**

Remove: `@next/font`, `react-router-dom`, `react-helmet`, `encoding`, `dotenv-webpack`, `@netlify/plugin-nextjs`, `react-image-file-resizer`, `next-seo`

```bash
npm uninstall @next/font react-router-dom react-helmet encoding dotenv-webpack react-image-file-resizer next-seo
npm uninstall --save-dev @netlify/plugin-nextjs dotenv-webpack
```

**Step 5: Verify build**

```bash
npm run build
```

Expected: Build succeeds (default page only).

**Step 6: Commit**

```bash
git add package.json package-lock.json
git commit -m "feat: install deps, remove legacy packages, init shadcn"
```

---

## Task 3: Environment variables and Firebase singleton

**Files:**
- Create: `src/lib/firebase/config.ts`
- Create: `src/lib/firebase/auth.ts`
- Create: `src/lib/firebase/db.ts`
- Create: `src/lib/firebase/storage.ts`
- Create: `.env.local` (do NOT commit this file)

**Step 1: Create `.env.local`**

```env
NEXT_PUBLIC_TMDB_API_KEY=your_tmdb_key_here
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyAumTozTEobjbTj71JKNATUi28nRMPNAMo
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=movieandtv-1c76f.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=movieandtv-1c76f
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=movieandtv-1c76f.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=833630000502
NEXT_PUBLIC_FIREBASE_APP_ID=1:833630000502:web:26c093d2482db3a8bc5657
```

**Step 2: Create `src/lib/firebase/config.ts`**

```typescript
import { initializeApp, getApps, getApp } from 'firebase/app';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
```

**Step 3: Create `src/lib/firebase/auth.ts`**

```typescript
import { getAuth } from 'firebase/auth';
import { app } from './config';

export const auth = getAuth(app);
```

**Step 4: Create `src/lib/firebase/db.ts`**

```typescript
import { getFirestore } from 'firebase/firestore';
import { app } from './config';

export const db = getFirestore(app);
```

**Step 5: Create `src/lib/firebase/storage.ts`**

```typescript
import { getStorage } from 'firebase/storage';
import { app } from './config';

export const storage = getStorage(app);
```

**Step 6: Verify `.env.local` is in `.gitignore`**

Check `.gitignore` contains `.env.local`. If not, add it.

**Step 7: Commit (do NOT include .env.local)**

```bash
git add src/lib/firebase/
git commit -m "feat: firebase singleton from env vars, remove hardcoded credentials"
```

---

## Task 4: TypeScript types

**Files:**
- Create: `src/types/tmdb.ts`
- Create: `src/types/user.ts`

**Step 1: Create `src/types/tmdb.ts`**

```typescript
export interface TMDBMovie {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  runtime: number;
  genres: { id: number; name: string }[];
  media_type?: 'movie';
}

export interface TMDBShow {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string;
  vote_average: number;
  number_of_seasons: number;
  genres: { id: number; name: string }[];
  media_type?: 'tv';
}

export interface TMDBCastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

export interface TMDBSearchResult {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  media_type: 'movie' | 'tv' | 'person';
}

export type TMDBMedia = TMDBMovie | TMDBShow;
```

**Step 2: Create `src/types/user.ts`**

```typescript
import { Timestamp } from 'firebase/firestore';

export interface WatchedItem {
  id: number;
  title: string;
  poster: string;
  mediaType: 'movie' | 'tv';
  watchedAt: Timestamp;
  note?: string;
}

export interface WatchlistItem {
  id: number;
  title: string;
  poster: string;
  mediaType: 'movie' | 'tv';
  addedAt: Timestamp;
}

export interface UserProfile {
  name: string;
  at: string;
  bio: string;
  followers: string[];
  follows: string[];
  watched: WatchedItem[];
  goingToWatch: WatchlistItem[];
}
```

**Step 3: Commit**

```bash
git add src/types/
git commit -m "feat: TypeScript types for TMDB and user data"
```

---

## Task 5: TMDB fetch helpers

**Files:**
- Create: `src/lib/tmdb/client.ts`

**Step 1: Create `src/lib/tmdb/client.ts`**

```typescript
import { TMDBMovie, TMDBShow, TMDBCastMember, TMDBSearchResult } from '@/types/tmdb';

const BASE = 'https://api.themoviedb.org/3';
const KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;
export const IMG = 'https://image.tmdb.org/t/p/w1280';
export const IMG_SMALL = 'https://image.tmdb.org/t/p/w185';

async function tmdb<T>(path: string, revalidate = 43200): Promise<T> {
  const res = await fetch(`${BASE}${path}?api_key=${KEY}`, {
    next: { revalidate },
  });
  if (!res.ok) throw new Error(`TMDB error: ${res.status} ${path}`);
  return res.json();
}

export const getTrending = (type: 'all' | 'movie' | 'tv') =>
  tmdb<{ results: (TMDBMovie | TMDBShow)[] }>(`/trending/${type}/week`);

export const getMovie = (id: string) =>
  tmdb<TMDBMovie>(`/movie/${id}`);

export const getShow = (id: string) =>
  tmdb<TMDBShow>(`/tv/${id}`);

export const getMovieCast = (id: string) =>
  tmdb<{ cast: TMDBCastMember[] }>(`/movie/${id}/credits`);

export const getShowCast = (id: string) =>
  tmdb<{ cast: TMDBCastMember[] }>(`/tv/${id}/credits`);

export const getSimilarMovies = (id: string) =>
  tmdb<{ results: TMDBMovie[] }>(`/movie/${id}/similar`);

export const getSimilarShows = (id: string) =>
  tmdb<{ results: TMDBShow[] }>(`/tv/${id}/similar`);

export const getUpcomingMovies = () =>
  tmdb<{ results: TMDBMovie[] }>(`/movie/upcoming`);

export const getPopularMovies = () =>
  tmdb<{ results: TMDBMovie[] }>(`/movie/popular`);

export const getTopRatedMovies = () =>
  tmdb<{ results: TMDBMovie[] }>(`/movie/top_rated`);

export const getTopRatedShows = () =>
  tmdb<{ results: TMDBShow[] }>(`/tv/top_rated`);

export const getOnAirShows = () =>
  tmdb<{ results: TMDBShow[] }>(`/tv/on_the_air`);

export const getTrendingShows = () =>
  tmdb<{ results: TMDBShow[] }>(`/trending/tv/week`);

export const getPopularShows = () =>
  tmdb<{ results: TMDBShow[] }>(`/tv/popular`);

export const getCastDetails = (id: string) =>
  tmdb<{ name: string; biography: string; profile_path: string | null; known_for_department: string }>(`/person/${id}`);

export const getCastMovies = (id: string) =>
  tmdb<{ cast: TMDBMovie[] }>(`/person/${id}/movie_credits`);

export const searchMulti = async (query: string): Promise<TMDBSearchResult[]> => {
  const res = await fetch(
    `${BASE}/search/multi?api_key=${KEY}&query=${encodeURIComponent(query)}&include_adult=false`,
    { next: { revalidate: 0 } }
  );
  if (!res.ok) return [];
  const data = await res.json();
  return data.results.filter((r: TMDBSearchResult) => r.media_type !== 'person');
};
```

**Step 2: Commit**

```bash
git add src/lib/tmdb/
git commit -m "feat: typed TMDB fetch helpers"
```

---

## Task 6: UserContext (cleaned up)

**Files:**
- Create: `src/context/UserContext.tsx`

**Step 1: Create `src/context/UserContext.tsx`**

```typescript
'use client';

import React, { createContext, useState, useEffect, useContext } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { collection, onSnapshot, doc } from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';
import { auth } from '@/lib/firebase/auth';
import { db } from '@/lib/firebase/db';
import { storage } from '@/lib/firebase/storage';
import { UserProfile } from '@/types/user';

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
  userWatched: UserProfile['watched'];
  userToWatch: UserProfile['goingToWatch'];
  db: typeof db;
  storage: typeof storage;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signout: () => Promise<void>;
}

export const UserContext = createContext<UserContextValue>({} as UserContextValue);

export const useUser = () => useContext(UserContext);

const BLANK_IMAGE = '/blank.png';

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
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
        db,
        storage,
        signIn,
        signUp,
        signout,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};
```

**Step 2: Commit**

```bash
git add src/context/
git commit -m "feat: clean UserContext with singleton Firebase, fixed loggedIn bug"
```

---

## Task 7: Root layout and Header

**Files:**
- Modify: `src/app/layout.tsx`
- Create: `src/components/layout/Header.tsx`
- Create: `src/components/shared/Loading.tsx`

**Step 1: Rewrite `src/app/layout.tsx` as server component**

```typescript
import type { Metadata } from 'next';
import { Montserrat } from 'next/font/google';
import './globals.css';
import { UserProvider } from '@/context/UserContext';
import Header from '@/components/layout/Header';
import { Flip, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const montserrat = Montserrat({ weight: '400', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Cineboxd',
  description: 'Track movies and TV shows you\'ve watched',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={montserrat.className}>
        <UserProvider>
          <Header />
          <ToastContainer transition={Flip} />
          {children}
        </UserProvider>
      </body>
    </html>
  );
}
```

**Step 2: Create `src/components/shared/Loading.tsx`**

```typescript
export default function Loading() {
  return (
    <div className="flex items-center justify-center w-full h-32">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
    </div>
  );
}
```

**Step 3: Port Header to `src/components/layout/Header.tsx`** (TypeScript, fix bugs)

Key fixes vs original:
- `onLoad={imageLoad}` not `onLoad={() => imageLoad}`
- Sign-out: `await signout(); router.push('/')` — no `window.location.reload()`
- Use `useUser()` hook instead of `useContext(UserContext)`

Port the existing Header JSX, converting to TypeScript and applying those three fixes.

**Step 4: Run dev and verify header renders**

```bash
npm run dev
```

Manually check: header visible, logo links home, nav links present.

**Step 5: Commit**

```bash
git add src/app/layout.tsx src/components/
git commit -m "feat: server layout with metadata API, fixed Header bugs"
```

---

## Task 8: Home page (server components)

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/components/media/Trending.tsx`
- Create: `src/components/media/MediaGrid.tsx`
- Create: `src/components/media/MediaCard.tsx`
- Create: `src/components/media/ScrollButtons.tsx`

**Step 1: Create `src/components/media/MediaCard.tsx`**

A simple typed card showing poster image and title, links to `/movie/{id}` or `/tv/{id}`.

```typescript
import Image from 'next/image';
import Link from 'next/link';
import { IMG_SMALL } from '@/lib/tmdb/client';

interface Props {
  id: number;
  title: string;
  posterPath: string | null;
  mediaType: 'movie' | 'tv';
}

export default function MediaCard({ id, title, posterPath, mediaType }: Props) {
  return (
    <Link href={`/${mediaType}/${id}`}>
      <div className="relative w-28 flex-shrink-0 cursor-pointer hover:scale-105 transition-transform">
        <Image
          src={posterPath ? IMG_SMALL + posterPath : '/blank.png'}
          alt={title}
          width={185}
          height={278}
          className="rounded"
        />
      </div>
    </Link>
  );
}
```

**Step 2: Create `src/components/media/MediaGrid.tsx`**

A horizontally scrollable row of MediaCards with a section title.

**Step 3: Create `src/components/media/Trending.tsx`**

Port existing Trending slideshow to TypeScript. No logic changes — it's already client-side due to `useState`/`useEffect` for the slideshow interval. Keep `'use client'`.

Fix: pass `mediaType` prop correctly, ensure both mobile (poster) and desktop (backdrop) paths work.

**Step 4: Rewrite `src/app/page.tsx` as async server component**

```typescript
import Trending from '@/components/media/Trending';
import MediaGrid from '@/components/media/MediaGrid';
import {
  getUpcomingMovies, getPopularMovies, getTopRatedMovies,
  getTopRatedShows, getOnAirShows, getTrending, getTrendingShows
} from '@/lib/tmdb/client';

export default async function Home() {
  const [trending, upcoming, popular, topMovies, topShows, onAir, trendingTV] =
    await Promise.all([
      getTrending('all'),
      getUpcomingMovies(),
      getPopularMovies(),
      getTopRatedMovies(),
      getTopRatedShows(),
      getOnAirShows(),
      getTrendingShows(),
    ]);

  return (
    <main>
      <Trending items={trending.results} />
      <div className="main-div">
        <MediaGrid title="Upcoming Movies" items={upcoming.results} mediaType="movie" />
        <MediaGrid title="Popular Movies" items={popular.results} mediaType="movie" />
        <MediaGrid title="Trending TV" items={trendingTV.results} mediaType="tv" />
        <MediaGrid title="Top Rated Movies" items={topMovies.results} mediaType="movie" />
        <MediaGrid title="Top Rated TV" items={topShows.results} mediaType="tv" />
        <MediaGrid title="On Air TV" items={onAir.results} mediaType="tv" />
      </div>
    </main>
  );
}
```

**Step 5: Verify home page**

```bash
npm run dev
```

Navigate to localhost:3000. All sections should load (server-rendered).

**Step 6: Commit**

```bash
git add src/app/page.tsx src/components/media/
git commit -m "feat: home page as RSC, typed MediaCard/Grid components"
```

---

## Task 9: Movie and TV detail pages

**Files:**
- Create: `src/app/movie/[id]/page.tsx`
- Create: `src/app/movie/[id]/cast/page.tsx`
- Create: `src/app/movie/[id]/similar/page.tsx`
- Create: `src/app/tv/[id]/page.tsx`
- Create: `src/app/tv/[id]/similar/page.tsx`
- Create: `src/components/media/CastRow.tsx`

**Step 1: Create `src/app/movie/[id]/page.tsx`**

Async server component. Fetch movie details + cast in parallel. Show backdrop, title, runtime, rating, genres, overview, cast row, similar movies.

```typescript
import { getMovie, getMovieCast, IMG } from '@/lib/tmdb/client';
import AddToListButton from '@/components/features/AddToListButton';
import CastRow from '@/components/media/CastRow';
import SimilarMovies from './similar/page';

export default async function MovieDetail({ params }: { params: { id: string } }) {
  const [movie, credits] = await Promise.all([
    getMovie(params.id),
    getMovieCast(params.id),
  ]);

  return (
    <div className="details-container">
      <div className="details">
        <div className="backdrop-div">
          <div className="backdrop" />
          <AddToListButton mediaId={params.id} title={movie.title} mediaType="movie" />
          <img src={IMG + movie.backdrop_path} alt={movie.title} className="detailed-poster" />
        </div>
        <div className="details-info">
          <div className="info">
            <h2>{movie.title}</h2>
            <div>
              <p>{movie.runtime} min</p>
              <span>-</span>
              <p className="vote-average">{movie.vote_average.toFixed(1)}<span>/10</span></p>
              <span>-</span>
              <span>{movie.genres[0]?.name}</span>
              {movie.genres[1] && <><span>-</span><span>{movie.genres[1].name}</span></>}
            </div>
          </div>
          <p className="overview">{movie.overview}</p>
        </div>
      </div>
      <CastRow cast={credits.cast.slice(0, 20)} />
      <SimilarMovies params={params} />
    </div>
  );
}
```

**Step 2: Create similar/cast pages** following the same server component pattern.

**Step 3: Create `src/app/tv/[id]/page.tsx`** — same pattern as movie but with `getShow`, show name, seasons count.

**Step 4: Create `src/components/media/CastRow.tsx`** — horizontally scrollable row of cast member cards.

**Step 5: Verify detail pages**

Navigate to a movie URL e.g. `/movie/550`. Should show Fight Club details with cast.

**Step 6: Commit**

```bash
git add src/app/movie/ src/app/tv/ src/components/media/CastRow.tsx
git commit -m "feat: movie and TV detail pages as RSC with typed data"
```

---

## Task 10: Auth pages (signin / signup)

**Files:**
- Create: `src/app/(auth)/signin/page.tsx`
- Create: `src/app/(auth)/signup/page.tsx`

**Step 1: Create `src/app/(auth)/signin/page.tsx`**

Client component. Use `useUser()` for `signIn`. On success, `router.push('/')`. On error, show toast with human-readable message (map Firebase error codes).

```typescript
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/context/UserContext';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const ERROR_MESSAGES: Record<string, string> = {
  'auth/user-not-found': 'No account found with this email.',
  'auth/wrong-password': 'Incorrect password.',
  'auth/invalid-email': 'Invalid email address.',
  'auth/too-many-requests': 'Too many attempts. Try again later.',
};

export default function SignIn() {
  const { signIn } = useUser();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await signIn(email, password);
      router.push('/');
    } catch (err: any) {
      const msg = ERROR_MESSAGES[err.code] ?? 'Sign in failed. Please try again.';
      toast.error(msg);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="signin-form">
      <Label>Email</Label>
      <Input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
      <Label>Password</Label>
      <Input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
      <Button type="submit">Sign In</Button>
    </form>
  );
}
```

**Step 2: Create signup page** with same pattern, call `signUp`, also create Firestore user doc on registration (name, at, bio, follows, followers, watched, goingToWatch).

**Step 3: Verify auth flow**

Sign in with existing account → redirects home with user avatar in header.

**Step 4: Commit**

```bash
git add src/app/(auth)/
git commit -m "feat: auth pages with typed error messages"
```

---

## Task 11: Search page (debounced, fixed)

**Files:**
- Create: `src/app/search/page.tsx`

**Step 1: Create `src/app/search/page.tsx`**

Client component. Fix the stale closure bug: use `useEffect` watching `query`, call `searchMulti(query)` inside effect with debounce.

```typescript
'use client';
import { useState, useEffect } from 'react';
import { useDebounce } from '@/hooks/useDebounce'; // create this hook
import { searchMulti, getTrending, IMG_SMALL } from '@/lib/tmdb/client';
import { TMDBSearchResult } from '@/types/tmdb';
import MediaCard from '@/components/media/MediaCard';
import { Input } from '@/components/ui/input';

export default function Search() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TMDBSearchResult[]>([]);
  const [trending, setTrending] = useState<TMDBSearchResult[]>([]);
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    getTrending('all').then(data => setTrending(data.results as TMDBSearchResult[]));
  }, []);

  useEffect(() => {
    if (!debouncedQuery) { setResults([]); return; }
    searchMulti(debouncedQuery).then(setResults);
  }, [debouncedQuery]);

  // render input + results grid + trending grid
}
```

**Step 2: Create `src/hooks/useDebounce.ts`**

```typescript
import { useState, useEffect } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
```

**Step 3: Verify search**

Type in search box → results appear after 300ms debounce, no stale results.

**Step 4: Commit**

```bash
git add src/app/search/ src/hooks/
git commit -m "feat: search page with debounce, fixed stale closure bug"
```

---

## Task 12: AddToListButton and AddToWatchedForm (with notes)

**Files:**
- Create: `src/components/features/AddToListButton.tsx`
- Create: `src/components/features/AddToWatchedForm.tsx`
- Create: `src/lib/firebase/userActions.ts`

**Step 1: Create `src/lib/firebase/userActions.ts`**

All Firestore write operations in one place.

```typescript
import { doc, updateDoc, arrayUnion, arrayRemove, Timestamp } from 'firebase/firestore';
import { db } from './db';
import { WatchedItem, WatchlistItem } from '@/types/user';

export const addToWatched = async (uid: string, item: Omit<WatchedItem, 'watchedAt'> & { note?: string }) => {
  await updateDoc(doc(db, 'users', uid), {
    watched: arrayUnion({ ...item, watchedAt: Timestamp.now() }),
  });
};

export const addToWatchlist = async (uid: string, item: Omit<WatchlistItem, 'addedAt'>) => {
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
```

**Step 2: Create `src/components/features/AddToWatchedForm.tsx`**

Dialog (shadcn) with a `Textarea` for the optional note. On submit, call `addToWatched`.

**Step 3: Create `src/components/features/AddToListButton.tsx`**

Shows two buttons: "Add to Watchlist" and "Mark as Watched" (opens AddToWatchedForm dialog). If user not logged in, redirect to `/signin`.

**Step 4: Verify on movie detail page**

Sign in → navigate to a movie → click "Mark as Watched" → write a note → submit → toast success.

**Step 5: Commit**

```bash
git add src/components/features/ src/lib/firebase/userActions.ts
git commit -m "feat: add to watchlist/watched with optional review notes"
```

---

## Task 13: Profile page

**Files:**
- Create: `src/app/[username]/page.tsx`
- Create: `src/components/profile/ProfileHeader.tsx`
- Create: `src/components/profile/ProfileFeed.tsx`
- Create: `src/components/profile/WatchedContent.tsx`
- Create: `src/components/profile/WatchlistContent.tsx`
- Create: `src/components/profile/Editor.tsx`

**Step 1: Create `src/app/[username]/page.tsx`**

Server component that resolves username → uid via Firestore query, then passes `profileID` to client components.

```typescript
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/db';
import Profile from '@/components/profile/ProfileHeader';
import { notFound } from 'next/navigation';

export default async function ProfilePage({ params }: { params: { username: string } }) {
  const q = query(collection(db, 'users'), where('at', '==', params.username));
  const snap = await getDocs(q);
  if (snap.empty) notFound();
  const profileID = snap.docs[0].id;

  return <Profile profileID={profileID} />;
}
```

**Step 2: Port `ProfileHeader`, `ProfileFeed`, `WatchedContent`, `WatchlistContent`** to TypeScript. Use `useUser()` hook. Wire up follow/unfollow via `followUser`/`unfollowUser` from `userActions.ts`.

**Step 3: Port `Editor.tsx`** — profile bio/name edit form using shadcn Dialog + Input + Textarea.

**Step 4: Verify profile page**

Navigate to `/{your-username}`. Should show your watched list with notes, watchlist, and edit button.

**Step 5: Commit**

```bash
git add src/app/\[username\]/ src/components/profile/
git commit -m "feat: profile page with functional follow button and notes display"
```

---

## Task 14: Movies and TV listing pages

**Files:**
- Create: `src/app/movies/page.tsx`
- Create: `src/app/tv/page.tsx`

Both are simple server components fetching popular/top-rated lists and rendering MediaGrid sections with pagination.

Port existing `movies-page/page.jsx` and `alltv/page.jsx` to TypeScript server components using the TMDB helpers.

**Commit:**

```bash
git add src/app/movies/ src/app/tv/
git commit -m "feat: movies and TV listing pages as RSC"
```

---

## Task 15: Cast detail page

**Files:**
- Create: `src/app/cast/[id]/page.tsx`
- Create: `src/components/media/CastMovies.tsx`

Server component. Fetch cast person details + movie credits in parallel. Show bio, profile image, and filmography grid.

**Commit:**

```bash
git add src/app/cast/
git commit -m "feat: cast detail page as RSC"
```

---

## Task 16: Friends activity feed (NEW)

**Files:**
- Create: `src/app/feed/page.tsx`
- Create: `src/components/features/FriendActivity.tsx`

**Step 1: Create `src/app/feed/page.tsx`**

Client component (needs real-time user data).

```typescript
'use client';
import { useUser } from '@/context/UserContext';
import FriendActivity from '@/components/features/FriendActivity';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function FeedPage() {
  const { userID, userFollows, pending } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!pending && !userID) router.push('/signin');
  }, [pending, userID, router]);

  if (pending || !userID) return null;

  return (
    <div className="feed-container">
      <h1>Friends Activity</h1>
      <FriendActivity follows={userFollows} />
    </div>
  );
}
```

**Step 2: Create `src/components/features/FriendActivity.tsx`**

Fetches Firestore docs for all followed users, merges and sorts their `watched[]` arrays by `watchedAt` descending, renders a timeline.

```typescript
'use client';
import { useEffect, useState } from 'react';
import { collection, query, where, documentId, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/db';
import { WatchedItem } from '@/types/user';
import { IMG_SMALL } from '@/lib/tmdb/client';
import Image from 'next/image';

interface FeedItem extends WatchedItem {
  userName: string;
  userImage: string;
  userAt: string;
}

// Firestore 'in' queries are limited to 30 items — chunk if needed
function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) chunks.push(arr.slice(i, i + size));
  return chunks;
}

export default function FriendActivity({ follows }: { follows: string[] }) {
  const [feed, setFeed] = useState<FeedItem[]>([]);

  useEffect(() => {
    if (!follows.length) return;

    const chunks = chunkArray(follows, 30);
    Promise.all(
      chunks.map(chunk =>
        getDocs(query(collection(db, 'users'), where(documentId(), 'in', chunk)))
      )
    ).then(snapshots => {
      const items: FeedItem[] = [];
      snapshots.forEach(snap => {
        snap.docs.forEach(doc => {
          const data = doc.data();
          (data.watched ?? []).forEach((w: WatchedItem) => {
            items.push({ ...w, userName: data.name, userAt: data.at, userImage: data.image ?? '/blank.png' });
          });
        });
      });
      items.sort((a, b) => b.watchedAt.seconds - a.watchedAt.seconds);
      setFeed(items.slice(0, 100));
    });
  }, [follows]);

  if (!feed.length) return <p>No activity yet. Follow some users!</p>;

  return (
    <div className="feed-list">
      {feed.map((item, i) => (
        <div key={i} className="feed-item">
          <Image src={item.userImage} alt={item.userName} width={40} height={40} className="rounded-full" />
          <div>
            <p><strong>{item.userName}</strong> watched <strong>{item.title}</strong></p>
            {item.note && <p className="feed-note">{item.note}</p>}
            <p className="feed-time">{new Date(item.watchedAt.seconds * 1000).toLocaleDateString()}</p>
          </div>
          <Image src={item.poster ? IMG_SMALL + item.poster : '/blank.png'} alt={item.title} width={40} height={60} className="rounded" />
        </div>
      ))}
    </div>
  );
}
```

**Step 3: Add "Feed" link to Header nav**

**Step 4: Verify feed page**

Follow a test user who has watched items. Visit `/feed` — should show their activity.

**Step 5: Commit**

```bash
git add src/app/feed/ src/components/features/FriendActivity.tsx
git commit -m "feat: friends activity feed with notes and poster"
```

---

## Task 17: Stats page (NEW)

**Files:**
- Create: `src/app/[username]/stats/page.tsx`
- Create: `src/components/features/StatsChart.tsx`

**Step 1: Install recharts**

```bash
npm install recharts
```

**Step 2: Create `src/app/[username]/stats/page.tsx`**

Client component. Reads `userWatched` from context (if own profile) or fetches from Firestore (other profiles). Computes stats client-side.

```typescript
'use client';
import { useUser } from '@/context/UserContext';
import { WatchedItem } from '@/types/user';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

function computeStats(watched: WatchedItem[]) {
  const genreCounts: Record<string, number> = {};
  const monthCounts: Record<string, number> = {};

  watched.forEach(item => {
    const month = new Date(item.watchedAt.seconds * 1000).toLocaleString('default', { month: 'short', year: '2-digit' });
    monthCounts[month] = (monthCounts[month] ?? 0) + 1;
  });

  return {
    total: watched.length,
    byMonth: Object.entries(monthCounts).map(([month, count]) => ({ month, count })).slice(-12),
  };
}

export default function StatsPage() {
  const { userWatched } = useUser();
  const stats = computeStats(userWatched);

  return (
    <div className="stats-container">
      <h1>Your Stats</h1>
      <p>Total watched: <strong>{stats.total}</strong></p>
      <h2>Films per Month</h2>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={stats.byMonth}>
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="count" fill="#4f46e5" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
```

**Step 3: Add "Stats" link on profile page** — links to `/{username}/stats`.

**Step 4: Verify stats page**

Sign in, navigate to your profile, click Stats. Should see total count and monthly bar chart.

**Step 5: Commit**

```bash
git add src/app/\[username\]/stats/ src/components/features/StatsChart.tsx
git commit -m "feat: stats page with monthly watch chart"
```

---

## Task 18: Final cleanup and build verification

**Step 1: Run lint**

```bash
npm run lint
```

Fix any TypeScript errors or ESLint warnings.

**Step 2: Run build**

```bash
npm run build
```

Expected: Build succeeds with no errors. Address any type errors.

**Step 3: Smoke test all routes manually**

- `/` — home page loads, all sections visible
- `/movies`, `/tv` — listing pages
- `/movie/{id}`, `/tv/{id}` — detail pages with cast
- `/search` — debounced search works
- `/signin`, `/signup` — auth works
- `/{username}` — profile with watched/watchlist tabs, follow button works
- `/{username}/stats` — stats chart renders
- `/feed` — friends activity visible

**Step 4: Final commit**

```bash
git add -A
git commit -m "feat: Cineboxd V2 complete — Next.js 15 TypeScript Tailwind Firebase 11"
```

---

## Future Roadmap (not in this plan)

- Star ratings per watched item
- Custom curated lists
- Advanced search filters (genre, year, rating)
- Dark cinematic theme toggle (Letterboxd-style)
- Supabase migration for relational queries
- Friend suggestion algorithm
