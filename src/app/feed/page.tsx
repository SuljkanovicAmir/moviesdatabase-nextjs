'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import FriendActivity from '@/components/features/FriendActivity';
import Loading from '@/components/shared/Loading';
import { useUser } from '@/context/UserContext';

export default function FeedPage() {
  const { userID, userFollows, pending } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!pending && !userID) router.push('/signin');
  }, [pending, userID, router]);

  if (pending) return <Loading />;
  if (!userID) return null;

  return (
    <div className="feed-page">
      <h1>Friends Activity</h1>
      <FriendActivity follows={userFollows} />
    </div>
  );
}
