'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';

import { useUser } from '@/context/UserContext';
import { addToWatched, removeFromWatched } from '@/lib/firebase/userActions';

interface Props {
  mediaId: string;
  title: string;
  poster: string;
  mediaType: 'movie' | 'tv';
  alreadyWatched?: boolean;
  currentRating?: number;
}

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="star-picker">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`star-btn${star <= (hover || value) ? ' filled' : ''}`}
          onClick={() => onChange(star === value ? 0 : star)}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function AddToWatchedForm({ mediaId, title, poster, mediaType, alreadyWatched, currentRating }: Props) {
  const { userID } = useUser();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(0);
  const [loading, setLoading] = useState(false);
  const numericId = parseInt(mediaId);

  const handleRemove = async () => {
    if (!userID) return;
    setLoading(true);
    try {
      await removeFromWatched(userID, numericId);
      toast.info(`Removed "${title}" from watched`);
    } catch (err) {
      toast.error('Failed to remove.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!userID) return;
    setLoading(true);
    try {
      await addToWatched(userID, {
        id: numericId,
        title,
        poster,
        mediaType,
        note: note.trim() || undefined,
        rating: rating || undefined,
      });
      toast.success(`Added "${title}" to watched`);
      setNote('');
      setRating(0);
      setOpen(false);
    } catch (err) {
      toast.error('Failed to add to watched.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (alreadyWatched) {
    const stars = currentRating ? '★'.repeat(currentRating) : '';
    return (
      <button className="action-icon-btn is-watched" onClick={handleRemove} disabled={loading}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
        <span>Watched{stars ? ` ${stars}` : ''}</span>
      </button>
    );
  }

  return (
    <>
      <button className="action-icon-btn watch-action" onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
        <span>Watched</span>
      </button>

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Mark as Watched</h2>
            <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '20px', fontSize: '0.9em' }}>{title}</p>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Rating (optional)</label>
                <StarPicker value={rating} onChange={setRating} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="note">Review / Notes (optional)</label>
                <textarea
                  id="note"
                  className="form-input"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What did you think?"
                  rows={4}
                  maxLength={500}
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div className="modal-actions">
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save'}
                </button>
                <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
