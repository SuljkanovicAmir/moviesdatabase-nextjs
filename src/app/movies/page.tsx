'use client';

import { useState, useEffect } from 'react';
import MediaGrid from '@/components/media/MediaGrid';
import MediaCard from '@/components/media/MediaCard';
import {
  getPopularMovies,
  getTopRatedMovies,
  getUpcomingMovies,
  getNowPlayingMovies,
  getMovieGenres,
  discoverMovies,
} from '@/lib/tmdb/client';
import type { TMDBMovie } from '@/types/tmdb';

interface Genre { id: number; name: string; }

export default function MoviesPage() {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<Genre | null>(null);
  const [popular, setPopular] = useState<TMDBMovie[]>([]);
  const [topRated, setTopRated] = useState<TMDBMovie[]>([]);
  const [upcoming, setUpcoming] = useState<TMDBMovie[]>([]);
  const [nowPlaying, setNowPlaying] = useState<TMDBMovie[]>([]);
  const [filtered, setFiltered] = useState<TMDBMovie[]>([]);
  const [filterLoading, setFilterLoading] = useState(false);

  useEffect(() => {
    void Promise.all([
      getMovieGenres(),
      getPopularMovies(),
      getTopRatedMovies(),
      getUpcomingMovies(),
      getNowPlayingMovies(),
    ]).then(([g, pop, top, up, now]) => {
      setGenres(g.genres);
      setPopular(pop.results);
      setTopRated(top.results);
      setUpcoming(up.results);
      setNowPlaying(now.results);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedGenre) return;
    void Promise.resolve()
      .then(() => setFilterLoading(true))
      .then(() => discoverMovies({ genreIds: [selectedGenre.id], sortBy: 'popularity.desc' }))
      .then((r) => setFiltered(r.results))
      .catch(() => setFiltered([]))
      .finally(() => setFilterLoading(false));
  }, [selectedGenre]);

  return (
    <div className="listing-page">
      <div className="genre-chips-wrap">
        <div className="genre-chips">
          <button
            className={`genre-chip${!selectedGenre ? ' active' : ''}`}
            onClick={() => setSelectedGenre(null)}
          >
            All
          </button>
          {genres.map((g) => (
            <button
              key={g.id}
              className={`genre-chip${selectedGenre?.id === g.id ? ' active' : ''}`}
              onClick={() => setSelectedGenre(g)}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      {selectedGenre ? (
        <div className="filtered-section">
          <p className="section-title">{selectedGenre.name} Movies</p>
          {filterLoading ? (
            <p className="filter-loading">Loading...</p>
          ) : (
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
          <MediaGrid title="Popular" items={popular} mediaType="movie" />
          <MediaGrid title="Top Rated" items={topRated} mediaType="movie" />
          <MediaGrid title="Upcoming" items={upcoming} mediaType="movie" />
        </>
      )}
    </div>
  );
}
