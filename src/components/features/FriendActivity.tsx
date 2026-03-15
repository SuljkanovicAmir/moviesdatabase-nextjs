'use client';

import Image from 'next/image';
import Link from 'next/link';

import Loading from '@/components/shared/Loading';
import { useFriendFeed } from '@/hooks/useFriendFeed';
import { IMG_SMALL } from '@/lib/tmdb/client';
import { formatTimestamp } from '@/lib/utils';

interface Props {
  follows: string[];
}

export default function FriendActivity({ follows }: Props) {
  const { feed, loading } = useFriendFeed(follows);

  if (loading) return <Loading />;

  if (!follows.length) {
    return (
      <div className="feed-item">
        <div className="feed-item-content">
          <p>You&apos;re not following anyone yet.</p>
          <p>Find users and follow them to see their activity here.</p>
        </div>
      </div>
    );
  }

  if (!feed.length) {
    return (
      <div className="feed-item">
        <div className="feed-item-content">
          <p>No activity from people you follow yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {feed.map((item, i) => (
        <div key={`${item.userAt}-${item.id}-${i}`} className="feed-item">
          <Link href={`/${item.mediaType}/${item.id}`}>
            <Image
              src={item.poster ? IMG_SMALL + item.poster : '/blank.png'}
              alt={item.title}
              width={50}
              height={75}
              className="feed-poster"
            />
          </Link>
          <div className="feed-item-content">
            <p className="feed-username">
              <Link href={`/${item.userAt}`}>{item.userName}</Link>
              {' '}watched{' '}
              <Link href={`/${item.mediaType}/${item.id}`}>{item.title}</Link>
            </p>
            {item.note && <p className="feed-note">&ldquo;{item.note}&rdquo;</p>}
            <p className="feed-date">{formatTimestamp(item.watchedAt)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
