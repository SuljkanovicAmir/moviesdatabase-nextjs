# Trivia Game Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a 10-question film & TV trivia quiz game to the Explore hub's "Trivia" tab (replacing disabled "Upcoming"), with optional Firestore score saving for logged-in users.

**Architecture:** Single client component `TriviaGame.tsx` handles all game state (start → questions → results). Fetches from Open Trivia DB (free, no key). Firestore writes for score persistence. Integrates into ExploreHub via tab replacement.

**Tech Stack:** React 19, Open Trivia DB API, Firebase Firestore, Zustand (for user state)

---

## Task 1: Update ExploreHub Tabs

Replace the disabled "Upcoming" tab with an active "Trivia" tab and render the TriviaGame component.

**Files:**
- Modify: `src/app/discover/ExploreHub.tsx`

**Step 1: Update TABS array and TabId type**

In `src/app/discover/ExploreHub.tsx`, find:

```typescript
const TABS: readonly { id: string; label: string; disabled?: boolean }[] = [
  { id: 'news', label: 'News' },
  { id: 'discover', label: 'Discover' },
  { id: 'upcoming', label: 'Upcoming', disabled: true },
];

type TabId = 'news' | 'discover' | 'upcoming';
```

Replace with:

```typescript
const TABS: readonly { id: string; label: string }[] = [
  { id: 'news', label: 'News' },
  { id: 'discover', label: 'Discover' },
  { id: 'trivia', label: 'Trivia' },
];

type TabId = 'news' | 'discover' | 'trivia';
```

**Step 2: Add TriviaGame import and render**

Add import at top of file (after the DiscoverClient import):

```typescript
import TriviaGame from './TriviaGame';
```

Find at bottom of the component (before the closing `</div>` of `.explore-hub`):

```tsx
      {activeTab === 'discover' && <DiscoverClient />}
    </div>
```

Replace with:

```tsx
      {activeTab === 'discover' && <DiscoverClient />}

      {activeTab === 'trivia' && <TriviaGame />}
    </div>
```

**Step 3: Remove disabled logic from tab buttons**

Find:

```tsx
            className={`explore-tab${activeTab === tab.id ? ' active' : ''}${tab.disabled ? ' disabled' : ''}`}
            onClick={() => !tab.disabled && handleTabChange(tab.id as TabId)}
            disabled={tab.disabled}
            title={tab.disabled ? 'Coming soon' : undefined}
```

Replace with:

```tsx
            className={`explore-tab${activeTab === tab.id ? ' active' : ''}`}
            onClick={() => handleTabChange(tab.id as TabId)}
```

**Step 4: Verify (will fail — TriviaGame doesn't exist yet)**

This step is intentionally deferred to after Task 2.

---

## Task 2: Create TriviaGame Component

The core trivia game — start screen, questions, answer feedback, results. All in one client component.

**Files:**
- Create: `src/app/discover/TriviaGame.tsx`

**Step 1: Create the full TriviaGame component**

Create `src/app/discover/TriviaGame.tsx`:

```tsx
'use client';

import { useState, useCallback, useEffect } from 'react';

import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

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

interface TriviaScore {
  uid: string;
  highScore: number;
  lastScore: number;
  gamesPlayed: number;
  lastPlayedAt: unknown;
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
    const answers = shuffleArray([
      correct,
      ...q.incorrect_answers.map(decodeHtml),
    ]);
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
    fetch(`https://opentdb.com/api.php?amount=5&category=11&difficulty=${difficulty}&type=multiple`),
    fetch(`https://opentdb.com/api.php?amount=5&category=14&difficulty=${difficulty}&type=multiple`),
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

// --- Component ---

export default function TriviaGame() {
  const uid = useUserStore((s) => s.userID);

  const [gameState, setGameState] = useState<GameState>('start');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [questions, setQuestions] = useState<ParsedQuestion[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [highScore, setHighScore] = useState<number | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load high score on mount
  useEffect(() => {
    if (!uid) return;
    getDoc(doc(db, 'trivia_scores', uid)).then((snap) => {
      if (snap.exists()) {
        setHighScore((snap.data() as TriviaScore).highScore);
      }
    }).catch(() => {});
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

  const handleAnswer = useCallback((answerIndex: number) => {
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
        const beaten = highScore === null || finalScore > highScore;
        if (beaten) {
          setHighScore(finalScore);
          setIsNewBest(true);
        }
        // Save to Firestore
        if (uid) {
          const ref = doc(db, 'trivia_scores', uid);
          getDoc(ref).then((snap) => {
            const prev = snap.exists() ? (snap.data() as TriviaScore) : null;
            setDoc(ref, {
              uid,
              highScore: Math.max(finalScore, prev?.highScore ?? 0),
              lastScore: finalScore,
              gamesPlayed: (prev?.gamesPlayed ?? 0) + 1,
              lastPlayedAt: serverTimestamp(),
            }).catch(() => {});
          }).catch(() => {});
        }
        setGameState('results');
      }
    }, 1500);
  }, [gameState, questions, currentQ, score, highScore, uid]);

  // --- Start Screen ---
  if (gameState === 'start') {
    return (
      <div className="trivia-container">
        <div className="trivia-start">
          <h2 className="trivia-title">Film & TV Trivia</h2>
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
                </button>
              ))}
            </div>
          </div>

          {highScore !== null && (
            <p className="trivia-best">Personal Best: <strong>{highScore}/10</strong></p>
          )}

          <button
            className="btn-primary trivia-start-btn"
            onClick={startGame}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Start Quiz'}
          </button>

          {error && <p className="trivia-error">{error}</p>}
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
          <p className="trivia-score-big">{finalScore}<span className="trivia-score-total">/10</span></p>
          <p className="trivia-result-msg">{getResultMessage(finalScore)}</p>

          <button className="btn-primary trivia-start-btn" onClick={startGame} disabled={loading}>
            {loading ? 'Loading...' : 'Play Again'}
          </button>

          {!uid && (
            <p className="trivia-sign-in-hint">Sign in to save your scores</p>
          )}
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
            style={{ width: `${((currentQ + (gameState === 'feedback' ? 1 : 0)) / questions.length) * 100}%` }}
          />
        </div>
        <div className="trivia-header-info">
          <span className="trivia-q-count">{currentQ + 1}/{questions.length}</span>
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
```

**Step 2: Verify**

Run: `npm run check`
Expected: PASS

**Step 3: Commit**

```bash
git add src/app/discover/TriviaGame.tsx src/app/discover/ExploreHub.tsx
git commit -m "feat: add film & TV trivia game to Explore hub"
```

---

## Task 3: Add Trivia CSS Styles

Style the trivia game to match the dark cinematic aesthetic.

**Files:**
- Modify: `src/app/globals.css` (append)

**Step 1: Append trivia styles**

Append to `src/app/globals.css`:

```css
/* ===== Trivia Game ===== */
.trivia-container {
  padding: 24px 0;
  max-width: 600px;
  margin: 0 auto;
}

.trivia-start,
.trivia-results {
  text-align: center;
  padding: 48px 16px;
}

.trivia-title {
  font-family: var(--font-dm-serif);
  font-size: 1.8rem;
  margin-bottom: 8px;
}

.trivia-subtitle {
  color: rgba(255, 255, 255, 0.5);
  font-size: 0.9rem;
  margin-bottom: 32px;
}

.trivia-difficulty {
  margin-bottom: 24px;
}

.trivia-label {
  color: rgba(255, 255, 255, 0.5);
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 8px;
}

.trivia-chips {
  display: flex;
  gap: 8px;
  justify-content: center;
}

.trivia-best {
  color: rgba(255, 255, 255, 0.6);
  font-size: 0.9rem;
  margin-bottom: 24px;
}

.trivia-start-btn {
  padding: 12px 48px;
  font-size: 1rem;
}

.trivia-error {
  color: var(--accent);
  font-size: 0.85rem;
  margin-top: 12px;
}

/* Progress bar */
.trivia-header {
  margin-bottom: 24px;
}

.trivia-progress-bar {
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 12px;
}

.trivia-progress-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 2px;
  transition: width 0.4s ease;
}

.trivia-header-info {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.5);
}

.trivia-score-count {
  color: #4ade80;
  font-weight: 600;
}

/* Question */
.trivia-question {
  text-align: center;
  margin-bottom: 32px;
}

.trivia-category {
  color: var(--accent);
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 12px;
}

.trivia-q-text {
  font-size: 1.2rem;
  line-height: 1.5;
  font-weight: 500;
}

/* Answers grid */
.trivia-answers {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

@media (max-width: 480px) {
  .trivia-answers {
    grid-template-columns: 1fr;
  }
}

.trivia-answer {
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  cursor: pointer;
  font-size: 0.9rem;
  text-align: left;
  transition: border-color 0.2s, box-shadow 0.2s;
  color: rgba(255, 255, 255, 0.9);
  background: none;
}

.trivia-answer:hover:not(:disabled) {
  border-color: rgba(255, 255, 255, 0.3);
}

.trivia-answer:disabled {
  cursor: default;
}

.trivia-answer.correct {
  border-color: #4ade80;
  box-shadow: 0 0 12px rgba(74, 222, 128, 0.3);
}

.trivia-answer.wrong {
  border-color: var(--accent);
  box-shadow: 0 0 12px rgba(229, 25, 30, 0.3);
}

/* Results */
.trivia-new-best {
  color: #4ade80;
  font-size: 0.85rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 2px;
  margin-bottom: 8px;
}

.trivia-score-big {
  font-family: var(--font-dm-serif);
  font-size: 4rem;
  font-weight: 700;
  margin-bottom: 8px;
}

.trivia-score-total {
  font-size: 1.5rem;
  color: rgba(255, 255, 255, 0.4);
}

.trivia-result-msg {
  color: rgba(255, 255, 255, 0.6);
  font-size: 1.1rem;
  margin-bottom: 32px;
}

.trivia-sign-in-hint {
  color: rgba(255, 255, 255, 0.4);
  font-size: 0.8rem;
  margin-top: 16px;
}
```

**Step 2: Verify**

Run: `npm run check`
Expected: PASS

**Step 3: Commit**

```bash
git add src/app/globals.css
git commit -m "style: add trivia game styles matching dark cinematic aesthetic"
```

---

## Task 4: Final Verification

**Step 1: Full build check**

Run: `npm run check:full`
Expected: PASS

**Step 2: Visual verification**

Open the app and check:
- Navigate to `/discover?tab=trivia` — start screen should show
- Select difficulty, click Start Quiz
- Answer questions — green/red feedback, auto-advance after 1.5s
- Results screen shows score, message, play again button
- If logged in, high score persists across rounds
- Tab URL updates to `?tab=trivia`

**Step 3: Create feature documentation**

Create `docs/2026-03-17-trivia-game.md` documenting what was built.

**Step 4: Update memory**

Update `memory/MEMORY.md` and `memory/project_features_state.md`.

**Step 5: Commit**

```bash
git add docs/ src/
git commit -m "docs: add trivia game feature documentation"
```
