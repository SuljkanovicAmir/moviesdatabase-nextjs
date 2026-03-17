import Image from 'next/image';
import Link from 'next/link';

import AddToListButton from '@/components/features/AddToListButton';
import CollectionTracker from '@/components/features/CollectionTracker';
import DetailTabs from '@/components/features/DetailTabs';
import ScoresPanel from '@/components/features/ScoresPanel';
import TrailerButton from '@/components/features/TrailerButton';
import WatchProviders from '@/components/features/WatchProviders';
import { getOmdbData } from '@/lib/omdb/client';
import { getMovie, getMovieCast, getSimilarMovies, getMovieRecommendations, getWatchProviders, getCollection, getVideos, getImages, IMG, IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBWatchProviders } from '@/types/tmdb';

export default async function MovieDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [movie, credits, similar, recs, providersData, videos, imagesData] = await Promise.all([
    getMovie(id),
    getMovieCast(id),
    getSimilarMovies(id).catch(() => ({ results: [] })),
    getMovieRecommendations(id).catch(() => ({ results: [] })),
    getWatchProviders('movie', id).catch(() => ({ results: {} })),
    getVideos('movie', id).catch(() => ({ results: [] })),
    getImages('movie', id).catch(() => ({ backdrops: [] })),
  ]);
  const omdb = await getOmdbData(movie.imdb_id ?? '').catch(() => null);
  const trailer = videos.results.find(
    (v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official
  ) ?? videos.results.find((v) => v.site === 'YouTube' && v.type === 'Trailer');
  const providers = ((providersData.results as Record<string, TMDBWatchProviders>)?.US) ?? null;
  const collection = movie.belongs_to_collection?.id
    ? await getCollection(movie.belongs_to_collection.id).catch(() => null)
    : null;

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
          src={movie.backdrop_path ? IMG + movie.backdrop_path : '/blank.png'}
          alt={movie.title}
          width={1280}
          height={720}
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center center' }}
        />
        <div className="detail-hero-gradient" />
        <Link href="/movies" className="back-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
          Movies
        </Link>
      </div>

      <div className="detail-body">
        <div className="detail-poster">
          <Image
            src={movie.poster_path ? IMG_SMALL + movie.poster_path : '/blank.png'}
            alt={movie.title}
            width={185}
            height={278}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
        </div>

        <div className="detail-info">
          <h2>{movie.title}</h2>
          <div className="detail-meta-row">
            <span>{movie.runtime} min</span>
            {movie.release_date && (
              <>
                <span className="dot">·</span>
                <span>{movie.release_date.slice(0, 4)}</span>
              </>
            )}
            <span className="dot">·</span>
            <span className="vote-badge">{movie.vote_average.toFixed(1)}</span>
            {movie.genres[0] && (
              <>
                <span className="dot">·</span>
                <span className="genre-tag">{movie.genres[0].name}</span>
              </>
            )}
            {movie.genres[1] && (
              <span className="genre-tag">{movie.genres[1].name}</span>
            )}
            {omdb?.Rated && omdb.Rated !== 'N/A' && (
              <>
                <span className="dot">·</span>
                <span className="content-rating-badge">{omdb.Rated}</span>
              </>
            )}
          </div>
          <div className="action-strip">
            <AddToListButton mediaId={id} title={movie.title} mediaType="movie" />
            {trailer && <TrailerButton videoKey={trailer.key} />}
          </div>
          <p className="overview">{movie.overview}</p>
          <ScoresPanel data={omdb} budget={movie.budget} revenue={movie.revenue} />
          <WatchProviders providers={providers} />
        </div>
      </div>

      {collection && collection.parts.length > 1 && (
        <CollectionTracker collection={collection} />
      )}

      <DetailTabs
        cast={credits.cast}
        similar={mergedSimilar}
        backdrops={imagesData.backdrops}
        languages={movie.spoken_languages ?? []}
        mediaId={id}
        mediaType="movie"
        title={movie.title}
      />
    </div>
  );
}
