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

const SEGMENT_COLORS = [
  '#e5191e',
  '#1e3a5f',
  '#8b2252',
  '#2d6a4f',
  '#b44900',
  '#4a1e8b',
  '#1a6b6a',
  '#8b6914',
];

export default function WheelSpinner({ movies, onResult }: WheelSpinnerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<MovieEntry | null>(null);
  const rotationRef = useRef(0);
  const animFrameRef = useRef<number>(0);

  const drawWheel = useCallback(
    (rotation: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = canvas.width;
      const center = size / 2;
      const radius = center - 4;
      const segAngle = (2 * Math.PI) / movies.length;

      ctx.clearRect(0, 0, size, size);

      // Draw segments
      movies.forEach((movie, i) => {
        const startAngle = rotation + i * segAngle;
        const endAngle = startAngle + segAngle;

        // Segment fill
        ctx.beginPath();
        ctx.moveTo(center, center);
        ctx.arc(center, center, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = SEGMENT_COLORS[i % SEGMENT_COLORS.length];
        ctx.fill();

        // Segment border
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Label
        ctx.save();
        ctx.translate(center, center);
        ctx.rotate(startAngle + segAngle / 2);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${movies.length > 4 ? 11 : 13}px sans-serif`;
        ctx.shadowColor = 'rgba(0,0,0,0.7)';
        ctx.shadowBlur = 4;
        const label = movie.title.length > 18 ? movie.title.slice(0, 18) + '...' : movie.title;
        ctx.fillText(label, radius - 12, 4);
        ctx.restore();
      });

      // Center circle
      ctx.beginPath();
      ctx.arc(center, center, 18, 0, 2 * Math.PI);
      ctx.fillStyle = '#0d0d0d';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();
    },
    [movies],
  );

  const spin = useCallback(() => {
    if (spinning) return;
    setSpinning(true);
    setWinner(null);

    const winnerIndex = Math.floor(Math.random() * movies.length);
    const segAngle = (2 * Math.PI) / movies.length;
    // Target: pointer at top (- PI/2), land in middle of winner segment
    const targetAngle =
      2 * Math.PI * (5 + Math.random() * 3) -
      (winnerIndex * segAngle + segAngle / 2) -
      Math.PI / 2;

    const startTime = performance.now();
    const duration = 4000;
    const startRotation = rotationRef.current;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out: cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const currentRotation = startRotation + (targetAngle - startRotation) * eased;

      rotationRef.current = currentRotation;
      drawWheel(currentRotation);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        setSpinning(false);
        setWinner(movies[winnerIndex]);
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  }, [spinning, movies, drawWheel]);

  // Initial draw + auto-spin
  useEffect(() => {
    drawWheel(0);
    const timer = setTimeout(spin, 600);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(animFrameRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mn-wheel-overlay">
      <h2 className="mn-wheel-title">
        {winner ? `${winner.title} wins!` : 'Breaking the tie...'}
      </h2>

      <div className="mn-wheel-container">
        <div className="mn-wheel-pointer">&#x25BC;</div>
        <canvas
          ref={canvasRef}
          width={300}
          height={300}
          className="mn-wheel-canvas"
        />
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
