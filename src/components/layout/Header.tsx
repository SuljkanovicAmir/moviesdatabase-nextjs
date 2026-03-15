'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback, useRef } from 'react';

import Loading from '@/components/shared/Loading';
import { useUser } from '@/context/UserContext';
import { useDebounce } from '@/hooks/useDebounce';
import { searchMulti, IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBSearchResult } from '@/types/tmdb';

const MOOD_PRESETS = [
  { label: 'Slow burn thriller', emoji: '🌧' },
  { label: 'Feel-good comedy', emoji: '☀️' },
  { label: 'Mind-bending sci-fi', emoji: '🌌' },
  { label: 'Cozy romance', emoji: '🍷' },
  { label: 'Late night horror', emoji: '👻' },
  { label: 'Epic adventure', emoji: '⚔️' },
];

export default function Header() {
  const router = useRouter();
  const { signout, userName, userImage, userAt, pending } = useUser();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [prevScrollPos, setPrevScrollPos] = useState(0);

  // Search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<TMDBSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRef = useRef<HTMLLIElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Mood state
  const [moodOpen, setMoodOpen] = useState(false);
  const [moodQuery, setMoodQuery] = useState('');
  const [moodLoading, setMoodLoading] = useState(false);
  const moodRef = useRef<HTMLLIElement>(null);
  const moodInputRef = useRef<HTMLInputElement>(null);

  const handleScroll = useCallback(() => {
    const currentScrollPos = window.scrollY;
    setIsHeaderVisible(prevScrollPos > currentScrollPos || currentScrollPos < 10);
    setPrevScrollPos(currentScrollPos);
  }, [prevScrollPos]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  // Focus input when search opens; clear when closes
  useEffect(() => {
    if (searchOpen) {
      inputRef.current?.focus();
    } else {
      void Promise.resolve().then(() => { setSearchQuery(''); setSearchResults([]); });
    }
  }, [searchOpen]);

  useEffect(() => {
    if (moodOpen) {
      moodInputRef.current?.focus();
    } else {
      void Promise.resolve().then(() => { setMoodQuery(''); setMoodLoading(false); });
    }
  }, [moodOpen]);

  // Fetch results on debounced query
  useEffect(() => {
    if (!debouncedSearch.trim()) {
      void Promise.resolve().then(() => setSearchResults([]));
      return;
    }
    void Promise.resolve()
      .then(() => setSearchLoading(true))
      .then(() => searchMulti(debouncedSearch))
      .then((r) => setSearchResults(r.slice(0, 8)))
      .catch(() => setSearchResults([]))
      .finally(() => setSearchLoading(false));
  }, [debouncedSearch]);

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    if (searchOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [searchOpen]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (moodRef.current && !moodRef.current.contains(e.target as Node)) {
        setMoodOpen(false);
      }
    };
    if (moodOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [moodOpen]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const handleMoodSubmit = () => {
    if (!moodQuery.trim() || moodLoading) return;
    setMoodLoading(true);
    setMoodOpen(false);
    router.push(`/mood?q=${encodeURIComponent(moodQuery.trim())}`);
  };

  const handleSignOut = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      await signout();
      router.push('/');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  if (pending) return <Loading />;

  return (
    <header className={`${isHeaderVisible ? 'header-visible' : 'header-hidden'}${moodOpen ? ' mood-active' : ''}`}>
      <nav>
        <ul>
          <li className="nav-brand">
            <Link href="/">
              <Image src="/logo.svg" alt="Cineboxd" width={30} height={36} priority />
            </Link>
          </li>
          <li className="nav-link">
            <Link href="/movies">Movies</Link>
          </li>
          <li className="nav-link">
            <Link href="/tv">TV Shows</Link>
          </li>
          <li className="nav-link">
            <Link href="/discover">Discover</Link>
          </li>
          {userName && (
            <li className="nav-link">
              <Link href="/feed">Feed</Link>
            </li>
          )}
          <li className="nav-spacer" />
          <li className="header-search-wrap" ref={searchRef}>
            {searchOpen ? (
              <div className="header-search-active">
                <div className="header-search-top-row">
                  <input
                    ref={inputRef}
                    className="header-search-input"
                    type="text"
                    placeholder="Search movies & TV..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchQuery.trim()) {
                        router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
                        setSearchOpen(false);
                      }
                    }}
                  />
                  <button className="header-search-close" onClick={() => setSearchOpen(false)} aria-label="Close search">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                  </button>
                </div>
                {(searchResults.length > 0 || searchLoading) && (
                  <div className="header-search-dropdown">
                    {searchLoading && <div className="header-search-loading">Searching...</div>}
                    {searchResults.map((item) => {
                      const isMovie = item.media_type === 'movie' || !!item.title;
                      const href = `/${isMovie ? 'movie' : 'tv'}/${item.id}`;
                      const title = item.title ?? item.name ?? '';
                      const year = (item.release_date ?? item.first_air_date ?? '').slice(0, 4);
                      return (
                        <Link
                          key={item.id}
                          href={href}
                          className="header-search-result"
                          onClick={() => setSearchOpen(false)}
                        >
                          <Image
                            src={item.poster_path ? IMG_SMALL + item.poster_path : '/blank.png'}
                            alt={title}
                            width={32}
                            height={48}
                            className="header-search-result-poster"
                          />
                          <div className="header-search-result-info">
                            <span className="header-search-result-title">{title}</span>
                            <span className="header-search-result-meta">
                              {year && <span>{year}</span>}
                              <span className="header-search-result-type">{isMovie ? 'Movie' : 'TV'}</span>
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <button className="search header-search-btn" onClick={() => setSearchOpen(true)} aria-label="Open search">
                <Image className="search-img" priority src="/search.svg" alt="Search" width={22} height={22} />
              </button>
            )}
          </li>
          <li className="header-mood-wrap" ref={moodRef}>
            {moodOpen ? (
              <div className="header-mood-active">
                <div className="header-mood-top-row">
                  <button className="header-mood-back" onClick={() => setMoodOpen(false)} aria-label="Close mood">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                  <input
                    ref={moodInputRef}
                    className="header-mood-input"
                    type="text"
                    placeholder="Describe a vibe… e.g. slow burn thriller in the rain"
                    value={moodQuery}
                    onChange={(e) => setMoodQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleMoodSubmit();
                      if (e.key === 'Escape') setMoodOpen(false);
                    }}
                  />
                  <button
                    className="btn-primary header-mood-submit"
                    onClick={handleMoodSubmit}
                    disabled={!moodQuery.trim() || moodLoading}
                  >
                    {moodLoading ? '...' : '✨'}
                  </button>
                </div>
                {!moodQuery && (
                  <div className="header-mood-chips">
                    {MOOD_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        className="mood-preset-chip"
                        onClick={() => {
                          setMoodLoading(true);
                          setMoodOpen(false);
                          router.push(`/mood?q=${encodeURIComponent(preset.label)}`);
                        }}
                      >
                        <span className="mood-preset-emoji">{preset.emoji}</span>
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <button className="header-mood-btn" onClick={() => setMoodOpen(true)} aria-label="AI mood search" title="Discover by mood">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>
                  <path d="M20 3v4M22 5h-4M4 17v2M5 18H3"/>
                </svg>
              </button>
            )}
          </li>
          {userName ? (
            <li className="profile-icon-div">
              <div
                onClick={() => {
                  if (window.innerWidth <= 768) {
                    router.push(`/${userAt}`);
                  } else {
                    setIsDropdownOpen((prev) => !prev);
                  }
                }}
                className="profile-nav-image"
              >
                <Image
                  src={userImage}
                  alt="Profile"
                  priority
                  width={36}
                  height={36}
                />
              </div>
              <div className={isDropdownOpen ? 'profile-dropdown' : 'profile-dropdown hidden'}>
                <ul>
                  <li>
                    <Link onClick={() => setIsDropdownOpen(false)} href={`/${userAt}`}>
                      Profile
                    </Link>
                  </li>
                  <li>
                    <Link onClick={() => setIsDropdownOpen(false)} href={`/${userAt}/stats`}>
                      Stats
                    </Link>
                  </li>
                  <span />
                  <li onClick={handleSignOut}>Sign Out</li>
                </ul>
              </div>
            </li>
          ) : (
            <li className="sign-in-btn">
              <Link href="/signin">Sign In</Link>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}
