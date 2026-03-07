'use client';

import { useUser } from '@/context/UserContext';
import { useMemo } from 'react';
import type { WatchedItem } from '@/types/user';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

function computeStats(watched: WatchedItem[]) {
  const monthCounts: Record<string, number> = {};

  watched.forEach((item) => {
    if (!item.watchedAt) return;
    const date = new Date(item.watchedAt.seconds * 1000);
    const key = date.toLocaleString('default', { month: 'short', year: '2-digit' });
    monthCounts[key] = (monthCounts[key] ?? 0) + 1;
  });

  const MONTH_ORDER = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const byMonth = Object.entries(monthCounts)
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => {
      // Keys are like "Jan '25", "Feb '25"
      const parseMonth = (key: string) => {
        const [mon, yr] = key.split(' ');
        const year = parseInt('20' + yr.replace("'", ''));
        const monthIdx = MONTH_ORDER.indexOf(mon);
        return year * 12 + monthIdx;
      };
      return parseMonth(a.month) - parseMonth(b.month);
    })
    .slice(-12);

  return {
    total: watched.length,
    byMonth,
  };
}

export default function StatsPage() {
  const { userWatched, userName, pending } = useUser();

  const stats = useMemo(() => computeStats(userWatched), [userWatched]);

  if (pending) {
    return <p>Loading...</p>;
  }

  return (
    <div className="stats-container">
      <h1 className="stats-title">{userName ? `${userName}'s Stats` : 'Your Stats'}</h1>

      <div className="stats-summary">
        <div className="stats-card">
          <p className="stats-number">{stats.total}</p>
          <p className="stats-label">Films Watched</p>
        </div>
      </div>

      <div className="stats-chart-section">
        <h2>Films per Month</h2>
        {stats.byMonth.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stats.byMonth} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <XAxis dataKey="month" tick={{ fill: '#aaa', fontSize: 12 }} />
              <YAxis tick={{ fill: '#aaa', fontSize: 12 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{ background: '#1a1a1a', border: 'none', borderRadius: 8 }}
                labelStyle={{ color: '#fff' }}
              />
              <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p>No watch history to display yet.</p>
        )}
      </div>
    </div>
  );
}
