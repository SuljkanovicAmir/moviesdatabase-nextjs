const BASE = 'https://api.themoviedb.org/3';
const KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;

type WithPoster = { id: number; poster?: string; mediaType?: 'movie' | 'tv' };

export async function enrichPosters<T extends WithPoster>(items: T[]): Promise<T[]> {
  const missing = items.filter((i) => !i.poster);
  if (!missing.length) return items;

  const results = await Promise.allSettled(
    missing.map(async (item) => {
      const type = item.mediaType ?? 'movie';
      const res = await fetch(`${BASE}/${type}/${item.id}?api_key=${KEY}`);
      const d = await res.json() as { poster_path?: string };
      return { id: item.id, poster: d.poster_path ?? '' };
    })
  );

  const posterMap = new Map(
    results
      .filter((r): r is PromiseFulfilledResult<{ id: number; poster: string }> => r.status === 'fulfilled')
      .map(({ value }) => [value.id, value.poster])
  );

  return items.map((i) => posterMap.has(i.id) ? { ...i, poster: posterMap.get(i.id)! } : i);
}
