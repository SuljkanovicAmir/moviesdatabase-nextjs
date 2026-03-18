const SKELETON_COUNT = 8;

/* ── Existing generic skeletons ──────────────────────────────── */

export const SkeletonRow = ({ title }: { title: string }) => (
  <div className="movie-list-div">
    <p className="section-title">{title}</p>
    <div className="movie-list-wrapper">
      <div className="movie-list">
        {Array.from({ length: SKELETON_COUNT }, (_, i) => (
          <div key={i} className="skeleton skeleton-card" />
        ))}
      </div>
    </div>
  </div>
);

export const SkeletonGrid = ({ count = 12 }: { count?: number }) => (
  <div className="media-filtered-grid">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="skeleton skeleton-card-grid" />
    ))}
  </div>
);

/* ── Detail page (movie / tv) ────────────────────────────────── */

export function DetailPageSkeleton() {
  return (
    <div className="detail-page">
      <div className="skeleton skeleton-hero" />
      <div className="detail-body">
        <div className="detail-poster">
          <div className="skeleton skeleton-poster-detail" />
        </div>
        <div className="detail-info">
          <div className="skeleton skeleton-text skeleton-text--wide" style={{ height: 28 }} />
          <div className="skel-meta-row">
            <div className="skeleton skeleton-text" style={{ width: 60 }} />
            <div className="skeleton skeleton-text" style={{ width: 40 }} />
            <div className="skeleton skeleton-text" style={{ width: 50 }} />
            <div className="skeleton skeleton-text" style={{ width: 70 }} />
          </div>
          <div className="skel-action-row">
            <div className="skeleton skel-btn" />
            <div className="skeleton skel-btn" />
          </div>
          <div className="skeleton skeleton-text skeleton-text--wide" />
          <div className="skeleton skeleton-text skeleton-text--wide" />
          <div className="skeleton skeleton-text skeleton-text--mid" />
          {/* Scores panel */}
          <div className="skel-scores-row">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="skeleton skel-score-card" />
            ))}
          </div>
          {/* Watch providers */}
          <div className="skel-providers-row">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="skeleton skel-provider-chip" />
            ))}
          </div>
        </div>
      </div>
      {/* Tabs area */}
      <DetailTabsSkeleton />
    </div>
  );
}

/* ── Detail tabs ─────────────────────────────────────────────── */

export function DetailTabsSkeleton() {
  return (
    <div className="skel-detail-tabs">
      {/* Cast preview */}
      <div className="skel-cast-row">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="skel-cast-item">
            <div className="skeleton skel-cast-avatar" />
            <div className="skeleton skeleton-text" style={{ width: 60 }} />
          </div>
        ))}
      </div>
      {/* Tab bar */}
      <div className="skel-tabs-bar">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="skeleton skel-tab-btn" />
        ))}
      </div>
      {/* Tab content — similar titles */}
      <SkeletonRow title="" />
    </div>
  );
}

/* ── Cast / person page ──────────────────────────────────────── */

export function CastPageSkeleton() {
  return (
    <div className="cast-page">
      <div className="cast-page-hero">
        <div className="skeleton skel-cast-photo" />
        <div className="skeleton skeleton-text" style={{ width: 200, height: 24 }} />
        <div className="skeleton skeleton-text" style={{ width: 120 }} />
        <div className="cast-page-details">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="cast-detail-item">
              <div className="skeleton skeleton-text skeleton-text--short" />
              <div className="skeleton skeleton-text skeleton-text--mid" />
            </div>
          ))}
        </div>
      </div>
      {/* Bio */}
      <div style={{ padding: '0 var(--page-gutter)' }}>
        <div className="skeleton skeleton-text skeleton-text--wide" />
        <div className="skeleton skeleton-text skeleton-text--wide" />
        <div className="skeleton skeleton-text skeleton-text--mid" />
      </div>
      {/* Known for row */}
      <SkeletonRow title="Known For" />
      {/* Filmography */}
      <div className="skel-filmography">
        <div className="skeleton skeleton-text" style={{ width: 140, height: 20 }} />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="skel-filmography-item">
            <div className="skeleton skel-filmography-poster" />
            <div className="skel-filmography-info">
              <div className="skeleton skeleton-text skeleton-text--mid" />
              <div className="skeleton skeleton-text skeleton-text--short" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Feed page ───────────────────────────────────────────────── */

export function FeedSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="feed-page">
      <div className="skeleton skeleton-text" style={{ width: 200, height: 28 }} />
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skel-feed-item">
          <div className="skeleton skel-feed-poster" />
          <div className="skel-feed-content">
            <div className="skeleton skeleton-text skeleton-text--wide" />
            <div className="skeleton skeleton-text skeleton-text--mid" />
            <div className="skeleton skeleton-text skeleton-text--short" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Profile page ────────────────────────────────────────────── */

export function ProfileSkeleton() {
  return (
    <div className="profile-page">
      {/* Cover */}
      <div className="skeleton skel-profile-cover" />
      {/* Header */}
      <div className="skel-profile-header">
        <div className="skeleton skel-profile-avatar" />
        <div className="skel-profile-name-block">
          <div className="skeleton skeleton-text" style={{ width: 160, height: 24 }} />
          <div className="skeleton skeleton-text" style={{ width: 100 }} />
          <div className="skeleton skeleton-text skeleton-text--wide" />
          <div className="skel-profile-stats">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="skeleton skel-profile-stat" />
            ))}
          </div>
        </div>
      </div>
      {/* Tabs */}
      <div className="skel-profile-tabs">
        <div className="skeleton skel-tab-btn" />
        <div className="skeleton skel-tab-btn" />
      </div>
      {/* Poster grid */}
      <SkeletonGrid count={12} />
    </div>
  );
}

/* ── Stats page ──────────────────────────────────────────────── */

export function StatsPageSkeleton() {
  return (
    <div className="stats-page">
      <div className="skeleton skeleton-text" style={{ width: 180, height: 28 }} />
      {/* Hero stat cards */}
      <div className="skel-stats-hero-row">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="skeleton skel-stats-hero-card" />
        ))}
      </div>
      {/* Activity chart */}
      <div className="skel-stats-section">
        <div className="skeleton skeleton-text" style={{ width: 120, height: 20 }} />
        <div className="skeleton skel-chart" />
      </div>
      {/* Genres */}
      <div className="skel-stats-section">
        <div className="skeleton skeleton-text" style={{ width: 100, height: 20 }} />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="skel-genre-row">
            <div className="skeleton skeleton-text" style={{ width: 80 }} />
            <div className="skeleton skel-genre-bar" />
          </div>
        ))}
      </div>
      {/* Bottom row */}
      <div className="skel-stats-bottom">
        <div className="skel-stats-half">
          <div className="skeleton skeleton-text" style={{ width: 100, height: 20 }} />
          <div className="skeleton skel-chart" style={{ height: 160 }} />
        </div>
        <div className="skel-stats-half">
          <div className="skeleton skeleton-text" style={{ width: 120, height: 20 }} />
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="skel-genre-row">
              <div className="skeleton skeleton-text" style={{ width: 20 }} />
              <div className="skeleton skel-genre-bar" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Explore hub / news tab ──────────────────────────────────── */

export function NewsTabSkeleton() {
  return (
    <div className="skel-news">
      {/* Filter chips */}
      <div className="skel-chip-row">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="skeleton skel-chip" />
        ))}
      </div>
      {/* Featured row */}
      <div className="skel-news-featured">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="skeleton skel-news-featured-card" />
        ))}
      </div>
      {/* News grid */}
      <div className="skel-news-grid">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skel-news-card">
            <div className="skeleton skel-news-img" />
            <div className="skel-news-body">
              <div className="skeleton skeleton-text skeleton-text--short" />
              <div className="skeleton skeleton-text skeleton-text--wide" style={{ height: 18 }} />
              <div className="skeleton skeleton-text skeleton-text--mid" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Discover filters + grid ─────────────────────────────────── */

export function DiscoverSkeleton() {
  return (
    <div className="discover-layout">
      <aside className="skel-discover-sidebar">
        {/* Type toggle */}
        <div className="skeleton skel-discover-toggle" />
        {/* Genre chips */}
        <div className="skel-chip-row skel-chip-row--wrap">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="skeleton skel-chip" />
          ))}
        </div>
        {/* Decades */}
        <div className="skel-chip-row skel-chip-row--wrap">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="skeleton skel-chip skel-chip--sm" />
          ))}
        </div>
      </aside>
      <div className="discover-results">
        <SkeletonGrid count={12} />
      </div>
    </div>
  );
}

/* ── Episode tracker ─────────────────────────────────────────── */

export function EpisodeTrackerSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="skel-episode-tracker">
      <div className="skeleton skeleton-text" style={{ width: 100, height: 20 }} />
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skel-season-card">
          <div className="skel-season-header">
            <div className="skeleton skel-season-check" />
            <div className="skeleton skeleton-text" style={{ width: 100 }} />
            <div className="skeleton skeleton-text" style={{ width: 50 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Weather mood spotlight ──────────────────────────────────── */

export function WeatherMoodSkeleton() {
  return (
    <div className="skel-weather">
      <div className="skeleton skel-weather-badge" />
      <div className="skeleton skel-weather-card" />
    </div>
  );
}

/* ── Collection tracker ──────────────────────────────────────── */

export function CollectionSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="collection-tracker">
      <div className="collection-header">
        <div className="skeleton skeleton-text" style={{ width: 180 }} />
        <div className="skeleton skeleton-text" style={{ width: 90 }} />
      </div>
      <div className="collection-row">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="skel-collection-item">
            <div className="skeleton skel-collection-poster" />
            <div className="skeleton skeleton-text" style={{ width: 70 }} />
            <div className="skeleton skeleton-text" style={{ width: 40 }} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Mood results page ───────────────────────────────────────── */

export function MoodResultsSkeleton() {
  return (
    <div className="mood-page">
      <div className="mood-page-hero">
        <div className="skeleton skeleton-text" style={{ width: 120 }} />
        <div className="skeleton skeleton-text" style={{ width: '60%', height: 32 }} />
        <div className="skeleton skel-chip" style={{ width: 100 }} />
      </div>
      <SkeletonGrid count={12} />
    </div>
  );
}

/* ── Movies / TV listing page ────────────────────────────────── */

export function ListingPageSkeleton() {
  return (
    <div className="listing-page">
      {/* Genre chips */}
      <div className="genre-chips-wrap">
        <div className="skel-chip-row">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="skeleton skel-chip" />
          ))}
        </div>
      </div>
      {/* Rows */}
      <SkeletonRow title="" />
      <SkeletonRow title="" />
      <SkeletonRow title="" />
      <SkeletonRow title="" />
    </div>
  );
}

/* ── Scores panel ────────────────────────────────────────────── */

export function ScoresSkeleton() {
  return (
    <div className="skel-scores-row">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="skeleton skel-score-card" />
      ))}
    </div>
  );
}
