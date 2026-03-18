'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';

import { useDebounce } from '@/hooks/useDebounce';
import { searchMulti, getTrending, IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBSearchResult } from '@/types/tmdb';

export default function Search() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TMDBSearchResult[]>([]);
  const [trending, setTrending] = useState<TMDBSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const debouncedQuery = useDebounce(query, 300);

  // Fetch trending on mount
  useEffect(() => {
    getTrending('all')
      .then((data) => setTrending(data.results as TMDBSearchResult[]))
      .catch(() => {});
  }, []);

  // Search when debounced query changes — fixed stale closure
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      void Promise.resolve().then(() => setResults([]));
      return;
    }
    void Promise.resolve()
      .then(() => setLoading(true))
      .then(() => searchMulti(debouncedQuery))
      .then(setResults)
      .catch(() => setResults([]))
      .finally(() => setLoading(false));
  }, [debouncedQuery]);

  const displayItems = query.trim() ? results : trending;
  const sectionTitle = query.trim() ? 'Results' : 'Trending';

  return (
    <motion.div
      className="search-div"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ type: 'easeInOut', duration: 0.4 }}
    >
      <div className="input-div">
        <label>Search for Movies and TV Shows</label>
        <input
          type="text"
          placeholder="Search..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        {loading && <span className="search-loading">Searching...</span>}
      </div>
      <div className="movie-list-div">
        <h3>{sectionTitle}</h3>
        {displayItems.length > 0 && (
          <div className="movie-list">
            {displayItems.map((item) => (
              <Link
                key={item.id}
                href={`/${item.media_type === 'movie' || item.title ? 'movie' : 'tv'}/${item.id}`}
              >
                <Image
                  className="poster"
                  src={item.poster_path ? IMG_SMALL + item.poster_path : '/blank.png'}
                  priority
                  alt={item.title ?? item.name ?? 'Media'}
                  width={185}
                  height={278}
                />
              </Link>
            ))}
          </div>
        )}
        {query.trim() && !loading && results.length === 0 && (
          <p>No results found for &quot;{query}&quot;</p>
        )}
      </div>
    </motion.div>
  );
}
