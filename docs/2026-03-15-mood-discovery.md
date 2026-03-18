# AI Mood Discovery

**Date:** 2026-03-15

## What Was Built
AI-powered mood-based movie/TV discovery. User types a natural language description (e.g. "something like Scary Movie 5", "bosanski film") and Gemini suggests 15 matching titles, which are then searched on TMDB in parallel and returned as a full result grid.

## Files Changed
- `src/app/api/mood/route.ts` — POST handler: calls Gemini → parallel TMDB searches → returns results
- `src/app/mood/page.tsx` — results page: renders mood query + MediaGrid
- `src/lib/tmdb/client.ts` — minor updates

## Key Patterns
- **Gemini model:** `gemini-3.1-flash-lite-preview` (free tier, v1beta, March 2026)
- **`responseMimeType: "application/json"`** in `generationConfig` is mandatory — prevents thinking token truncation and markdown fences
- Gemini returns `{ mediaType: "movie"|"tv", titles: string[] }`, route parallel-searches TMDB `/search/{type}?query=...` for each title
- `GEMINI_API_KEY` is server-only (no `NEXT_PUBLIC_` prefix) — never sent to browser
- `NEXT_PUBLIC_TMDB_API_KEY` is intentionally public — TMDB API is designed for client-side use

## Debugging Journey
- `gemini-1.5-flash` → 404 (deprecated)
- `gemini-2.5-flash` → JSON truncated (thinking tokens consume maxOutputTokens)
- `thinkingConfig: { thinkingBudget: 0 }` → 400 "Cannot find field"
- Solution: `responseMimeType: "application/json"` forces clean output regardless of model
