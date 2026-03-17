'use client';

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  addDoc,
} from 'firebase/firestore';
import { useState, useCallback, useEffect } from 'react';

import { db } from '@/lib/firebase/db';
import { useUserStore } from '@/store/userStore';

// --- Types ---

interface TriviaQuestion {
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
  difficulty: string;
  category: string;
}

interface ParsedQuestion {
  question: string;
  answers: string[];
  correctIndex: number;
  category: string;
}

interface DifficultyScore {
  highScore: number;
  gamesPlayed: number;
}

interface TriviaScore {
  uid: string;
  userName: string;
  scores: {
    easy: DifficultyScore;
    medium: DifficultyScore;
    hard: DifficultyScore;
  };
  totalGamesPlayed: number;
  lastPlayedAt: unknown;
}

interface LeaderboardEntry {
  uid: string;
  userName: string;
  score: number;
  difficulty: Difficulty;
  playedAt: unknown;
}

type Difficulty = 'easy' | 'medium' | 'hard';
type GameState = 'start' | 'playing' | 'feedback' | 'results';

// --- Helpers ---

function decodeHtml(html: string): string {
  const txt = document.createElement('textarea');
  txt.innerHTML = html;
  return txt.value;
}

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function parseQuestions(raw: TriviaQuestion[]): ParsedQuestion[] {
  return raw.map((q) => {
    const correct = decodeHtml(q.correct_answer);
    const answers = shuffleArray([correct, ...q.incorrect_answers.map(decodeHtml)]);
    return {
      question: decodeHtml(q.question),
      answers,
      correctIndex: answers.indexOf(correct),
      category: q.category,
    };
  });
}

function getResultMessage(score: number): string {
  if (score === 10) return 'Perfect Score!';
  if (score >= 8) return 'Film Expert!';
  if (score >= 6) return 'Not Bad!';
  if (score >= 4) return 'Keep Watching!';
  return 'Time for a Movie Marathon!';
}

async function fetchQuestions(difficulty: Difficulty): Promise<ParsedQuestion[]> {
  const [filmRes, tvRes] = await Promise.all([
    fetch(
      `https://opentdb.com/api.php?amount=5&category=11&difficulty=${difficulty}&type=multiple`,
    ),
    fetch(
      `https://opentdb.com/api.php?amount=5&category=14&difficulty=${difficulty}&type=multiple`,
    ),
  ]);
  const filmData = await filmRes.json();
  const tvData = await tvRes.json();

  const allQuestions = [
    ...(filmData.results ?? []),
    ...(tvData.results ?? []),
  ] as TriviaQuestion[];

  if (allQuestions.length === 0) {
    throw new Error('No questions available');
  }

  return parseQuestions(shuffleArray(allQuestions));
}

const DEFAULT_SCORES: TriviaScore['scores'] = {
  easy: { highScore: 0, gamesPlayed: 0 },
  medium: { highScore: 0, gamesPlayed: 0 },
  hard: { highScore: 0, gamesPlayed: 0 },
};

// --- Component ---

export default function TriviaGame() {
  const uid = useUserStore((s) => s.userID);
  const userName = useUserStore((s) => s.userName);

  const [gameState, setGameState] = useState<GameState>('start');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [questions, setQuestions] = useState<ParsedQuestion[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [scores, setScores] = useState<TriviaScore['scores'] | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [copied, setCopied] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load personal scores + leaderboard on mount
  useEffect(() => {
    if (uid) {
      const loadScores = async () => {
        try {
          const snap = await getDoc(doc(db, 'trivia_scores', uid));
          if (snap.exists()) {
            const data = snap.data() as TriviaScore;
            setScores(data.scores);
          }
        } catch {
          // ignore — score display is non-critical
        }
      };
      loadScores();
    }

    const loadLeaderboard = async () => {
      try {
        const q = query(
          collection(db, 'trivia_leaderboard'),
          orderBy('score', 'desc'),
          orderBy('difficultyWeight', 'desc'),
          limit(10),
        );
        const snap = await getDocs(q);
        const entries: LeaderboardEntry[] = snap.docs.map(
          (d) => d.data() as LeaderboardEntry,
        );
        setLeaderboard(entries);
      } catch {
        // ignore — leaderboard is non-critical
      }
    };
    loadLeaderboard();
  }, [uid]);

  const startGame = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const parsed = await fetchQuestions(difficulty);
      setQuestions(parsed);
      setCurrentQ(0);
      setScore(0);
      setSelectedAnswer(null);
      setIsNewBest(false);
      setGameState('playing');
    } catch {
      setError('Could not load questions. Try again in a moment.');
    } finally {
      setLoading(false);
    }
  }, [difficulty]);

  const handleAnswer = useCallback(
    (answerIndex: number) => {
      if (gameState !== 'playing') return;
      setSelectedAnswer(answerIndex);
      const isCorrect = answerIndex === questions[currentQ].correctIndex;
      if (isCorrect) setScore((s) => s + 1);
      setGameState('feedback');

      setTimeout(() => {
        if (currentQ + 1 < questions.length) {
          setCurrentQ((q) => q + 1);
          setSelectedAnswer(null);
          setGameState('playing');
        } else {
          // Game over — calculate final score
          const finalScore = isCorrect ? score + 1 : score;
          const prevBest = scores?.[difficulty]?.highScore ?? 0;
          const beaten = finalScore > prevBest;
          if (beaten) {
            setIsNewBest(true);
          }

          // Save to Firestore
          if (uid) {
            const saveScore = async () => {
              try {
                const ref = doc(db, 'trivia_scores', uid);
                const snap = await getDoc(ref);
                const prev = snap.exists() ? (snap.data() as TriviaScore) : null;
                const prevDiff = prev?.scores?.[difficulty] ?? {
                  highScore: 0,
                  gamesPlayed: 0,
                };
                const newScores = {
                  ...(prev?.scores ?? DEFAULT_SCORES),
                  [difficulty]: {
                    highScore: Math.max(finalScore, prevDiff.highScore),
                    gamesPlayed: prevDiff.gamesPlayed + 1,
                  },
                };
                await setDoc(ref, {
                  uid,
                  userName: userName || 'Anonymous',
                  scores: newScores,
                  totalGamesPlayed: (prev?.totalGamesPlayed ?? 0) + 1,
                  lastPlayedAt: serverTimestamp(),
                });
                setScores(newScores);

                // Add to leaderboard if score >= 7
                if (finalScore >= 7) {
                  const difficultyWeight =
                    difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1;
                  await addDoc(collection(db, 'trivia_leaderboard'), {
                    uid,
                    userName: userName || 'Anonymous',
                    score: finalScore,
                    difficulty,
                    difficultyWeight,
                    playedAt: serverTimestamp(),
                  });
                }
              } catch {
                // ignore — score save is non-critical
              }
            };
            saveScore();
          }
          setGameState('results');
        }
      }, 1500);
    },
    [gameState, questions, currentQ, score, scores, difficulty, uid, userName],
  );

  const shareResult = useCallback(async () => {
    const text = `🎬 Cineboxd Trivia: ${score}/10 (${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)})\nCan you beat my score? Play at ${window.location.origin}/discover?tab=trivia`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore — clipboard may not be available
    }
  }, [score, difficulty]);

  // --- Start Screen ---
  if (gameState === 'start') {
    return (
      <div className="trivia-container">
        <div className="trivia-start">
          <h2 className="trivia-title">Film &amp; TV Trivia</h2>
          <p className="trivia-subtitle">Test your knowledge with 10 questions</p>

          <div className="trivia-difficulty">
            <p className="trivia-label">Difficulty</p>
            <div className="trivia-chips">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  className={`genre-chip${difficulty === d ? ' active' : ''}`}
                  onClick={() => setDifficulty(d)}
                >
                  {d.charAt(0).toUpperCase() + d.slice(1)}
                  {scores?.[d]?.highScore ? (
                    <span className="trivia-chip-score">{scores[d].highScore}/10</span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>

          <button
            className="btn-primary trivia-start-btn"
            onClick={startGame}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Start Quiz'}
          </button>

          {error && <p className="trivia-error">{error}</p>}

          {leaderboard.length > 0 && (
            <div className="trivia-leaderboard">
              <p className="trivia-label">Leaderboard</p>
              <div className="trivia-leaderboard-list">
                {leaderboard.map((entry, i) => (
                  <div key={`${entry.uid}-${i}`} className="trivia-lb-row">
                    <span className="trivia-lb-rank">#{i + 1}</span>
                    <span className="trivia-lb-name">{entry.userName}</span>
                    <span className="trivia-lb-score">{entry.score}/10</span>
                    <span className={`trivia-lb-diff trivia-lb-${entry.difficulty}`}>
                      {entry.difficulty.charAt(0).toUpperCase() + entry.difficulty.slice(1)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- Results Screen ---
  if (gameState === 'results') {
    const finalScore = score;
    return (
      <div className="trivia-container">
        <div className="trivia-results">
          {isNewBest && <p className="trivia-new-best">New Best!</p>}
          <p className="trivia-score-big">
            {finalScore}
            <span className="trivia-score-total">/10</span>
          </p>
          <p className="trivia-result-msg">{getResultMessage(finalScore)}</p>
          <p className="trivia-result-diff">
            {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} Difficulty
          </p>

          <button
            className="btn-primary trivia-start-btn"
            onClick={startGame}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Play Again'}
          </button>

          <button className="btn-ghost trivia-share-btn" onClick={shareResult}>
            {copied ? 'Copied!' : 'Share Result'}
          </button>

          {!uid && <p className="trivia-sign-in-hint">Sign in to save your scores</p>}
        </div>
      </div>
    );
  }

  // --- Question Screen ---
  const q = questions[currentQ];
  if (!q) return null;

  return (
    <div className="trivia-container">
      <div className="trivia-header">
        <div className="trivia-progress-bar">
          <div
            className="trivia-progress-fill"
            style={{
              width: `${((currentQ + (gameState === 'feedback' ? 1 : 0)) / questions.length) * 100}%`,
            }}
          />
        </div>
        <div className="trivia-header-info">
          <span className="trivia-q-count">
            {currentQ + 1}/{questions.length}
          </span>
          <span className="trivia-score-count">Score: {score}</span>
        </div>
      </div>

      <div className="trivia-question">
        <p className="trivia-category">{q.category.replace('Entertainment: ', '')}</p>
        <h3 className="trivia-q-text">{q.question}</h3>
      </div>

      <div className="trivia-answers">
        {q.answers.map((answer, i) => {
          let className = 'trivia-answer glass';
          if (gameState === 'feedback') {
            if (i === q.correctIndex) className += ' correct';
            else if (i === selectedAnswer) className += ' wrong';
          }
          return (
            <button
              key={i}
              className={className}
              onClick={() => handleAnswer(i)}
              disabled={gameState === 'feedback'}
            >
              {answer}
            </button>
          );
        })}
      </div>
    </div>
  );
}
