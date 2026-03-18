'use client';

import { collection, query, where, getDocs } from 'firebase/firestore';
import type { Timestamp } from 'firebase/firestore';
import { useState, useEffect } from 'react';

import { db } from '@/lib/firebase/db';
import { enrichPosters } from '@/lib/tmdb/poster-utils';
import { chunkArray } from '@/lib/utils';
import type { FeedItem } from '@/types/feed';

export type { FeedItem };

export const useFriendFeed = (follows: string[]) => {
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!follows.length) {
      setLoading(false);
      return;
    }

    const fetchFeed = async () => {
      try {
        const chunks = chunkArray(follows, 30);
        const snapshots = await Promise.all(
          chunks.map((chunk) =>
            getDocs(query(collection(db, 'watched'), where('userID', 'in', chunk)))
          )
        );

        const items: FeedItem[] = snapshots.flatMap((snap) =>
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id:        Number(data.movieID ?? data.id ?? 0),
              title:     data.title ?? '',
              poster:    data.poster ?? '',
              mediaType: (data.mediaType as 'movie' | 'tv') ?? 'movie',
              watchedAt: (data.timeStamp ?? data.watchedAt) as Timestamp,
              note:      data.review || data.note || undefined,
              userName:  data.name ?? 'Unknown',
              userAt:    data.at ?? '',
            };
          })
        );

        items.sort((a, b) => (b.watchedAt?.seconds ?? 0) - (a.watchedAt?.seconds ?? 0));
        const top = items.slice(0, 100);
        const enriched = await enrichPosters(top).catch(() => top);
        setFeed(enriched);
      } catch (err) {
        console.error('Feed error:', err);
      } finally {
        setLoading(false);
      }
    };

    void fetchFeed();
  }, [follows]);

  return { feed, loading };
};
