'use client';

import Image from 'next/image';
import { useEffect, useCallback } from 'react';

import { IMG } from '@/lib/tmdb/client';

interface Props {
  images: { file_path: string }[];
  index: number;
  onClose: () => void;
  onNav: (index: number) => void;
}

export default function GalleryLightbox({ images, index, onClose, onNav }: Props) {
  const prev = useCallback(() => onNav((index - 1 + images.length) % images.length), [index, images.length, onNav]);
  const next = useCallback(() => onNav((index + 1) % images.length), [index, images.length, onNav]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose, prev, next]);

  return (
    <div className="lightbox-backdrop" onClick={onClose}>
      <div className="lightbox-box" onClick={(e) => e.stopPropagation()}>
        <button className="lightbox-close" onClick={onClose} aria-label="Close">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </button>

        <button className="lightbox-arrow lightbox-prev" onClick={prev} aria-label="Previous">
          <svg width="12" height="22" viewBox="0 0 12 22" fill="none"><path d="M10 2L2 11l8 9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>

        <div className="lightbox-img-wrap">
          <Image
            src={IMG + images[index].file_path}
            alt={`Gallery image ${index + 1}`}
            width={1280}
            height={720}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            priority
          />
        </div>

        <button className="lightbox-arrow lightbox-next" onClick={next} aria-label="Next">
          <svg width="12" height="22" viewBox="0 0 12 22" fill="none"><path d="M2 2l8 9-8 9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>

        <div className="lightbox-counter">{index + 1} / {images.length}</div>
      </div>
    </div>
  );
}
