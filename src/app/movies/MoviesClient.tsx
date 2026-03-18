'use client';

import { useState } from 'react';

import MediaCard from '@/components/media/MediaCard';
import MediaGrid from '@/components/media/MediaGrid';
import { SkeletonGrid } from '@/components/shared/Skeletons';
import { discoverMovies } from '@/lib/tmdb/search';
import type { TMDBMovie, TMDBGenre } from '@/types/tmdb';

interface Props {
  genres: TMDBGenre[];
  popular: TMDBMovie[];
  topRated: TMDBMovie[];
  upcoming: TMDBMovie[];
  nowPlaying: TMDBMovie[];
}

export default function MoviesClient({ genres, popular, topRated, upcoming, nowPlaying }: Props) {
  const [selectedGenre, setSelectedGenre] = useState<TMDBGenre | null>(null);
  const [filtered, setFiltered] = useState<TMDBMovie[]>([]);
  const [filterLoading, setFilterLoading] = useState(false);

  const handleGenreSelect = async (genre: TMDBGenre | null) => {
    setSelectedGenre(genre);
    if (!genre) return;

    setFilterLoading(true);
    try {
      const { results } = await discoverMovies({ genreIds: [genre.id], sortBy: 'popularity.desc' });
      setFiltered(results);
    } catch {
      setFiltered([]);
    } finally {
      setFilterLoading(false);
    }
  };

  return (
    <div className="listing-page">
      <div className="genre-chips-wrap">
        <div className="genre-chips">
          <button
            className={`genre-chip${!selectedGenre ? ' active' : ''}`}
            onClick={() => handleGenreSelect(null)}
          >
            All
          </button>
          {genres.map((g) => (
            <button
              key={g.id}
              className={`genre-chip${selectedGenre?.id === g.id ? ' active' : ''}`}
              onClick={() => handleGenreSelect(g)}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      {selectedGenre ? (
        <div className="filtered-section">
          <p className="section-title">{selectedGenre.name} Movies</p>
          {filterLoading ? <SkeletonGrid /> : (
            <div className="media-filtered-grid">
              {filtered.map((item) => (
                <MediaCard
                  key={item.id}
                  id={item.id}
                  title={item.title}
                  posterPath={item.poster_path}
                  mediaType="movie"
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <MediaGrid title="Now Playing" items={nowPlaying} mediaType="movie" />
          <MediaGrid title="Popular"     items={popular}    mediaType="movie" />
          <MediaGrid title="Top Rated"   items={topRated}   mediaType="movie" />
          <MediaGrid title="Upcoming"    items={upcoming}   mediaType="movie" />
        </>
      )}
    </div>
  );
}
