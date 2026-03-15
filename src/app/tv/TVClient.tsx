'use client';

import { useState } from 'react';

import MediaCard from '@/components/media/MediaCard';
import MediaGrid from '@/components/media/MediaGrid';
import { SkeletonGrid } from '@/components/shared/Skeletons';
import { discoverShows } from '@/lib/tmdb/search';
import type { TMDBShow, TMDBGenre } from '@/types/tmdb';

interface Props {
  genres: TMDBGenre[];
  trending: TMDBShow[];
  popular: TMDBShow[];
  topRated: TMDBShow[];
  onAir: TMDBShow[];
  airingToday: TMDBShow[];
}

export default function TVClient({ genres, trending, popular, topRated, onAir, airingToday }: Props) {
  const [selectedGenre, setSelectedGenre] = useState<TMDBGenre | null>(null);
  const [filtered, setFiltered] = useState<TMDBShow[]>([]);
  const [filterLoading, setFilterLoading] = useState(false);

  const handleGenreSelect = async (genre: TMDBGenre | null) => {
    setSelectedGenre(genre);
    if (!genre) return;

    setFilterLoading(true);
    try {
      const { results } = await discoverShows({ genreIds: [genre.id], sortBy: 'popularity.desc' });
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
          <p className="section-title">{selectedGenre.name} TV Shows</p>
          {filterLoading ? <SkeletonGrid /> : (
            <div className="media-filtered-grid">
              {filtered.map((item) => (
                <MediaCard
                  key={item.id}
                  id={item.id}
                  title={item.name}
                  posterPath={item.poster_path}
                  mediaType="tv"
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <MediaGrid title="Trending"    items={trending}    mediaType="tv" />
          <MediaGrid title="Airing Today" items={airingToday} mediaType="tv" />
          <MediaGrid title="Popular"     items={popular}     mediaType="tv" />
          <MediaGrid title="Top Rated"   items={topRated}    mediaType="tv" />
          {onAir.length > 0 && (
            <MediaGrid title="On Air Now" items={onAir} mediaType="tv" />
          )}
        </>
      )}
    </div>
  );
}
