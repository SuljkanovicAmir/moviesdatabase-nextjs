'use client';

import { useState, useEffect, useCallback } from 'react';
import MediaCard from '@/components/media/MediaCard';
import { getMovieGenres, getTVGenres, discoverMovies, discoverShows } from '@/lib/tmdb/client';
import type { DiscoverParams } from '@/lib/tmdb/client';
import type { TMDBMovie, TMDBShow } from '@/types/tmdb';

interface Genre { id: number; name: string; }
type DiscoverResult = { results: (TMDBMovie | TMDBShow)[]; total_pages: number };

const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Popularity' },
  { value: 'vote_average.desc', label: 'Rating' },
  { value: 'primary_release_date.desc', label: 'Release Date' },
  { value: 'revenue.desc', label: 'Revenue' },
];

const DECADES = ['', '2020s', '2010s', '2000s', '90s', '80s', 'classic'] as const;
const DECADE_LABELS: Record<string, string> = {
  '': 'All',
  '2020s': '2020s',
  '2010s': '2010s',
  '2000s': '2000s',
  '90s': '90s',
  '80s': '80s',
  'classic': 'Classic',
};

const RATINGS = [
  { value: 0, label: 'Any' },
  { value: 6, label: '6+' },
  { value: 7, label: '7+' },
  { value: 8, label: '8+' },
];

export default function DiscoverPage() {
  const [mediaType, setMediaType] = useState<'movie' | 'tv'>('movie');
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);
  const [decade, setDecade] = useState<string>('');
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [results, setResults] = useState<(TMDBMovie | TMDBShow)[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    void Promise.resolve()
      .then(() => { setGenres([]); setSelectedGenres([]); })
      .then(() => (mediaType === 'movie' ? getMovieGenres() : getTVGenres()))
      .then((r) => setGenres(r.genres))
      .catch(() => {});
  }, [mediaType]);

  const fetchResults = useCallback((pg: number, append: boolean) => {
    const params: DiscoverParams = {
      genreIds: selectedGenres,
      decade: decade || undefined,
      minRating: minRating || undefined,
      sortBy,
      page: pg,
    };
    const fetcher = (p: DiscoverParams): Promise<DiscoverResult> =>
      mediaType === 'movie'
        ? (discoverMovies(p) as Promise<DiscoverResult>)
        : (discoverShows(p) as Promise<DiscoverResult>);
    void Promise.resolve()
      .then(() => setLoading(true))
      .then(() => fetcher(params))
      .then((r) => {
        setResults((prev) =>
          append ? [...prev, ...r.results] : r.results
        );
        setTotalPages(r.total_pages);
        void Promise.resolve().then(() => setPage(pg));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [mediaType, selectedGenres, decade, minRating, sortBy]);

  useEffect(() => {
    fetchResults(1, false);
  }, [fetchResults]);

  const toggleGenre = (id: number) => {
    setSelectedGenres((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const isMovie = (item: TMDBMovie | TMDBShow): item is TMDBMovie => 'title' in item;

  const activeFilterCount =
    selectedGenres.length + (decade ? 1 : 0) + (minRating > 0 ? 1 : 0);

  return (
    <div className="discover-page">
      <button className="discover-filter-toggle" onClick={() => setFiltersOpen((v) => !v)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/>
          <line x1="11" y1="18" x2="13" y2="18"/>
        </svg>
        Filters
        {activeFilterCount > 0 && (
          <span className="discover-filter-badge">{activeFilterCount}</span>
        )}
      </button>

      <div className="discover-layout">
        <aside className={`discover-sidebar${filtersOpen ? ' open' : ''}`}>
          <div className="discover-filter-section">
            <p className="discover-filter-label">Type</p>
            <div className="discover-type-toggle">
              <button
                className={`discover-type-btn${mediaType === 'movie' ? ' active' : ''}`}
                onClick={() => setMediaType('movie')}
              >Movies</button>
              <button
                className={`discover-type-btn${mediaType === 'tv' ? ' active' : ''}`}
                onClick={() => setMediaType('tv')}
              >TV Shows</button>
            </div>
          </div>

          <div className="discover-filter-section">
            <p className="discover-filter-label">Genre</p>
            <div className="discover-genre-chips">
              {genres.map((g) => (
                <button
                  key={g.id}
                  className={`genre-chip${selectedGenres.includes(g.id) ? ' active' : ''}`}
                  onClick={() => toggleGenre(g.id)}
                >
                  {g.name}
                </button>
              ))}
            </div>
          </div>

          <div className="discover-filter-section">
            <p className="discover-filter-label">Decade</p>
            <div className="discover-decade-btns">
              {DECADES.map((d) => (
                <button
                  key={d}
                  className={`discover-decade-btn${decade === d ? ' active' : ''}`}
                  onClick={() => setDecade(d)}
                >
                  {DECADE_LABELS[d]}
                </button>
              ))}
            </div>
          </div>

          <div className="discover-filter-section">
            <p className="discover-filter-label">Min Rating</p>
            <div className="discover-rating-btns">
              {RATINGS.map((r) => (
                <button
                  key={r.value}
                  className={`discover-decade-btn${minRating === r.value ? ' active' : ''}`}
                  onClick={() => setMinRating(r.value)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="discover-filter-section">
            <p className="discover-filter-label">Sort By</p>
            <select
              className="discover-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </aside>

        <div className="discover-results">
          <p className="discover-results-count">
            {loading && results.length === 0 ? 'Loading...' : `${results.length} results`}
          </p>
          <div className="discover-grid">
            {results.map((item) => (
              <MediaCard
                key={item.id}
                id={item.id}
                title={isMovie(item) ? item.title : item.name}
                posterPath={item.poster_path}
                mediaType={mediaType}
              />
            ))}
          </div>
          {page < totalPages && (
            <button
              className="discover-load-more"
              onClick={() => fetchResults(page + 1, true)}
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Load More'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
