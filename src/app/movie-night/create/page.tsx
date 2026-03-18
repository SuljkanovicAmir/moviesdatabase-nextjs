'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

import { db } from '@/lib/firebase/db';
import { useUserStore } from '@/store/userStore';

function generateMemberId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for insecure contexts (HTTP on non-localhost)
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function CreateMovieNight() {
  const router = useRouter();
  const userName = useUserStore((s) => s.userName);
  const [hostName, setHostName] = useState(userName || '');
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!hostName.trim()) return;
    setCreating(true);
    try {
      const memberId = generateMemberId();
      sessionStorage.setItem('movieNightMemberId', memberId);
      sessionStorage.setItem('movieNightMemberName', hostName.trim());

      const roomRef = await addDoc(collection(db, 'movie_nights'), {
        hostId: memberId,
        hostName: hostName.trim(),
        status: 'lobby',
        createdAt: serverTimestamp(),
        winner: null,
      });

      // Add host as first member
      const { doc: docRef, setDoc } = await import('firebase/firestore');
      await setDoc(docRef(db, 'movie_nights', roomRef.id, 'members', memberId), {
        name: hostName.trim(),
        joinedAt: serverTimestamp(),
      });

      router.push(`/movie-night/${roomRef.id}`);
    } catch (err) {
      console.error('Failed to create room:', err);
      setCreating(false);
    }
  };

  return (
    <div className="mn-create-page">
      <h1 className="mn-create-title">Movie Night</h1>
      <p className="mn-create-subtitle">Create a room and invite friends to pick what to watch</p>

      <div className="mn-create-form">
        <label className="mn-label" htmlFor="hostName">Your Name</label>
        <input
          id="hostName"
          className="mn-input"
          type="text"
          placeholder="Enter your name"
          value={hostName}
          onChange={(e) => setHostName(e.target.value)}
          maxLength={20}
        />
        <button
          className="btn-primary mn-create-btn"
          onClick={handleCreate}
          disabled={creating || !hostName.trim()}
        >
          {creating ? 'Creating...' : 'Create Room'}
        </button>
      </div>
    </div>
  );
}
