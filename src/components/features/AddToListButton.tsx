'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { useUser } from '@/context/UserContext';
import { addToWatchlist } from '@/lib/firebase/userActions';
import { Button } from '@/components/ui/button';
import AddToWatchedForm from './AddToWatchedForm';
import { IMG_SMALL } from '@/lib/tmdb/client';

interface Props {
  mediaId: string;
  title: string;
  mediaType: 'movie' | 'tv';
  posterPath?: string | null;
}

export default function AddToListButton({ mediaId, title, mediaType, posterPath }: Props) {
  const { userID } = useUser();
  const router = useRouter();
  const poster = posterPath ? IMG_SMALL + posterPath : '/blank.png';

  const handleWatchlist = async () => {
    if (!userID) {
      router.push('/signin');
      return;
    }
    try {
      await addToWatchlist(userID, {
        id: parseInt(mediaId),
        title,
        poster,
        mediaType,
      });
      toast.success(`Added "${title}" to watchlist`);
    } catch (err) {
      toast.error('Failed to add to watchlist.');
      console.error(err);
    }
  };

  if (!userID) {
    return (
      <div className="add-to-list">
        <Button variant="outline" onClick={() => router.push('/signin')}>
          Sign in to add
        </Button>
      </div>
    );
  }

  return (
    <div className="add-to-list">
      <Button variant="outline" onClick={handleWatchlist}>
        + Watchlist
      </Button>
      <AddToWatchedForm
        mediaId={mediaId}
        title={title}
        poster={poster}
        mediaType={mediaType}
      />
    </div>
  );
}
