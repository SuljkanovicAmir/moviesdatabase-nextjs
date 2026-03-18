const BASE = 'https://api.themoviedb.org/3';
const KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;

export const IMG       = 'https://image.tmdb.org/t/p/w1280';
export const IMG_SMALL  = 'https://image.tmdb.org/t/p/w342';
export const IMG_MEDIUM = 'https://image.tmdb.org/t/p/w500';
export const IMG_LARGE  = 'https://image.tmdb.org/t/p/w780';

export async function tmdb<T>(path: string, opts?: RequestInit): Promise<T> {
  const sep = path.includes('?') ? '&' : '?';
  const url = `${BASE}${path}${sep}api_key=${KEY}`;
  const res = await fetch(url, opts ?? { next: { revalidate: 1800 } });
  if (!res.ok) throw new Error(`TMDB ${res.status}: ${path}`);
  return res.json() as Promise<T>;
}
