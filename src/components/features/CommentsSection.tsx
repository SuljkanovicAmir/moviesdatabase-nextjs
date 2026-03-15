'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase/db';

interface Review {
  id: string;
  name: string;
  rating: number;
  review: string;
  timeStamp: Date | null;
}

function timeAgo(date: Date | null): string {
  if (!date) return '';
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(1, mins)} minute${mins !== 1 ? 's' : ''} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days !== 1 ? 's' : ''} ago`;
  return `${Math.floor(days / 30)} month${Math.floor(days / 30) !== 1 ? 's' : ''} ago`;
}

function Stars({ n }: { n: number }) {
  return (
    <div className="comment-stars">
      {'★'.repeat(Math.min(5, n))}{'☆'.repeat(Math.max(0, 5 - n))}
    </div>
  );
}

export default function CommentsSection({ mediaId }: { mediaId: string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const q = query(
          collection(db, 'watched'),
          where('movieID', '==', mediaId),
          orderBy('timeStamp', 'desc'),
          limit(20),
        );
        const snap = await getDocs(q);
        const docs: Review[] = snap.docs
          .map((d) => {
            const data = d.data();
            let ts: Date | null = null;
            if (data.timeStamp?.toDate) ts = data.timeStamp.toDate();
            else if (typeof data.timeStamp === 'string') ts = new Date(data.timeStamp);
            return {
              id: d.id,
              name: data.name || 'Anonymous',
              rating: data.rating ?? 0,
              review: data.review ?? '',
              timeStamp: ts,
            };
          })
          .filter((r) => r.review.trim());
        setReviews(docs);
      } catch (err) {
        console.error('Failed to load reviews', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, [mediaId]);

  const visible = showAll ? reviews : reviews.slice(0, 5);

  return (
    <div className="comments-list">
      {loading && <div className="comments-empty">Loading reviews…</div>}
      {!loading && reviews.length === 0 && (
        <div className="comments-empty">No reviews yet — log this title to leave one.</div>
      )}
      {!loading &&
        visible.map((r) => (
          <div key={r.id} className="comment-item">
            <div className="comment-avatar">{r.name.charAt(0)}</div>
            <div className="comment-body">
              <div className="comment-header">
                <span className="comment-name">{r.name}</span>
                <span className="comment-time">{timeAgo(r.timeStamp)}</span>
              </div>
              {r.rating > 0 && <Stars n={r.rating} />}
              <p className="comment-text">{r.review}</p>
            </div>
          </div>
        ))}
      {!loading && reviews.length > 5 && !showAll && (
        <button className="comments-show-all" onClick={() => setShowAll(true)}>
          Show all {reviews.length} reviews
        </button>
      )}
    </div>
  );
}
