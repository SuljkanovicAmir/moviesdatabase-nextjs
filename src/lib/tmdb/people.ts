import type { TMDBPerson, TMDBMovie, TMDBShow, TMDBCrewCredit } from '@/types/tmdb';

import { tmdb } from './base';

export const getCastDetails = (id: string) =>
  tmdb<TMDBPerson>(`/person/${id}`, { next: { revalidate: 86400 } });

export const getCastMovies = (id: string) =>
  tmdb<{ cast: (TMDBMovie & { character: string })[]; crew: TMDBCrewCredit[] }>(
    `/person/${id}/movie_credits`,
    { next: { revalidate: 86400 } },
  );

export const getCastTVCredits = (id: string) =>
  tmdb<{ cast: (TMDBShow & { character: string })[]; crew: TMDBCrewCredit[] }>(
    `/person/${id}/tv_credits`,
    { next: { revalidate: 86400 } },
  );
