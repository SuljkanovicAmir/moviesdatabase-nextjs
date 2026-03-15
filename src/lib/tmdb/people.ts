import { tmdb } from './base';
import type { TMDBPerson, TMDBMovie } from '@/types/tmdb';

export const getCastDetails = (id: string) =>
  tmdb<TMDBPerson>(`/person/${id}`, { next: { revalidate: 86400 } });

export const getCastMovies = (id: string) =>
  tmdb<{ cast: (TMDBMovie & { character: string })[] }>(
    `/person/${id}/movie_credits`,
    { next: { revalidate: 86400 } }
  );
