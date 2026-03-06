'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';
import { useUser } from '@/context/UserContext';
import { addToWatched } from '@/lib/firebase/userActions';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface Props {
  mediaId: string;
  title: string;
  poster: string;
  mediaType: 'movie' | 'tv';
}

export default function AddToWatchedForm({ mediaId, title, poster, mediaType }: Props) {
  const { userID } = useUser();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userID) return;
    setLoading(true);
    try {
      await addToWatched(userID, {
        id: parseInt(mediaId),
        title,
        poster,
        mediaType,
        note: note.trim() || undefined,
      });
      toast.success(`Added "${title}" to watched`);
      setNote('');
      setOpen(false);
    } catch (err) {
      toast.error('Failed to add to watched. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="default" className="watched-btn" />}>
        Mark as Watched
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mark as Watched: {title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="watched-form">
          <div>
            <Label htmlFor="note">Review / Notes (optional)</Label>
            <Textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What did you think? (optional)"
              rows={4}
              maxLength={500}
            />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Save'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
