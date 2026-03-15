import type {
  TMDBMovie,
  TMDBShow,
  TMDBCastMember,
  TMDBPerson,
  TMDBSearchResult,
  TMDBWatchProviders,
  TMDBSeason,
  TMDBCollection,
} from "@/types/tmdb";

const BASE = "https://api.themoviedb.org/3";
const KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;

export const IMG = "https://image.tmdb.org/t/p/w1280";
export const IMG_SMALL = "https://image.tmdb.org/t/p/w342";
export const IMG_MEDIUM = "https://image.tmdb.org/t/p/w500";

async function tmdb<T>(path: string): Promise<T> {
  const sep = path.includes('?') ? '&' : '?';
  const res = await fetch(`${BASE}${path}${sep}api_key=${KEY}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`TMDB ${res.status}: ${path}`);
  return res.json() as Promise<T>;
}

export const getTrending = (type: "all" | "movie" | "tv") =>
  tmdb<{ results: (TMDBMovie | TMDBShow)[] }>(`/trending/${type}/week`);

export const getMovie = (id: string) => tmdb<TMDBMovie>(`/movie/${id}`);

export const getShow = (id: string) => tmdb<TMDBShow>(`/tv/${id}`);

export const getMovieCast = (id: string) =>
  tmdb<{ cast: TMDBCastMember[] }>(`/movie/${id}/credits`);

export const getShowCast = (id: string) =>
  tmdb<{ cast: TMDBCastMember[] }>(`/tv/${id}/credits`);

export const getSimilarMovies = (id: string) =>
  tmdb<{ results: TMDBMovie[] }>(`/movie/${id}/similar`);

export const getSimilarShows = (id: string) =>
  tmdb<{ results: TMDBShow[] }>(`/tv/${id}/similar`);

export const getUpcomingMovies = () =>
  tmdb<{ results: TMDBMovie[] }>("/movie/upcoming?language=en-US&region=US");

export const getPopularMovies = () =>
  tmdb<{ results: TMDBMovie[] }>("/movie/popular?language=en-US&region=US");

export const getTopRatedMovies = () =>
  tmdb<{ results: TMDBMovie[] }>("/movie/top_rated?language=en-US");

export const getTopRatedShows = () =>
  tmdb<{ results: TMDBShow[] }>("/tv/top_rated?language=en-US");

export const getOnAirShows = () =>
  tmdb<{ results: TMDBShow[] }>("/tv/on_the_air?language=en-US");

export const getTrendingShows = () =>
  tmdb<{ results: TMDBShow[] }>("/trending/tv/week");

export const getPopularShows = () =>
  tmdb<{ results: TMDBShow[] }>("/tv/popular?language=en-US");

export const getCastDetails = (id: string) => tmdb<TMDBPerson>(`/person/${id}`);

export const getCastMovies = (id: string) =>
  tmdb<{ cast: (TMDBMovie & { character: string })[] }>(
    `/person/${id}/movie_credits`,
  );

export const getWatchProviders = (
  mediaType: 'movie' | 'tv',
  id: string,
): Promise<{ results: Record<string, TMDBWatchProviders> }> =>
  tmdb<{ results: Record<string, TMDBWatchProviders> }>(
    `/${mediaType}/${id}/watch/providers`
  );

export const getSeasonDetails = (showId: string, seasonNumber: number) =>
  tmdb<TMDBSeason>(`/tv/${showId}/season/${seasonNumber}`);

export const getCollection = (id: number) =>
  tmdb<TMDBCollection>(`/collection/${id}`);

export const getVideos = (mediaType: 'movie' | 'tv', id: string) =>
  tmdb<{ results: { key: string; site: string; type: string; official: boolean }[] }>(
    `/${mediaType}/${id}/videos`
  );

export const getShowExternalIds = (id: string) =>
  tmdb<{ imdb_id: string | null }>(`/tv/${id}/external_ids`);

export const getImages = (mediaType: 'movie' | 'tv', id: string) =>
  tmdb<{ backdrops: { file_path: string }[] }>(
    `/${mediaType}/${id}/images?include_image_language=null,en`
  );

export const searchMulti = async (
  query: string,
): Promise<TMDBSearchResult[]> => {
  if (!query.trim()) return [];
  const res = await fetch(
    `${BASE}/search/multi?api_key=${KEY}&query=${encodeURIComponent(query)}&include_adult=false`,
    { next: { revalidate: 0 } },
  );
  if (!res.ok) return [];
  const data = await res.json();
  return (data.results as TMDBSearchResult[]).filter(
    (r) => r.media_type !== "person",
  );
};

// --- New functions ---

export const getNowPlayingMovies = () =>
  tmdb<{ results: TMDBMovie[] }>('/movie/now_playing?language=en-US&region=US');

export const getAiringTodayShows = () =>
  tmdb<{ results: TMDBShow[] }>('/tv/airing_today?language=en-US');

export const getMovieGenres = () =>
  tmdb<{ genres: { id: number; name: string }[] }>('/genre/movie/list');

export const getTVGenres = () =>
  tmdb<{ genres: { id: number; name: string }[] }>('/genre/tv/list');

export interface DiscoverParams {
  genreIds?: number[];
  decade?: string;
  minRating?: number;
  sortBy?: string;
  page?: number;
}

function buildDiscoverParams(params: DiscoverParams): string {
  const p = new URLSearchParams();
  if (params.genreIds?.length) p.set('with_genres', params.genreIds.join(','));
  if (params.minRating) p.set('vote_average.gte', String(params.minRating));
  p.set('sort_by', params.sortBy ?? 'popularity.desc');
  p.set('page', String(params.page ?? 1));
  if (params.decade) {
    const decadeMap: Record<string, [string, string]> = {
      '2020s': ['2020-01-01', '2029-12-31'],
      '2010s': ['2010-01-01', '2019-12-31'],
      '2000s': ['2000-01-01', '2009-12-31'],
      '1990s': ['1990-01-01', '1999-12-31'],
      '1980s': ['1980-01-01', '1989-12-31'],
      '1970s': ['1970-01-01', '1979-12-31'],
      '1960s': ['1960-01-01', '1969-12-31'],
      '1950s': ['1950-01-01', '1959-12-31'],
    };
    const [gte, lte] = decadeMap[params.decade] ?? ['', ''];
    if (gte) p.set('primary_release_date.gte', gte);
    if (lte) p.set('primary_release_date.lte', lte);
  }
  return p.toString();
}

export const discoverMovies = (params: DiscoverParams) =>
  tmdb<{ results: TMDBMovie[]; total_pages: number }>(
    `/discover/movie?${buildDiscoverParams(params)}`
  );

export const discoverShows = (params: DiscoverParams) => {
  const raw = buildDiscoverParams(params);
  const fixed = raw
    .replace('primary_release_date.gte', 'first_air_date.gte')
    .replace('primary_release_date.lte', 'first_air_date.lte');
  return tmdb<{ results: TMDBShow[]; total_pages: number }>(`/discover/tv?${fixed}`);
};
