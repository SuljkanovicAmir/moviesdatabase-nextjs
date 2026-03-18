import Image from 'next/image';
import Link from 'next/link';

import BioBio from '@/components/features/BioBio';
import MediaCard from '@/components/media/MediaCard';
import {
  getCastDetails,
  getCastMovies,
  getCastTVCredits,
  IMG_MEDIUM,
} from '@/lib/tmdb/client';

export default async function CastPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [person, movieCredits, tvCredits] = await Promise.all([
    getCastDetails(id).catch(() => null),
    getCastMovies(id).catch(() => ({ cast: [], crew: [] })),
    getCastTVCredits(id).catch(() => ({ cast: [], crew: [] })),
  ]);

  if (!person) return <p>Person not found.</p>;

  // Build movie list: cast + crew (directing/writing), deduplicated
  const movieSeenIds = new Set<number>();
  const movies = [
    ...movieCredits.cast.map((m) => ({
      id: m.id,
      title: m.title,
      posterPath: m.poster_path,
      role: m.character || 'Actor',
      mediaType: 'movie' as const,
    })),
    ...movieCredits.crew
      .filter((c) => c.job === 'Director' || c.job === 'Writer' || c.job === 'Screenplay')
      .map((c) => ({
        id: c.id,
        title: c.title ?? '',
        posterPath: c.poster_path,
        role: c.job,
        mediaType: 'movie' as const,
      })),
  ]
    .filter((m) => {
      if (!m.posterPath || movieSeenIds.has(m.id)) return false;
      movieSeenIds.add(m.id);
      return true;
    })
    .slice(0, 30);

  // Build TV list: cast + crew (creator/director/writer), deduplicated
  const tvSeenIds = new Set<number>();
  const tvShows = [
    ...tvCredits.cast.map((s) => ({
      id: s.id,
      title: s.name,
      posterPath: s.poster_path,
      role: s.character || 'Actor',
      mediaType: 'tv' as const,
    })),
    ...tvCredits.crew
      .filter(
        (c) =>
          c.job === 'Director' ||
          c.job === 'Writer' ||
          c.job === 'Creator' ||
          c.job === 'Executive Producer',
      )
      .map((c) => ({
        id: c.id,
        title: c.name ?? '',
        posterPath: c.poster_path,
        role: c.job,
        mediaType: 'tv' as const,
      })),
  ]
    .filter((s) => {
      if (!s.posterPath || tvSeenIds.has(s.id)) return false;
      tvSeenIds.add(s.id);
      return true;
    })
    .slice(0, 30);

  const isDirectorOrWriter =
    person.known_for_department === 'Directing' ||
    person.known_for_department === 'Writing';

  return (
    <div className="cast-page">
      <Link href="/" className="back-btn">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 12H5M12 5l-7 7 7 7" />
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

      {movies.length > 0 && (
        <div className="movie-list-div">
          <p className="section-title">{isDirectorOrWriter ? 'Filmography' : 'Movies'}</p>
          <div className="movie-list-wrapper">
            <div className="movie-list">
              {movies.map((film) => (
                <div
                  key={`movie-${film.id}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <MediaCard
                    id={film.id}
                    title={film.title}
                    posterPath={film.posterPath}
                    mediaType="movie"
                  />
                  <p className="cast-filmography-title">{film.title}</p>
                  {isDirectorOrWriter && film.role !== 'Actor' && (
                    <p className="cast-filmography-role">{film.role}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tvShows.length > 0 && (
        <div className="movie-list-div">
          <p className="section-title">TV Shows</p>
          <div className="movie-list-wrapper">
            <div className="movie-list">
              {tvShows.map((show) => (
                <div
                  key={`tv-${show.id}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <MediaCard
                    id={show.id}
                    title={show.title}
                    posterPath={show.posterPath}
                    mediaType="tv"
                  />
                  <p className="cast-filmography-title">{show.title}</p>
                  {isDirectorOrWriter && show.role !== 'Actor' && (
                    <p className="cast-filmography-role">{show.role}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
