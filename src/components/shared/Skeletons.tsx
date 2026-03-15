const SKELETON_COUNT = 8;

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
