import { collection, query, where, getDocs } from 'firebase/firestore';
import { notFound } from 'next/navigation';

import ProfilePage from '@/components/profile/ProfilePage';
import { db } from '@/lib/firebase/db';

export default async function UserProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;

  const q = query(collection(db, 'users'), where('at', '==', username));
  const snap = await getDocs(q);

  if (snap.empty) notFound();

  const profileID = snap.docs[0].id;

  return <ProfilePage profileID={profileID} username={username} />;
}
