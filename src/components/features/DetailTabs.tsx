'use client';

import Image from 'next/image';
import { useState, useCallback } from 'react';

import CastRow from '@/components/media/CastRow';
import MediaGrid from '@/components/media/MediaGrid';
import { IMG_MEDIUM } from '@/lib/tmdb/client';
import type { TMDBCastMember, TMDBMovie, TMDBShow, TMDBLanguage } from '@/types/tmdb';

import CommentsSection from './CommentsSection';
import GalleryLightbox from './GalleryLightbox';

type Tab = 'more' | 'about' | 'reviews';

interface Props {
  cast: TMDBCastMember[];
  similar: (TMDBMovie | TMDBShow)[];
  backdrops: { file_path: string }[];
  languages: TMDBLanguage[];
  mediaId: string;
  mediaType: 'movie' | 'tv';
  title: string;
}

export default function DetailTabs({
  cast,
  similar,
  backdrops,
  languages,
  mediaId,
  mediaType,
}: Props) {
  const [tab, setTab] = useState<Tab>('more');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const langNames = languages.map((l) => l.english_name).filter(Boolean);
  const audioLangs = langNames.slice(0, 3).join(', ') || 'N/A';
  const subtitleLangs = langNames.join(', ') || 'N/A';

  const openLightbox = useCallback((i: number) => setLightboxIndex(i), []);
  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const previewItems = backdrops.slice(0, 9);

  return (
    <div className="detail-tabs">
      <div className="detail-tabs-bar">
        <button
          className={`detail-tab-btn${tab === 'more' ? ' active' : ''}`}
          onClick={() => setTab('more')}
        >
          More Like This
        </button>
        <button
          className={`detail-tab-btn${tab === 'about' ? ' active' : ''}`}
          onClick={() => setTab('about')}
        >
          About
        </button>
        <button
          className={`detail-tab-btn${tab === 'reviews' ? ' active' : ''}`}
          onClick={() => setTab('reviews')}
        >
          Reviews
        </button>
      </div>

      {tab === 'more' && (
        <div className="detail-tab-content">
          {similar.length > 0 ? (
            <MediaGrid title="" items={similar} mediaType={mediaType} />
          ) : (
            <p className="tab-empty">No similar titles found.</p>
          )}
        </div>
      )}

      {tab === 'about' && (
        <div className="detail-tab-content">
          {langNames.length > 0 && (
            <div className="about-meta">
              <div className="about-meta-row">
                <span className="about-meta-label">Subtitles</span>
                <span className="about-meta-value">{subtitleLangs}</span>
              </div>
              <div className="about-meta-row">
                <span className="about-meta-label">Audio Track</span>
                <span className="about-meta-value">{audioLangs}</span>
              </div>
            </div>
          )}

          <p className="tab-section-title">Cast and Crew</p>
          <CastRow cast={cast} variant="round" />

          {previewItems.length > 0 && (
            <div className="gallery-section">
              <div className="gallery-header">
                <span className="gallery-title">Gallery</span>
                {backdrops.length > 0 && (
                  <button className="gallery-see-all" onClick={() => openLightbox(0)}>
                    See all {backdrops.length}
                  </button>
                )}
              </div>
              <div className="gallery-grid">
                {previewItems.map((b, i) => (
                  <button
                    key={b.file_path}
                    className="gallery-thumb-btn"
                    onClick={() => openLightbox(i)}
                    aria-label={`Open image ${i + 1}`}
                  >
                    <Image
                      src={IMG_MEDIUM + b.file_path}
                      alt={`Gallery image ${i + 1}`}
                      width={500}
                      height={281}
                      className="gallery-img"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="detail-tab-content">
          <CommentsSection mediaId={mediaId} />
        </div>
      )}

      {lightboxIndex !== null && backdrops.length > 0 && (
        <GalleryLightbox
          images={backdrops}
          index={lightboxIndex}
          onClose={closeLightbox}
          onNav={setLightboxIndex}
        />
      )}
    </div>
  );
}
