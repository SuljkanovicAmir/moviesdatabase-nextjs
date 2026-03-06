import Image from 'next/image';
import { getMovie, getMovieCast, getSimilarMovies, IMG } from '@/lib/tmdb/client';
import AddToListButton from '@/components/features/AddToListButton';
import CastRow from '@/components/media/CastRow';
import MediaGrid from '@/components/media/MediaGrid';

export default async function MovieDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [movie, credits, similar] = await Promise.all([
    getMovie(id),
    getMovieCast(id),
    getSimilarMovies(id).catch(() => ({ results: [] })),
  ]);

  return (
    <div className="details-container">
      <div className="details">
        <div className="backdrop-div">
          <div className="backdrop" />
          <AddToListButton mediaId={id} title={movie.title} mediaType="movie" />
          <Image
            className="detailed-poster"
            priority
            src={movie.backdrop_path ? IMG + movie.backdrop_path : '/blank.png'}
            alt={movie.title}
            width={1000}
            height={1000}
          />
        </div>
        <div className="details-info">
          <div className="info">
            <h2>{movie.title}</h2>
            <div>
              <p>{movie.runtime} min</p>
              <span>-</span>
              <p className="vote-average">
                {movie.vote_average.toFixed(1)}<span>/10</span>
              </p>
              {movie.genres[0] && <><span>-</span><span>{movie.genres[0].name}</span></>}
              {movie.genres[1] && <><span>-</span><span>{movie.genres[1].name}</span></>}
            </div>
          </div>
          <p className="overview">{movie.overview}</p>
        </div>
      </div>
      <CastRow cast={credits.cast} />
      {similar.results.length > 0 && (
        <MediaGrid title="Similar Movies" items={similar.results} mediaType="movie" />
      )}
    </div>
  );
}
