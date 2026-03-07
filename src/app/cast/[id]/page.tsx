import Image from 'next/image';
import Link from 'next/link';
import { getCastDetails, getCastMovies, IMG_MEDIUM } from '@/lib/tmdb/client';
import MediaCard from '@/components/media/MediaCard';

export default async function CastPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [person, credits] = await Promise.all([
    getCastDetails(id).catch(() => null),
    getCastMovies(id).catch(() => ({ cast: [] })),
  ]);

  if (!person) return <p>Person not found.</p>;

  // Sort filmography by popularity/vote, deduplicate
  const films = credits.cast
    .filter((m) => m.poster_path)
    .slice(0, 24);

  return (
    <div className="cast-detail-container">
      <div className="cast-header">
        <Image
          src={person.profile_path ? IMG_MEDIUM + person.profile_path : '/blank.png'}
          alt={person.name}
          width={200}
          height={300}
          className="cast-profile-img rounded"
          priority
        />
        <div className="cast-info">
          <h1>{person.name}</h1>
          <p className="cast-department">{person.known_for_department}</p>
          {person.biography && (
            <p className="cast-bio">{person.biography.slice(0, 600)}{person.biography.length > 600 ? '...' : ''}</p>
          )}
        </div>
      </div>

      {films.length > 0 && (
        <div className="section-div">
          <h2>Filmography</h2>
          <div className="movie-list">
            {films.map((film) => (
              <MediaCard
                key={film.id}
                id={film.id}
                title={film.title}
                posterPath={film.poster_path}
                mediaType="movie"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
