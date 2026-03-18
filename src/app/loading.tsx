import { SkeletonRow, WeatherMoodSkeleton } from '@/components/shared/Skeletons';

const ROWS = [
  'Upcoming Movies',
  'Popular Movies',
  'Trending TV',
  'Top Rated Movies',
  'Top Rated TV',
  'On Air TV',
];

export default function RootLoading() {
  return (
    <>
      {/* Hero carousel skeleton */}
      <div className="skeleton skel-home-hero">
        <div className="skel-home-hero-content">
          <div className="skeleton skel-home-hero-badge" />
          <div className="skeleton skel-home-hero-title" />
          <div className="skeleton skel-home-hero-overview" />
          <div className="skeleton skel-home-hero-overview skel-home-hero-overview--short" />
          <div className="skeleton skel-home-hero-btn" />
        </div>
        <div className="skel-home-hero-dots">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="skeleton skel-home-hero-dot" />
          ))}
        </div>
      </div>

      {/* Main content rows */}
      <div className="main-div">
        <SkeletonRow title={ROWS[0]} />
        <WeatherMoodSkeleton />
        {ROWS.slice(1).map((title) => (
          <SkeletonRow key={title} title={title} />
        ))}
      </div>
    </>
  );
}
