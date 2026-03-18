'use client';

import { useState, useCallback, useEffect } from 'react';

interface MovieEntry {
  docId: string;
  id: number;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  year: string;
  addedBy: string;
  votes: string[];
}

interface WheelSpinnerProps {
  movies: MovieEntry[];
  onResult: (winner: MovieEntry) => void;
}

export default function WheelSpinner({ movies, onResult }: WheelSpinnerProps) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [winner, setWinner] = useState<MovieEntry | null>(null);

  const spin = useCallback(() => {
    if (spinning) return;
    setSpinning(true);
    setWinner(null);

    // Pick random winner
    const winnerIndex = Math.floor(Math.random() * movies.length);
    const segmentAngle = 360 / movies.length;
    // Spin 5-8 full rotations + land on winner segment
    const fullSpins = (5 + Math.floor(Math.random() * 3)) * 360;
    const targetAngle = fullSpins + (360 - winnerIndex * segmentAngle - segmentAngle / 2);

    setRotation(targetAngle);

    setTimeout(() => {
      setSpinning(false);
      setWinner(movies[winnerIndex]);
    }, 4000);
  }, [spinning, movies]);

  // Auto-spin on mount
  useEffect(() => {
    const timer = setTimeout(spin, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const segmentAngle = 360 / movies.length;

  return (
    <div className="mn-wheel-overlay">
      <h2 className="mn-wheel-title">
        {winner ? `${winner.title} wins!` : 'Breaking the tie...'}
      </h2>

      <div className="mn-wheel-container">
        <div className="mn-wheel-pointer">&#x25BC;</div>
        <div
          className="mn-wheel"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? 'transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)' : 'none',
          }}
        >
          {movies.map((movie, i) => (
            <div
              key={movie.docId}
              className={`mn-wheel-segment${winner?.docId === movie.docId ? ' winner' : ''}`}
              style={{
                transform: `rotate(${i * segmentAngle}deg) skewY(-${90 - segmentAngle}deg)`,
              }}
            >
              <span
                className="mn-wheel-label"
                style={{
                  transform: `skewY(${90 - segmentAngle}deg) rotate(${segmentAngle / 2}deg)`,
                }}
              >
                {movie.title.length > 15 ? movie.title.slice(0, 15) + '...' : movie.title}
              </span>
            </div>
          ))}
        </div>
      </div>

      {winner && (
        <button
          className="btn-primary mn-action-btn"
          onClick={() => onResult(winner)}
        >
          Let&apos;s Watch It!
        </button>
      )}
    </div>
  );
}
