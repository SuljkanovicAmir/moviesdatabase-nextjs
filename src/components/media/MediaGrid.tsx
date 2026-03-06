import MediaCard from './MediaCard';
import type { TMDBMovie, TMDBShow, MediaType } from '@/types/tmdb';

interface Props {
  title: string;
  items: (TMDBMovie | TMDBShow)[];
  mediaType: MediaType;
}

export default function MediaGrid({ title, items, mediaType }: Props) {
  return (
    <div className="section-div">
      <h2>{title}</h2>
      <div className="movie-list">
        {items.map((item) => {
          const isMovie = 'title' in item;
          return (
            <MediaCard
              key={item.id}
              id={item.id}
              title={isMovie ? item.title : item.name}
              posterPath={item.poster_path}
              mediaType={mediaType}
            />
          );
        })}
      </div>
    </div>
  );
}
