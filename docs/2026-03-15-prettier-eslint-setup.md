# Prettier + ESLint Strict Rules Setup

**Date:** 2026-03-15

## What was built

Added Prettier (Airbnb-style config) and enhanced ESLint rules (Tier 1: TypeScript strict + Unicorn, Tier 2: import ordering) to the project. Auto-fixed 166 warnings across the entire codebase via `eslint --fix`.

## Files changed

- `.prettierrc.json` — new, Airbnb-style config (single quotes, semi, 100 printWidth, `trailingComma: "all"`)
- `eslint.config.mjs` — added `eslint-config-prettier`, `eslint-plugin-unicorn`, `eslint-plugin-import` with curated rule set
- `package.json` — added `format` and `format:check` scripts; new devDependencies
- `package-lock.json` — updated
- `src/lib/tmdb/client.ts` — reorganized imports-mixed-into-exports (legacy barrel file structure fixed)
- `src/lib/firebase/userActions.ts` — `let country` → `const`
- `src/app/layout.tsx` + all `src/` files — import order auto-fixed by ESLint

## Key patterns / decisions

- **Don't install `@typescript-eslint/eslint-plugin` directly** — `eslint-config-next` already bundles `typescript-eslint@8.x`, causing peer dep conflicts. Use the bundled version via `eslint-config-next/typescript`.
- **`no-floating-promises` requires typed linting** — needs `parserOptions.project` in ESLint config (slower). Left commented out; enable explicitly if needed.
- **`eslint-config-prettier` must be last** in the config array to correctly override conflicting rules.
- **`eslint --fix` auto-resolves ~90% of `import/order` warnings** — run it once after adding the rule rather than fixing manually.

## New npm scripts

| Script | Purpose |
|--------|---------|
| `npm run format` | Prettier write on `src/` |
| `npm run format:check` | Prettier check (CI-safe) |
