'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { useUser } from '@/context/UserContext';
import { getSeasonDetails, IMG_SMALL } from '@/lib/tmdb/client';
import {
  markEpisodeWatched,
  unmarkEpisodeWatched,
  getWatchedEpisodesForShow,
} from '@/lib/firebase/userActions';
import type { TMDBEpisode } from '@/types/tmdb';

interface SeasonMeta {
  season_number: number;
  name: string;
  episode_count: number;
}

interface Props {
  showId: string;
  seasons: SeasonMeta[];
}

const key = (s: number, e: number) => `${s}-${e}`;

export default function EpisodeTracker({ showId, seasons }: Props) {
  const { currentUser, userID } = useUser();
  const [watched, setWatched] = useState<Set<string>>(new Set());
  const [openSeason, setOpenSeason] = useState<number | null>(null);
  const [episodes, setEpisodes] = useState<Record<number, TMDBEpisode[]>>({});
  const [loading, setLoading] = useState<number | null>(null);

  useEffect(() => {
    if (!currentUser || !userID) return;
    getWatchedEpisodesForShow(userID, showId).then((list) => {
      setWatched(new Set(list.map((e) => key(e.seasonNumber, e.episodeNumber))));
    });
  }, [currentUser, userID, showId]);

  const toggleSeason = useCallback(
    async (seasonNum: number) => {
      if (openSeason === seasonNum) {
        setOpenSeason(null);
        return;
      }
      setOpenSeason(seasonNum);
      if (episodes[seasonNum]) return;
      setLoading(seasonNum);
      try {
        const data = await getSeasonDetails(showId, seasonNum);
        setEpisodes((prev) => ({ ...prev, [seasonNum]: data.episodes }));
      } finally {
        setLoading(null);
      }
    },
    [openSeason, episodes, showId]
  );

  const toggleEpisode = useCallback(
    async (seasonNum: number, episodeNum: number) => {
      if (!userID) return;
      const k = key(seasonNum, episodeNum);
      const isWatched = watched.has(k);

      setWatched((prev) => {
        const next = new Set(prev);
        if (isWatched) { next.delete(k); } else { next.add(k); }
        return next;
      });

      const episodeKey = {
        userID,
        showID: showId,
        seasonNumber: seasonNum,
        episodeNumber: episodeNum,
      };

      if (isWatched) {
        await unmarkEpisodeWatched(episodeKey);
      } else {
        await markEpisodeWatched(episodeKey);
      }
    },
    [userID, showId, watched]
  );

  const markAllInSeason = useCallback(
    async (seasonNum: number) => {
      if (!userID) return;
      const eps = episodes[seasonNum];
      if (!eps) return;
      const allWatched = eps.every((e) => watched.has(key(seasonNum, e.episode_number)));

      const updates = eps.map((e) => {
        const isCurrentlyWatched = watched.has(key(seasonNum, e.episode_number));
        const episodeKey = {
          userID,
          showID: showId,
          seasonNumber: seasonNum,
          episodeNumber: e.episode_number,
        };
        if (allWatched && isCurrentlyWatched) return unmarkEpisodeWatched(episodeKey);
        if (!allWatched && !isCurrentlyWatched) return markEpisodeWatched(episodeKey);
        return Promise.resolve();
      });

      setWatched((prev) => {
        const next = new Set(prev);
        eps.forEach((e) => {
          const k = key(seasonNum, e.episode_number);
          if (allWatched) { next.delete(k); } else { next.add(k); }
        });
        return next;
      });

      await Promise.all(updates);
    },
    [userID, showId, watched, episodes]
  );

  const seasonWatchedCount = (s: SeasonMeta) => {
    let count = 0;
    for (let i = 1; i <= s.episode_count; i++) {
      if (watched.has(key(s.season_number, i))) count++;
    }
    return count;
  };

  const validSeasons = seasons.filter((s) => s.season_number > 0);

  if (!currentUser) return null;

  return (
    <div>
      <p className="section-heading">Episodes</p>
      <div className="season-list">
        {validSeasons.map((s) => {
          const watchedCount = seasonWatchedCount(s);
          const isDone = watchedCount === s.episode_count && s.episode_count > 0;
          const isOpen = openSeason === s.season_number;
          const eps = episodes[s.season_number];
          const allWatched = eps?.every((e) => watched.has(key(s.season_number, e.episode_number)));

          return (
            <div key={s.season_number} className="season-card">
              <div className="season-header" onClick={() => toggleSeason(s.season_number)}>
                <div className={`season-check${isDone ? ' done' : ''}`}>
                  {isDone && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  )}
                </div>
                <span className="season-title">{s.name}</span>
                <span className="season-progress">
                  {watchedCount} / {s.episode_count}
                </span>
                <svg
                  className={`season-chevron${isOpen ? ' open' : ''}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>

              {isOpen && (
                <>
                  {loading === s.season_number ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      Loading episodes…
                    </div>
                  ) : eps ? (
                    <>
                      <button
                        className="mark-all-btn"
                        onClick={() => markAllInSeason(s.season_number)}
                      >
                        {allWatched ? 'Unmark all' : 'Mark all watched'}
                      </button>
                      <div className="episode-list">
                        {eps.map((ep) => {
                          const isWatched = watched.has(key(s.season_number, ep.episode_number));
                          return (
                            <div key={ep.episode_number} className="episode-row">
                              {ep.still_path ? (
                                <Image
                                  src={IMG_SMALL + ep.still_path}
                                  alt={ep.name}
                                  width={80}
                                  height={45}
                                  className="episode-still"
                                />
                              ) : (
                                <div className="episode-still-placeholder" />
                              )}
                              <div className="episode-info">
                                <div className="episode-num">E{ep.episode_number}</div>
                                <div className="episode-name">{ep.name}</div>
                              </div>
                              <input
                                type="checkbox"
                                className="episode-cb"
                                checked={isWatched}
                                onChange={() => toggleEpisode(s.season_number, ep.episode_number)}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : null}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
