import Image from 'next/image';
import { getShow, getShowCast, getSimilarShows, IMG } from '@/lib/tmdb/client';
import AddToListButton from '@/components/features/AddToListButton';
import CastRow from '@/components/media/CastRow';
import MediaGrid from '@/components/media/MediaGrid';

export default async function TVDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [show, credits, similar] = await Promise.all([
    getShow(id),
    getShowCast(id),
    getSimilarShows(id).catch(() => ({ results: [] })),
  ]);

  return (
    <div className="details-container">
      <div className="details">
        <div className="backdrop-div">
          <div className="backdrop" />
          <AddToListButton mediaId={id} title={show.name} mediaType="tv" />
          <Image
            className="detailed-poster"
            priority
            src={show.backdrop_path ? IMG + show.backdrop_path : '/blank.png'}
            alt={show.name}
            width={1000}
            height={1000}
          />
        </div>
        <div className="details-info">
          <div className="info">
            <h2>{show.name}</h2>
            <div>
              <p>{show.number_of_seasons} season{show.number_of_seasons !== 1 ? 's' : ''}</p>
              <span>-</span>
              <p className="vote-average">
                {show.vote_average.toFixed(1)}<span>/10</span>
              </p>
              {show.genres[0] && <><span>-</span><span>{show.genres[0].name}</span></>}
              {show.genres[1] && <><span>-</span><span>{show.genres[1].name}</span></>}
            </div>
          </div>
          <p className="overview">{show.overview}</p>
        </div>
      </div>
      <CastRow cast={credits.cast} />
      {similar.results.length > 0 && (
        <MediaGrid title="Similar Shows" items={similar.results} mediaType="tv" />
      )}
    </div>
  );
}
