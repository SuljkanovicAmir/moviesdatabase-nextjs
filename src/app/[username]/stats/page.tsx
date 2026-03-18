'use client';

import { useMemo, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

import { useUser } from '@/context/UserContext';
import { backfillWatchedMeta } from '@/lib/firebase/userActions';
import type { WatchedItem } from '@/types/user';

const IMG_SMALL = 'https://image.tmdb.org/t/p/w92';
const MONTH_ORDER = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseMonthKey(key: string) {
  const [mon, yr] = key.split(' ');
  const year = parseInt('20' + yr.replace("'", ''));
  const monthIdx = MONTH_ORDER.indexOf(mon);
  return year * 12 + monthIdx;
}

function formatWatchtime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function computeStats(watched: WatchedItem[]) {
  const monthCounts: Record<string, number> = {};
  const ratingDist: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const genreCounts: Record<string, number> = {};
  const decadeCounts: Record<string, number> = {};
  const directorCounts: Record<string, number> = {};
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  let ratingSum = 0;
  let ratedCount = 0;
  let totalMinutes = 0;
  const thisYear = new Date().getFullYear();
  let thisYearCount = 0;

  for (const item of watched) {
    if (item.watchedAt) {
      const date = new Date(item.watchedAt.seconds * 1000);
      const key = date.toLocaleString('default', { month: 'short', year: '2-digit' });
      monthCounts[key] = (monthCounts[key] ?? 0) + 1;
      if (date.getFullYear() === thisYear) thisYearCount++;
      dayCounts[date.getDay()]++;
    }
    if (item.rating && item.rating >= 1 && item.rating <= 5) {
      ratingDist[Math.round(item.rating)] = (ratingDist[Math.round(item.rating)] ?? 0) + 1;
      ratingSum += item.rating;
      ratedCount++;
    }
    if (item.runtime) totalMinutes += item.runtime;
    if (item.genres) for (const g of item.genres) { genreCounts[g] = (genreCounts[g] ?? 0) + 1; }
    if (item.year) {
      const decade = Math.floor(item.year / 10) * 10;
      const key = `${decade}s`;
      decadeCounts[key] = (decadeCounts[key] ?? 0) + 1;
    }
    if (item.director) {
      directorCounts[item.director] = (directorCounts[item.director] ?? 0) + 1;
    }
  }

  const byMonth = Object.entries(monthCounts)
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => parseMonthKey(a.month) - parseMonthKey(b.month))
    .slice(-12);

  const topRated = [...watched]
    .filter((w) => w.rating && w.poster)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 6);

  const maxRating = Math.max(...Object.values(ratingDist), 1);
  const ratingBars = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: ratingDist[star] ?? 0,
    pct: Math.round(((ratingDist[star] ?? 0) / maxRating) * 100),
  }));

  const topGenres = Object.entries(genreCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([genre, count]) => ({ genre, count }));
  const maxGenre = topGenres[0]?.count ?? 1;

  const byDecade = Object.entries(decadeCounts)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([decade, count]) => ({ decade, count }));

  const topDirectors = Object.entries(directorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  const byDay = dayCounts.map((count, idx) => ({ day: DAY_NAMES[idx], count }));
  const peakDayIdx = dayCounts.indexOf(Math.max(...dayCounts));
  const peakDay = dayCounts[peakDayIdx] > 0 ? DAY_NAMES[peakDayIdx] : null;
  const maxDay = Math.max(...dayCounts, 1);

  const hasEnrichedData = watched.some((w) => w.genres !== undefined);

  return {
    total: watched.length,
    thisYearCount,
    avgRating: ratedCount > 0 ? (ratingSum / ratedCount).toFixed(1) : null,
    ratedCount,
    byMonth,
    topRated,
    ratingBars,
    watchtime: totalMinutes > 0 ? formatWatchtime(totalMinutes) : null,
    topGenres,
    maxGenre,
    byDecade,
    topDirectors,
    byDay,
    peakDay,
    maxDay,
    hasEnrichedData,
  };
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill={filled ? '#e50914' : 'rgba(255,255,255,0.2)'}>
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <StarIcon key={s} filled={s <= Math.round(rating)} />
      ))}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) => {
  if (active && payload && payload.length) {
    return (
      <div className="chart-tooltip">
        <p className="chart-tooltip-label">{label}</p>
        <p className="chart-tooltip-value">{payload[0].value} {payload[0].value === 1 ? 'film' : 'films'}</p>
      </div>
    );
  }
  return null;
};

export default function StatsPage() {
  const { userWatched, userName, userID, pending } = useUser();
  const stats = useMemo(() => computeStats(userWatched), [userWatched]);

  useEffect(() => {
    if (!userID || stats.hasEnrichedData) return;
    if (userWatched.length === 0) return;
    backfillWatchedMeta(userID).catch(console.error);
  }, [userID, userWatched.length, stats.hasEnrichedData]);

  if (pending) {
    return <Loading />;
  }

  const displayName = userName ?? 'Your';

  return (
    <div className="stats-page">
      {/* Header */}
      <div className="stats-header">
        <p className="stats-header-eyebrow">Statistics</p>
        <h1 className="stats-header-title">
          <span className="stats-header-name">{displayName}&rsquo;s</span> Stats
        </h1>
      </div>

      {/* Hero stats row */}
      <div className="stats-hero-row">
        <div className="stats-hero-card stats-hero-card--primary">
          <p className="stats-hero-number">{stats.total}</p>
          <p className="stats-hero-label">Films Watched</p>
        </div>
        <div className="stats-hero-card">
          <p className="stats-hero-number">{stats.thisYearCount}</p>
          <p className="stats-hero-label">This Year</p>
        </div>
        <div className="stats-hero-card">
          <p className="stats-hero-number">{stats.avgRating ?? '—'}</p>
          <p className="stats-hero-label">Avg Rating</p>
        </div>
        <div className="stats-hero-card">
          <p className="stats-hero-number">{stats.ratedCount}</p>
          <p className="stats-hero-label">Films Rated</p>
        </div>
        {stats.watchtime && (
          <div className="stats-hero-card">
            <p className="stats-hero-number">{stats.watchtime}</p>
            <p className="stats-hero-label">Watch Time</p>
          </div>
        )}
      </div>

      {/* Chart section */}
      <div className="stats-section">
        <h2 className="stats-section-title">Activity</h2>
        <p className="stats-section-sub">Films watched per month</p>
        {stats.byMonth.length > 0 ? (
          <div className="stats-chart-wrap">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.byMonth} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <XAxis
                  dataKey="month"
                  tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11, fontFamily: 'inherit' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11, fontFamily: 'inherit' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(229,9,20,0.08)', stroke: 'none' }} />
                <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={40}>
                  {stats.byMonth.map((entry, index) => (
                    <Cell
                      key={index}
                      fill={index === stats.byMonth.length - 1 ? '#e50914' : 'rgba(229,9,20,0.45)'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="stats-empty">No watch history yet.</p>
        )}
      </div>

      {/* Genres */}
      {stats.topGenres.length > 0 && (
        <div className="stats-section">
          <h2 className="stats-section-title">Top Genres</h2>
          <p className="stats-section-sub">Your most-watched genres</p>
          <div className="stats-genres">
            {stats.topGenres.map(({ genre, count }) => (
              <div key={genre} className="stats-genre-row">
                <span className="stats-genre-name">{genre}</span>
                <div className="stats-genre-track">
                  <div
                    className="stats-genre-fill"
                    style={{ width: `${Math.round((count / stats.maxGenre) * 100)}%` }}
                  />
                </div>
                <span className="stats-genre-count">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Decades + Directors */}
      <div className="stats-bottom-row">
        {stats.byDecade.length > 0 && (
          <div className="stats-section stats-section--half">
            <h2 className="stats-section-title">By Decade</h2>
            <p className="stats-section-sub">When the films were made</p>
            <div className="stats-chart-wrap">
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={stats.byDecade} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <XAxis
                    dataKey="decade"
                    tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11, fontFamily: 'inherit' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11, fontFamily: 'inherit' }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(229,9,20,0.08)', stroke: 'none' }} />
                  <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={40} fill="rgba(229,9,20,0.55)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {stats.topDirectors.length > 0 && (
          <div className="stats-section stats-section--half">
            <h2 className="stats-section-title">Top Directors</h2>
            <p className="stats-section-sub">Most-watched filmmakers</p>
            <div className="stats-directors">
              {stats.topDirectors.map(({ name, count }, i) => (
                <div key={name} className="stats-director-row">
                  <span className="stats-director-rank">{i + 1}</span>
                  <span className="stats-director-name">{name}</span>
                  <span className="stats-director-count">{count} {count === 1 ? 'film' : 'films'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Weekly Rhythm */}
      {stats.peakDay && (
        <div className="stats-section">
          <h2 className="stats-section-title">Weekly Rhythm</h2>
          <p className="stats-section-sub">
            You watch most on <strong>{stats.peakDay}s</strong>
          </p>
          <div className="stats-weekday-bars">
            {stats.byDay.map(({ day, count }) => (
              <div key={day} className="stats-weekday-col">
                <div className="stats-weekday-track">
                  <div
                    className="stats-weekday-fill"
                    style={{ height: `${Math.round((count / stats.maxDay) * 100)}%` }}
                  />
                </div>
                <span className="stats-weekday-label">{day}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Two-column bottom */}
      <div className="stats-bottom-row">
        {/* Rating distribution */}
        {stats.ratedCount > 0 && (
          <div className="stats-section stats-section--half">
            <h2 className="stats-section-title">Ratings</h2>
            <p className="stats-section-sub">{stats.ratedCount} films rated</p>
            <div className="rating-dist">
              {stats.ratingBars.map(({ star, count, pct }) => (
                <div key={star} className="rating-dist-row">
                  <RatingStars rating={star} />
                  <div className="rating-dist-track">
                    <div className="rating-dist-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="rating-dist-count">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top rated */}
        {stats.topRated.length > 0 && (
          <div className="stats-section stats-section--half">
            <h2 className="stats-section-title">Top Rated</h2>
            <p className="stats-section-sub">Your highest-rated films</p>
            <div className="top-rated-list">
              {stats.topRated.map((item) => (
                <div key={item.id} className="top-rated-item">
                  {item.poster ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={IMG_SMALL + item.poster}
                      alt={item.title}
                      className="top-rated-poster"
                    />
                  ) : (
                    <div className="top-rated-poster top-rated-poster--empty" />
                  )}
                  <div className="top-rated-info">
                    <p className="top-rated-title">{item.title}</p>
                    {item.rating && <RatingStars rating={item.rating} />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div className="loading-div">
      <div className="spinner">
        <div className="bounce1"></div>
        <div className="bounce2"></div>
        <div></div>
      </div>
    </div>
  );
}
