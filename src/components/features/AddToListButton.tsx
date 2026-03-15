'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

import { useUser } from '@/context/UserContext';
import { addToWatchlist, removeFromWatchlist } from '@/lib/firebase/userActions';
import { IMG_SMALL } from '@/lib/tmdb/client';

import AddToWatchedForm from './AddToWatchedForm';

interface Props {
  mediaId: string;
  title: string;
  mediaType: 'movie' | 'tv';
  posterPath?: string | null;
}

export default function AddToListButton({ mediaId, title, mediaType, posterPath }: Props) {
  const { userID, userWatched, userToWatch } = useUser();
  const router = useRouter();
  const numericId = parseInt(mediaId);
  const poster = posterPath ? IMG_SMALL + posterPath : '';

  const inWatchlist = userToWatch.some((i) => i.id === numericId);
  const currentWatched = userWatched.find((i) => i.id === numericId);
  const inWatched = !!currentWatched;
  const currentRating = currentWatched?.rating;

  const handleWatchlist = async () => {
    if (!userID) { router.push('/signin'); return; }
    try {
      if (inWatchlist) {
        await removeFromWatchlist(userID, numericId);
        toast.info(`Removed "${title}" from watchlist`);
      } else {
        await addToWatchlist(userID, { id: numericId, title, poster, mediaType });
        toast.success(`Added "${title}" to watchlist`);
      }
    } catch (err) {
      toast.error('Something went wrong.');
      console.error(err);
    }
  };

  if (!userID) {
    return (
      <button className="action-icon-btn" onClick={() => router.push('/signin')}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
        <span>Sign In</span>
      </button>
    );
  }

  return (
    <>
      <AddToWatchedForm
        mediaId={mediaId}
        title={title}
        poster={poster}
        mediaType={mediaType}
        alreadyWatched={inWatched}
        currentRating={currentRating}
      />
      <button
        className={inWatchlist ? 'action-icon-btn in-list' : 'action-icon-btn'}
        onClick={handleWatchlist}
      >
        {inWatchlist ? (
          <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
          </svg>
        )}
        <span>{inWatchlist ? 'In List' : 'Watchlist'}</span>
      </button>
    </>
  );
}
