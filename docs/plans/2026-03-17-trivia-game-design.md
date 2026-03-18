# Trivia Game — Design Document

**Date:** 2026-03-17
**Goal:** Add a film & TV trivia quiz game to the Explore hub, replacing the disabled "Upcoming" tab.

---

## Overview

10-question multiple-choice trivia using Open Trivia DB (free, no API key). Anyone can play; logged-in users get scores saved to Firestore.

## Data Source

Open Trivia DB — `https://opentdb.com/api.php`

- Category 11 = Film, Category 14 = Television
- Fetch 5 Film + 5 TV questions per round
- Params: `amount=5&category={11|14}&type=multiple&difficulty={easy|medium|hard}`
- Response contains HTML entities (`&quot;`, `&#039;`) — must decode
- Answers: 1 correct + 3 incorrect per question, shuffle before display

## Game Flow

```
Start Screen → Question 1/10 → ... → Question 10/10 → Results Screen
                  ↓ select answer
              Feedback (green/red, 1.5s) → next question
```

- No timer (casual — timer can be added later)
- No going back to previous questions
- Difficulty selector on start screen: Easy / Medium / Hard
- 5 Film + 5 TV questions mixed together

## UI Screens

### Start Screen
- Difficulty chips: Easy / Medium / Hard (default Medium)
- "Start Quiz" button
- Personal best display (logged-in users with existing score)

### Question Screen
- Question text (HTML-decoded)
- 4 answer buttons in 2x2 grid
- Progress bar (1/10)
- Current score counter top-right

### Answer Feedback
- Selected answer: green border (correct) or red border (wrong)
- Correct answer always highlights green
- 1.5 second delay, then auto-advance

### Results Screen
- Large score display: "7/10"
- Tier message:
  - 10: "Perfect Score!"
  - 8-9: "Film Expert!"
  - 6-7: "Not Bad!"
  - 4-5: "Keep Watching!"
  - 0-3: "Time for a Movie Marathon!"
- "Play Again" button
- "New Best!" badge if beaten personal record
- If not logged in: "Sign in to save your scores" prompt

## Firestore Schema

```
trivia_scores/{uid} → {
  uid: string,
  highScore: number,
  lastScore: number,
  gamesPlayed: number,
  lastPlayedAt: Timestamp
}
```

Single doc per user. Upsert on each game completion. No leaderboard (V1).

## Styling

- Dark cinematic aesthetic matching app
- Answer buttons: `.glass` card style
- Correct: green border glow (`#4ade80`)
- Wrong: red border glow (`var(--accent)`)
- Progress bar: `var(--accent)` red fill
- Results: large centered score number

## Files

- **Create:** `src/app/discover/TriviaGame.tsx` — client component, all game logic + UI
- **Modify:** `src/app/discover/ExploreHub.tsx` — replace "Upcoming" with "Trivia" tab, render TriviaGame
- **Modify:** `src/app/globals.css` — trivia styles

## URL

`/discover?tab=trivia` — shareable via existing URL param system in ExploreHub.

## Open Trivia DB Limits

- 50 requests per session (no API key)
- If rate limited, show "Try again in a moment" message
- No authentication needed
