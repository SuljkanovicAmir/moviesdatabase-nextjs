'use client';

import { useState, useCallback, useEffect, useRef } from 'react';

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

const COLORS = [
  'rgba(229, 25, 30, 0.5)',
  'rgba(255, 255, 255, 0.08)',
  'rgba(229, 25, 30, 0.3)',
  'rgba(255, 255, 255, 0.04)',
  'rgba(229, 25, 30, 0.15)',
  'rgba(255, 255, 255, 0.12)',
];

export default function WheelSpinner({ movies, onResult }: WheelSpinnerProps) {
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<MovieEntry | null>(null);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined);

  const spin = useCallback(() => {
    if (spinning) return;
    setSpinning(true);
    setWinner(null);

    const winnerIndex = Math.floor(Math.random() * movies.length);
    let speed = 60;
    let current = 0;
    let totalSteps = 0;
    const targetSteps = movies.length * (3 + Math.floor(Math.random() * 3)) + winnerIndex;

    const step = () => {
      setHighlightIndex(current % movies.length);
      totalSteps++;

      if (totalSteps >= targetSteps) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setSpinning(false);
        setWinner(movies[winnerIndex]);
        return;
      }

      // Slow down as we approach the end
      if (totalSteps > targetSteps - movies.length * 2) {
        speed = Math.min(speed + 15, 400);
        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = setInterval(step, speed);
      }

      current++;
    };

    intervalRef.current = setInterval(step, speed);
  }, [spinning, movies]);

  useEffect(() => {
    const timer = setTimeout(spin, 500);
    return () => {
      clearTimeout(timer);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mn-wheel-overlay">
      <h2 className="mn-wheel-title">
        {winner ? 'We have a winner!' : 'Breaking the tie...'}
      </h2>

      <div className="mn-slot-list">
        {movies.map((movie, i) => (
          <div
            key={movie.docId}
            className={`mn-slot-item${
              highlightIndex === i ? ' highlight' : ''
            }${winner?.docId === movie.docId ? ' winner' : ''}`}
            style={{ background: winner?.docId === movie.docId ? 'rgba(74, 222, 128, 0.15)' : COLORS[i % COLORS.length] }}
          >
            <span className="mn-slot-title">{movie.title}</span>
            {winner?.docId === movie.docId && (
              <span className="mn-slot-winner-badge">Winner!</span>
            )}
          </div>
        ))}
      </div>

      {winner && (
        <div className="mn-wheel-actions">
          <button
            className="btn-primary mn-action-btn"
            onClick={() => onResult(winner)}
          >
            Let&apos;s Watch It!
          </button>
        </div>
      )}
    </div>
  );
}
