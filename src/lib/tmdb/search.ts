import type { TMDBMovie, TMDBShow, TMDBSearchResult } from '@/types/tmdb';

import { tmdb } from './base';

export interface DiscoverParams {
  genreIds?: number[];
  decade?: string;
  minRating?: number;
  sortBy?: string;
  page?: number;
}

const DECADE_RANGES: Record<string, [string, string]> = {
  '2020s': ['2020-01-01', '2029-12-31'],
  '2010s': ['2010-01-01', '2019-12-31'],
  '2000s': ['2000-01-01', '2009-12-31'],
  '1990s': ['1990-01-01', '1999-12-31'],
  '1980s': ['1980-01-01', '1989-12-31'],
  '1970s': ['1970-01-01', '1979-12-31'],
  '1960s': ['1960-01-01', '1969-12-31'],
  '1950s': ['1950-01-01', '1959-12-31'],
};

const buildDiscoverParams = ({ genreIds, decade, minRating, sortBy, page }: DiscoverParams): URLSearchParams => {
  const p = new URLSearchParams({
    sort_by: sortBy ?? 'popularity.desc',
    page: String(page ?? 1),
  });

  if (genreIds?.length) p.set('with_genres', genreIds.join(','));
  if (minRating) p.set('vote_average.gte', String(minRating));

  const range = decade ? DECADE_RANGES[decade] : undefined;
  if (range) {
    p.set('primary_release_date.gte', range[0]);
    p.set('primary_release_date.lte', range[1]);
  }

  return p;
};

export const discoverMovies = (params: DiscoverParams) =>
  tmdb<{ results: TMDBMovie[]; total_pages: number }>(
    `/discover/movie?${buildDiscoverParams(params)}`,
    { cache: 'no-store' }
  );

export const discoverShows = (params: DiscoverParams) => {
  const raw = buildDiscoverParams(params).toString()
    .replace('primary_release_date.gte', 'first_air_date.gte')
    .replace('primary_release_date.lte', 'first_air_date.lte');
  return tmdb<{ results: TMDBShow[]; total_pages: number }>(
    `/discover/tv?${raw}`,
    { cache: 'no-store' }
  );
};

export const searchMulti = async (query: string): Promise<TMDBSearchResult[]> => {
  if (!query.trim()) return [];
  const res = await fetch(
    `https://api.themoviedb.org/3/search/multi?api_key=${process.env.NEXT_PUBLIC_TMDB_API_KEY}&query=${encodeURIComponent(query)}&include_adult=false`,
    { cache: 'no-store' }
  );
  if (!res.ok) return [];
  const data = await res.json() as { results: TMDBSearchResult[] };
  return data.results.filter((r) => r.media_type !== 'person');
};
