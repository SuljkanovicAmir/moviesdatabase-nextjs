'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/context/UserContext';
import FriendActivity from '@/components/features/FriendActivity';
import Loading from '@/components/shared/Loading';

export default function FeedPage() {
  const { userID, userFollows, pending } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!pending && !userID) router.push('/signin');
  }, [pending, userID, router]);

  if (pending) return <Loading />;
  if (!userID) return null;

  return (
    <div className="feed-container">
      <h1 className="feed-title">Friends Activity</h1>
      <FriendActivity follows={userFollows} />
    </div>
  );
}
