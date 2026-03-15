import Image from 'next/image';
import Link from 'next/link';

import BioBio from '@/components/features/BioBio';
import MediaCard from '@/components/media/MediaCard';
import { getCastDetails, getCastMovies, IMG_MEDIUM } from '@/lib/tmdb/client';

export default async function CastPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [person, credits] = await Promise.all([
    getCastDetails(id).catch(() => null),
    getCastMovies(id).catch(() => ({ cast: [] })),
  ]);

  if (!person) return <p>Person not found.</p>;

  const films = credits.cast
    .filter((m) => m.poster_path)
    .slice(0, 24);

  return (
    <div className="cast-page">
      <Link href="/" className="back-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M12 5l-7 7 7 7"/>
        </svg>
        Back
      </Link>

      <div className="cast-header">
        <Image
          src={person.profile_path ? IMG_MEDIUM + person.profile_path : '/blank.png'}
          alt={person.name}
          width={180}
          height={180}
          className="cast-photo"
          priority
        />
        <div className="cast-bio">
          <h1>{person.name}</h1>
          <p className="cast-dept">{person.known_for_department}</p>
          {person.biography && <BioBio text={person.biography} />}
        </div>
      </div>

      {films.length > 0 && (
        <div className="movie-list-div">
          <p className="section-title">Filmography</p>
          <div className="movie-list-wrapper">
            <div className="movie-list">
              {films.map((film) => (
                <div key={film.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                  <MediaCard
                    id={film.id}
                    title={film.title}
                    posterPath={film.poster_path}
                    mediaType="movie"
                  />
                  <p className="cast-filmography-title">{film.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
