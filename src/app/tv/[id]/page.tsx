import Image from 'next/image';
import Link from 'next/link';
import { getShow, getShowCast, getSimilarShows, getWatchProviders, IMG, IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBWatchProviders } from '@/types/tmdb';
import AddToListButton from '@/components/features/AddToListButton';
import WatchProviders from '@/components/features/WatchProviders';
import EpisodeTracker from '@/components/features/EpisodeTracker';
import CastRow from '@/components/media/CastRow';
import MediaGrid from '@/components/media/MediaGrid';

export default async function TVDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [show, credits, similar, providersData] = await Promise.all([
    getShow(id),
    getShowCast(id),
    getSimilarShows(id).catch(() => ({ results: [] })),
    getWatchProviders('tv', id).catch(() => ({ results: {} })),
  ]);
  const providers = ((providersData.results as Record<string, TMDBWatchProviders>)?.US) ?? null;

  return (
    <div className="detail-page">
      <div className="detail-hero">
        <Image
          priority
          src={show.backdrop_path ? IMG + show.backdrop_path : '/blank.png'}
          alt={show.name}
          width={1280}
          height={720}
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center center' }}
        />
        <div className="detail-hero-gradient" />
        <Link href="/tv" className="back-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
          TV Shows
        </Link>
      </div>

      <div className="detail-body">
        <div className="detail-poster">
          <Image
            src={show.poster_path ? IMG_SMALL + show.poster_path : '/blank.png'}
            alt={show.name}
            width={185}
            height={278}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
        </div>

        <div className="detail-info">
          <h2>{show.name}</h2>
          <div className="detail-meta-row">
            <span>{show.number_of_seasons} season{show.number_of_seasons !== 1 ? 's' : ''}</span>
            {show.first_air_date && (
              <>
                <span className="dot">·</span>
                <span>{show.first_air_date.slice(0, 4)}</span>
              </>
            )}
            <span className="dot">·</span>
            <span className="vote-badge">{show.vote_average.toFixed(1)}</span>
            {show.genres[0] && (
              <>
                <span className="dot">·</span>
                <span className="genre-tag">{show.genres[0].name}</span>
              </>
            )}
            {show.genres[1] && (
              <span className="genre-tag">{show.genres[1].name}</span>
            )}
          </div>
          <p className="overview">{show.overview}</p>
          <AddToListButton mediaId={id} title={show.name} mediaType="tv" />
          <WatchProviders providers={providers} />
        </div>
      </div>

      <p className="section-heading">Cast</p>
      <CastRow cast={credits.cast} />

      <EpisodeTracker
        showId={id}
        seasons={show.seasons ?? []}
      />

      {similar.results.length > 0 && (
        <>
          <p className="section-heading">Similar Shows</p>
          <MediaGrid title="" items={similar.results} mediaType="tv" />
        </>
      )}
    </div>
  );
}
