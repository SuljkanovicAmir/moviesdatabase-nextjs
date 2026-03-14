import { IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBWatchProviders } from '@/types/tmdb';

interface Props {
  providers: TMDBWatchProviders | null;
}

export default function WatchProviders({ providers }: Props) {
  if (!providers || (!providers.flatrate?.length && !providers.rent?.length && !providers.buy?.length)) {
    return null;
  }

  const streaming = providers.flatrate ?? [];
  const rent = providers.rent ?? [];

  return (
    <div className="watch-providers">
      {streaming.length > 0 && (
        <div className="wp-group">
          <span className="wp-label">Stream</span>
          <div className="wp-logos">
            {streaming.slice(0, 6).map((p) => (
              <a
                key={p.provider_id}
                href={providers.link}
                target="_blank"
                rel="noopener noreferrer"
                title={p.provider_name}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={IMG_SMALL + p.logo_path}
                  alt={p.provider_name}
                  className="wp-logo"
                  width={40}
                  height={40}
                />
              </a>
            ))}
          </div>
        </div>
      )}
      {rent.length > 0 && (
        <div className="wp-group">
          <span className="wp-label">Rent / Buy</span>
          <div className="wp-logos">
            {rent.slice(0, 4).map((p) => (
              <a
                key={p.provider_id}
                href={providers.link}
                target="_blank"
                rel="noopener noreferrer"
                title={p.provider_name}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={IMG_SMALL + p.logo_path}
                  alt={p.provider_name}
                  className="wp-logo wp-logo--dim"
                  width={40}
                  height={40}
                />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
