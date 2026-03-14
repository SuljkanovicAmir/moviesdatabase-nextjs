import Image from 'next/image';
import Link from 'next/link';
import { getMovie, getMovieCast, getSimilarMovies, getWatchProviders, IMG, IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBWatchProviders } from '@/types/tmdb';
import AddToListButton from '@/components/features/AddToListButton';
import WatchProviders from '@/components/features/WatchProviders';
import CastRow from '@/components/media/CastRow';
import MediaGrid from '@/components/media/MediaGrid';

export default async function MovieDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [movie, credits, similar, providersData] = await Promise.all([
    getMovie(id),
    getMovieCast(id),
    getSimilarMovies(id).catch(() => ({ results: [] })),
    getWatchProviders('movie', id).catch(() => ({ results: {} })),
  ]);
  const providers = ((providersData.results as Record<string, TMDBWatchProviders>)?.US) ?? null;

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
          </div>
          <p className="overview">{movie.overview}</p>
          <AddToListButton mediaId={id} title={movie.title} mediaType="movie" />
          <WatchProviders providers={providers} />
        </div>
      </div>

      <p className="section-heading">Cast</p>
      <CastRow cast={credits.cast} />

      {similar.results.length > 0 && (
        <>
          <p className="section-heading">Similar Movies</p>
          <MediaGrid title="" items={similar.results} mediaType="movie" />
        </>
      )}
    </div>
  );
}
