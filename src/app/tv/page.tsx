'use client';

import { useState, useEffect } from 'react';
import MediaGrid from '@/components/media/MediaGrid';
import MediaCard from '@/components/media/MediaCard';
import {
  getPopularShows,
  getTopRatedShows,
  getOnAirShows,
  getTrendingShows,
  getAiringTodayShows,
  getTVGenres,
  discoverShows,
} from '@/lib/tmdb/client';
import type { TMDBShow } from '@/types/tmdb';

interface Genre { id: number; name: string; }

const SKELETON_TITLES = ['Trending', 'Airing Today', 'Popular', 'Top Rated'];
const SKELETON_COUNT = 8;

function SkeletonRow({ title }: { title: string }) {
  return (
    <div className="movie-list-div">
      <p className="section-title">{title}</p>
      <div className="movie-list-wrapper">
        <div className="movie-list">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <div key={i} className="skeleton skeleton-card" />
          ))}
        </div>
      </div>
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="media-filtered-grid">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="skeleton skeleton-card-grid" />
      ))}
    </div>
  );
}

export default function TVPage() {
  const [pageLoading, setPageLoading] = useState(true);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<Genre | null>(null);
  const [trending, setTrending] = useState<TMDBShow[]>([]);
  const [popular, setPopular] = useState<TMDBShow[]>([]);
  const [topRated, setTopRated] = useState<TMDBShow[]>([]);
  const [onAir, setOnAir] = useState<TMDBShow[]>([]);
  const [airingToday, setAiringToday] = useState<TMDBShow[]>([]);
  const [filtered, setFiltered] = useState<TMDBShow[]>([]);
  const [filterLoading, setFilterLoading] = useState(false);

  useEffect(() => {
    void Promise.all([
      getTVGenres().catch(() => ({ genres: [] as Genre[] })),
      getTrendingShows().catch(() => ({ results: [] as TMDBShow[] })),
      getPopularShows().catch(() => ({ results: [] as TMDBShow[] })),
      getTopRatedShows().catch(() => ({ results: [] as TMDBShow[] })),
      getOnAirShows().catch(() => ({ results: [] as TMDBShow[] })),
      getAiringTodayShows().catch(() => ({ results: [] as TMDBShow[] })),
    ]).then(([g, trend, pop, top, air, today]) => {
      setGenres(g.genres);
      setTrending(trend.results);
      setPopular(pop.results);
      setTopRated(top.results);
      setOnAir(air.results.filter((s) => s.poster_path));
      setAiringToday(today.results.filter((s) => s.poster_path));
    }).finally(() => setPageLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedGenre) return;
    void Promise.resolve()
      .then(() => setFilterLoading(true))
      .then(() => discoverShows({ genreIds: [selectedGenre.id], sortBy: 'popularity.desc' }))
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
      ) : pageLoading ? (
        <>
          {SKELETON_TITLES.map((t) => <SkeletonRow key={t} title={t} />)}
        </>
      ) : (
        <>
          <MediaGrid title="Trending" items={trending} mediaType="tv" />
          <MediaGrid title="Airing Today" items={airingToday} mediaType="tv" />
          <MediaGrid title="Popular" items={popular} mediaType="tv" />
          <MediaGrid title="Top Rated" items={topRated} mediaType="tv" />
          {onAir.length > 0 && (
            <MediaGrid title="On Air Now" items={onAir} mediaType="tv" />
          )}
        </>
      )}
    </div>
  );
}
