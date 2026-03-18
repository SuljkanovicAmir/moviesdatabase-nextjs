export interface MoodResult {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
}

export interface MoodApiResponse {
  mediaType: 'movie' | 'tv';
  results: MoodResult[];
}
