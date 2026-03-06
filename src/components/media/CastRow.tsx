import Image from 'next/image';
import Link from 'next/link';
import { IMG_SMALL } from '@/lib/tmdb/client';
import type { TMDBCastMember } from '@/types/tmdb';

interface Props {
  cast: TMDBCastMember[];
}

export default function CastRow({ cast }: Props) {
  if (!cast.length) return null;

  return (
    <div className="section-div">
      <h2>Cast</h2>
      <div className="movie-list">
        {cast.slice(0, 20).map((member) => (
          <Link key={member.id} href={`/cast/${member.id}`}>
            <div className="cast-card">
              <Image
                src={member.profile_path ? IMG_SMALL + member.profile_path : '/blank.png'}
                alt={member.name}
                width={185}
                height={278}
                className="poster rounded"
              />
              <p className="cast-name">{member.name}</p>
              <p className="cast-character">{member.character}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
