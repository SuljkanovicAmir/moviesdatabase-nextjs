export interface TMDBCollection {
  id: number;
  name: string;
  parts: TMDBMovie[];
}

export interface TMDBLanguage {
  iso_639_1: string;
  name: string;
  english_name: string;
}

export interface TMDBMovie {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  runtime: number;
  genres: { id: number; name: string }[];
  media_type?: 'movie';
  belongs_to_collection?: { id: number; name: string } | null;
  imdb_id?: string | null;
  spoken_languages?: TMDBLanguage[];
  budget?: number;
  revenue?: number;
}

export interface TMDBShow {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string;
  vote_average: number;
  number_of_seasons: number;
  genres: { id: number; name: string }[];
  media_type?: 'tv';
  seasons?: { season_number: number; name: string; episode_count: number }[];
  spoken_languages?: TMDBLanguage[];
}

export interface TMDBCastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

export interface TMDBCrewCredit {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  media_type?: 'movie' | 'tv';
  job: string;
  department: string;
  release_date?: string;
  first_air_date?: string;
}

export interface TMDBPerson {
  id: number;
  name: string;
  biography: string;
  profile_path: string | null;
  known_for_department: string;
}

export interface TMDBGenre {
  id: number;
  name: string;
}

export interface TMDBSearchResult {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  media_type: 'movie' | 'tv' | 'person';
  release_date?: string;
  first_air_date?: string;
}

export type TMDBMedia = TMDBMovie | TMDBShow;

export type MediaType = 'movie' | 'tv';

export interface TMDBProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

export interface TMDBWatchProviders {
  link: string;
  flatrate?: TMDBProvider[];
  rent?: TMDBProvider[];
  buy?: TMDBProvider[];
}

export interface TMDBEpisode {
  id: number;
  episode_number: number;
  name: string;
  overview: string;
  air_date: string;
  still_path: string | null;
  runtime: number | null;
}

/** Lightweight season descriptor (used in show listings and episode tracker). */
export interface TMDBSeasonMeta {
  season_number: number;
  name: string;
  episode_count: number;
}

export interface TMDBSeason extends TMDBSeasonMeta {
  id: number;
  air_date: string;
  poster_path: string | null;
  episodes: TMDBEpisode[];
}

export interface DiscoverResult {
  results: (TMDBMovie | TMDBShow)[];
  total_pages: number;
}
