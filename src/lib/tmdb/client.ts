import type {
  TMDBMovie,
  TMDBShow,
  TMDBCastMember,
  TMDBPerson,
  TMDBSearchResult,
  TMDBWatchProviders,
  TMDBSeason,
} from "@/types/tmdb";

const BASE = "https://api.themoviedb.org/3";
const KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;

export const IMG = "https://image.tmdb.org/t/p/w1280";
export const IMG_SMALL = "https://image.tmdb.org/t/p/w342";
export const IMG_MEDIUM = "https://image.tmdb.org/t/p/w500";

async function tmdb<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}?api_key=${KEY}`, {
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
  tmdb<{ results: TMDBMovie[] }>("/movie/upcoming");

export const getPopularMovies = () =>
  tmdb<{ results: TMDBMovie[] }>("/movie/popular");

export const getTopRatedMovies = () =>
  tmdb<{ results: TMDBMovie[] }>("/movie/top_rated");

export const getTopRatedShows = () =>
  tmdb<{ results: TMDBShow[] }>("/tv/top_rated");

export const getOnAirShows = () =>
  tmdb<{ results: TMDBShow[] }>("/tv/on_the_air");

export const getTrendingShows = () =>
  tmdb<{ results: TMDBShow[] }>("/trending/tv/week");

export const getPopularShows = () =>
  tmdb<{ results: TMDBShow[] }>("/tv/popular");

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
