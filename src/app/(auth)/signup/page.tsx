'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { db } from '@/lib/firebase/db';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth } from '@/lib/firebase/auth';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const FIREBASE_ERRORS: Record<string, string> = {
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/invalid-email': 'Invalid email address.',
  'auth/weak-password': 'Password must be at least 6 characters.',
};

export default function SignUp() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim()) {
      toast.error('Name and username are required.');
      return;
    }
    // Basic username validation: lowercase letters, numbers, underscores only
    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      toast.error('Username must be 3-20 chars: lowercase letters, numbers, underscores only.');
      return;
    }
    setLoading(true);
    try {
      const userCred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCred.user, { displayName: name.trim() });
      await setDoc(doc(db, 'users', userCred.user.uid), {
        name: name.trim(),
        at: username.toLowerCase().trim(),
        bio: '',
        follows: [],
        followers: [],
        watched: [],
        goingToWatch: [],
        createdAt: serverTimestamp(),
      });
      router.push('/');
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? '';
      toast.error(FIREBASE_ERRORS[code] ?? 'Sign up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <h1>Create Account</h1>
      <form onSubmit={handleSubmit} className="auth-form">
        <div>
          <Label htmlFor="name">Display Name</Label>
          <Input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Your name"
          />
        </div>
        <div>
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            required
            placeholder="yourhandle"
          />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            minLength={6}
          />
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? 'Creating account...' : 'Create Account'}
        </Button>
        <p>
          Already have an account?{' '}
          <Link href="/signin">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
