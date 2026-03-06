'use client';

interface Props {
  mediaId: string;
  title: string;
  mediaType: 'movie' | 'tv';
}

export default function AddToListButton({ mediaId, title, mediaType }: Props) {
  // TODO: Implement in Task 12 — add to watchlist / mark as watched with notes
  return (
    <div className="add-to-list">
      <button className="add-btn" disabled>
        + Add to List
      </button>
    </div>
  );
}
