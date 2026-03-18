'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import FriendActivity from '@/components/features/FriendActivity';
import { FeedSkeleton } from '@/components/shared/Skeletons';
import { useUser } from '@/store/userStore';

export default function FeedPage() {
  const { userID, userFollows, pending } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!pending && !userID) router.push('/signin');
  }, [pending, userID, router]);

  if (pending) return <FeedSkeleton />;
  if (!userID) return null;

  return (
    <div className="feed-page">
      <h1>Friends Activity</h1>
      <FriendActivity follows={userFollows} />
    </div>
  );
}
