import Image from 'next/image';
import Link from 'next/link';

import AddToListButton from '@/components/features/AddToListButton';
import DetailTabs from '@/components/features/DetailTabs';
import EpisodeTracker from '@/components/features/EpisodeTracker';
import ScoresPanel from '@/components/features/ScoresPanel';
import TrailerButton from '@/components/features/TrailerButton';
import WatchProviders from '@/components/features/WatchProviders';
import { getOmdbData } from '@/lib/omdb/client';
import { getShow, getShowCast, getSimilarShows, getShowRecommendations, getWatchProviders, getVideos, getShowExternalIds, getImages, IMG, IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBWatchProviders } from '@/types/tmdb';

export default async function TVDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [show, credits, similar, recs, providersData, videos, externalIds, imagesData] = await Promise.all([
    getShow(id),
    getShowCast(id),
    getSimilarShows(id).catch(() => ({ results: [] })),
    getShowRecommendations(id).catch(() => ({ results: [] })),
    getWatchProviders('tv', id).catch(() => ({ results: {} })),
    getVideos('tv', id).catch(() => ({ results: [] })),
    getShowExternalIds(id).catch(() => ({ imdb_id: null })),
    getImages('tv', id).catch(() => ({ backdrops: [] })),
  ]);
  const omdb = await getOmdbData(externalIds.imdb_id ?? '').catch(() => null);
  const trailer = videos.results.find(
    (v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official
  ) ?? videos.results.find((v) => v.site === 'YouTube' && v.type === 'Trailer');
  const providers = ((providersData.results as Record<string, TMDBWatchProviders>)?.US) ?? null;

  // Merge recommendations (higher quality) + similar, deduplicated
  const seenIds = new Set<number>();
  const mergedSimilar = [...recs.results, ...similar.results].filter((item) => {
    if (seenIds.has(item.id)) return false;
    seenIds.add(item.id);
    return true;
  });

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
            {omdb?.Rated && omdb.Rated !== 'N/A' && (
              <>
                <span className="dot">·</span>
                <span className="content-rating-badge">{omdb.Rated}</span>
              </>
            )}
          </div>
          <div className="action-strip">
            <AddToListButton mediaId={id} title={show.name} mediaType="tv" />
            {trailer && <TrailerButton videoKey={trailer.key} />}
          </div>
          <p className="overview">{show.overview}</p>
          <ScoresPanel data={omdb} />
          <WatchProviders providers={providers} />
        </div>
      </div>

      <EpisodeTracker
        showId={id}
        seasons={show.seasons ?? []}
      />

      <DetailTabs
        cast={credits.cast}
        similar={mergedSimilar}
        backdrops={imagesData.backdrops}
        languages={show.spoken_languages ?? []}
        mediaId={id}
        mediaType="tv"
        title={show.name}
      />
    </div>
  );
}
