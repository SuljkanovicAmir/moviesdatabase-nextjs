import type { OmdbData } from '@/lib/omdb/client';

function formatMoney(num: number): string {
  if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(1)}B`;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(0)}M`;
  if (num >= 1_000) return `$${(num / 1_000).toFixed(0)}K`;
  return `$${num}`;
}

function formatBoxOffice(raw: string): string {
  const num = parseInt(raw.replace(/[$,]/g, ''), 10);
  if (isNaN(num)) return raw;
  if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(1)}B`;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  return raw;
}

function formatVotes(raw: string): string {
  const num = parseInt(raw.replace(/,/g, ''), 10);
  if (isNaN(num)) return '';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M votes`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}K votes`;
  return `${num} votes`;
}

function rtClass(value: string): string {
  return parseInt(value, 10) >= 60 ? 'score-fresh' : 'score-rotten';
}

function metaClass(value: string): string {
  const n = parseInt(value, 10);
  if (n >= 61) return 'score-fresh';
  if (n >= 40) return 'score-mixed';
  return 'score-rotten';
}

function metaLabel(value: string): string {
  const n = parseInt(value, 10);
  if (n >= 61) return 'Favorable';
  if (n >= 40) return 'Mixed';
  return 'Negative';
}

interface ScoresPanelProps {
  data: OmdbData | null;
  budget?: number;
  revenue?: number;
}

export default function ScoresPanel({ data, budget, revenue }: ScoresPanelProps) {
  if (!data) return null;

  const rt = data.Ratings.find((r) => r.Source === 'Rotten Tomatoes');
  const hasImdb = data.imdbRating && data.imdbRating !== 'N/A';
  const hasMeta = data.Metascore && data.Metascore !== 'N/A';
  const hasRt = !!rt && rt.Value !== 'N/A';
  const hasBoxOffice = data.BoxOffice && data.BoxOffice !== 'N/A';
  const hasAwards = data.Awards && data.Awards !== 'N/A' && !data.Awards.startsWith('N/A');
  const hasBudget = budget && budget > 0;
  const hasRevenue = revenue && revenue > 0;

  if (!hasImdb && !hasMeta && !hasRt) return null;

  return (
    <div className="detail-subsection">
      <p className="detail-subsection-label">Ratings</p>
      <div className="scores-row">
        {hasImdb && (
          <div className="score-card score-imdb">
            <span className="score-source">IMDb</span>
            <span className="score-value">
              {data.imdbRating}
              <span className="score-denom">/10</span>
            </span>
            {data.imdbVotes !== 'N/A' && (
              <span className="score-votes">{formatVotes(data.imdbVotes)}</span>
            )}
          </div>
        )}
        {hasRt && (
          <div className={`score-card ${rtClass(rt!.Value)}`}>
            <span className="score-source">Rotten Tomatoes</span>
            <span className="score-value">{rt!.Value}</span>
            <span className="score-votes">
              {parseInt(rt!.Value, 10) >= 60 ? 'Fresh' : 'Rotten'}
            </span>
          </div>
        )}
        {hasMeta && (
          <div className={`score-card ${metaClass(data.Metascore)}`}>
            <span className="score-source">Metacritic</span>
            <span className="score-value">
              {data.Metascore}
              <span className="score-denom">/100</span>
            </span>
            <span className="score-votes">{metaLabel(data.Metascore)}</span>
          </div>
        )}
      </div>

      {(hasBoxOffice || hasAwards || hasBudget || hasRevenue) && (
        <div className="scores-meta">
          {hasBudget && (
            <span className="scores-meta-item">
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
              Budget: <strong>{formatMoney(budget!)}</strong>
            </span>
          )}
          {hasRevenue && (
            <span className="scores-meta-item">
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                <polyline points="17 6 23 6 23 12" />
              </svg>
              Revenue: <strong>{formatMoney(revenue!)}</strong>
              {hasBudget && revenue! > budget! && (
                <span className="score-roi"> ({(revenue! / budget!).toFixed(1)}x ROI)</span>
              )}
            </span>
          )}
          {hasBoxOffice && (
            <span className="scores-meta-item">
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
              US Box Office: <strong>{formatBoxOffice(data.BoxOffice)}</strong>
            </span>
          )}
          {hasAwards && (
            <span className="scores-meta-item">
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="8" r="6" />
                <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
              </svg>
              <strong>{data.Awards}</strong>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
