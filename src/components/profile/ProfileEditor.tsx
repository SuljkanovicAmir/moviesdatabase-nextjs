'use client';

import { doc, updateDoc } from 'firebase/firestore';
import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';

import { useUser } from '@/context/UserContext';
import { db } from '@/lib/firebase/db';


interface Props {
  open: boolean;
  onClose: () => void;
}

export default function ProfileEditor({ open, onClose }: Props) {
  const { userID, userName, userBio } = useUser();
  const [name, setName] = useState(userName);
  const [bio, setBio] = useState(userBio);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setName(userName);
      setBio(userBio);
    }
  }, [open, userName, userBio]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userID) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', userID), {
        name: name.trim(),
        bio: bio.trim(),
      });
      toast.success('Profile updated');
      onClose();
    } catch {
      toast.error('Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">Edit Profile</h2>
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label" htmlFor="edit-name">Display Name</label>
            <input
              id="edit-name"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="edit-bio">Bio</label>
            <textarea
              id="edit-bio"
              className="form-input"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={200}
              rows={3}
            />
          </div>
          <div className="modal-actions">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
