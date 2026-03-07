'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { collection, query, where, documentId, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/db';
import { IMG_SMALL } from '@/lib/tmdb/client';
import type { WatchedItem } from '@/types/user';
import Loading from '@/components/shared/Loading';

interface FeedItem extends WatchedItem {
  userName: string;
  userAt: string;
  userImage: string;
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

interface Props {
  follows: string[];
}

export default function FriendActivity({ follows }: Props) {
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!follows.length) {
      void Promise.resolve().then(() => setLoading(false));
      return;
    }

    const chunks = chunkArray(follows, 30);

    Promise.all(
      chunks.map((chunk) =>
        getDocs(query(collection(db, 'users'), where(documentId(), 'in', chunk)))
      )
    )
      .then((snapshots) => {
        const items: FeedItem[] = [];
        snapshots.forEach((snap) => {
          snap.docs.forEach((doc) => {
            const data = doc.data();
            const watched: WatchedItem[] = data.watched ?? [];
            watched.forEach((w) => {
              items.push({
                ...w,
                userName: data.name ?? 'Unknown',
                userAt: data.at ?? '',
                userImage: '/blank.png',
              });
            });
          });
        });
        // Sort by watchedAt descending, take latest 100
        items.sort((a, b) => (b.watchedAt?.seconds ?? 0) - (a.watchedAt?.seconds ?? 0));
        setFeed(items.slice(0, 100));
      })
      .catch((err) => console.error('Feed error:', err))
      .finally(() => setLoading(false));
  }, [follows]);

  if (loading) return <Loading />;

  if (!follows.length) {
    return (
      <div className="feed-empty">
        <p>You&apos;re not following anyone yet.</p>
        <p>Find users and follow them to see their activity here.</p>
      </div>
    );
  }

  if (!feed.length) {
    return <p className="feed-empty">No activity from people you follow yet.</p>;
  }

  return (
    <div className="feed-list">
      {feed.map((item, i) => (
        <div key={`${item.userAt}-${item.id}-${i}`} className="feed-item">
          <div className="feed-avatar">
            <Image src={item.userImage} alt={item.userName} width={40} height={40} className="rounded-full" />
          </div>
          <div className="feed-content">
            <p className="feed-text">
              <Link href={`/${item.userAt}`} className="feed-username">
                {item.userName}
              </Link>
              {' '}watched{' '}
              <Link href={`/${item.mediaType}/${item.id}`} className="feed-movie-title">
                {item.title}
              </Link>
            </p>
            {item.note && (
              <p className="feed-note">&ldquo;{item.note}&rdquo;</p>
            )}
            <p className="feed-time">
              {item.watchedAt
                ? new Date(item.watchedAt.seconds * 1000).toLocaleDateString()
                : ''}
            </p>
          </div>
          <Link href={`/${item.mediaType}/${item.id}`}>
            <Image
              src={item.poster ? IMG_SMALL + item.poster : '/blank.png'}
              alt={item.title}
              width={50}
              height={75}
              className="feed-poster rounded"
            />
          </Link>
        </div>
      ))}
    </div>
  );
}
