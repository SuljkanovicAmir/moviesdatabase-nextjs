import type { OmdbData } from '@/types/omdb';

export type { OmdbData };

const KEY = process.env.OMDB_API_KEY;

export async function getOmdbData(imdbId: string): Promise<OmdbData | null> {
  if (!KEY || !imdbId) return null;
  try {
    const res = await fetch(
      `https://www.omdbapi.com/?i=${imdbId}&apikey=${KEY}`,
      { next: { revalidate: 86400 } },
    );
    if (!res.ok) return null;
    const data = await res.json() as OmdbData;
    return data.Response === 'True' ? data : null;
  } catch {
    return null;
  }
}
