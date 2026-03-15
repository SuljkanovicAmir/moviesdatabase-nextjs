# Claude Code Configuration - RuFlo V3

## Behavioral Rules (Always Enforced)

- Do what has been asked; nothing more, nothing less
- NEVER create files unless they're absolutely necessary for achieving your goal
- ALWAYS prefer editing an existing file to creating a new one
- NEVER proactively create documentation files (*.md) or README files unless explicitly requested
- **AFTER every feature or significant change:** create a doc in `/docs/` (named `YYYY-MM-DD-<feature>.md`) summarising what was built, files changed, and any new patterns — then update `memory/MEMORY.md` and the relevant memory files to reflect the new state
- NEVER save working files, text/mds, or tests to the root folder
- Never continuously check status after spawning a swarm — wait for results
- Never add Co-Authored-By credits in commit messages — clear descriptive messages only
- ALWAYS read a file before editing it
- NEVER commit secrets, credentials, or .env files

## File Organization

- NEVER save to root folder — use the directories below
- Use `/src` for source code files
- Use `/tests` for test files
- Use `/docs` for documentation and markdown files
- Use `/config` for configuration files
- Use `/scripts` for utility scripts
- Use `/examples` for example code

## Cineboxd App Architecture

**App:** Movie/TV tracking app — dark cinematic aesthetic (Apple TV+ / Netflix style)

### Routes
- `/` — home (trending)
- `/movies` — movies listing with genre chips + Now Playing
- `/tv` — TV listing with genre chips + Airing Today
- `/discover` — full filter page (genre / decade / rating / sort)
- `/movie/[id]` — movie detail (hero, cast, watch providers, scores, trailer)
- `/tv/[id]` — TV detail (hero, cast, watch providers, episode tracker, scores)
- `/[username]` — user profile
- `/[username]/stats` — watch stats + chart
- `/feed` — friends activity feed
- `/search` — full search results
- `/cast/[id]` — cast member detail
- `/(auth)/signin`, `/(auth)/signup` — auth pages

### Key Components
- `Header.tsx` — glassmorphism nav, inline search dropdown, mobile overlay search
- `BottomNav.tsx` — mobile-only bottom nav (Home / Movies / TV / Discover / Feed)
- `WatchProviders.tsx` — streaming availability from TMDB (shows on movie + TV detail)
- `EpisodeTracker.tsx` — TV episode progress tracker (Firebase `tv_progress` collection)
- `ScoresPanel.tsx` — IMDb / RT / Metacritic scores via OMDb API
- `MediaCard.tsx` / `MediaGrid.tsx` / `Trending.tsx` — shared media display
- `AddToWatchedForm.tsx` / `AddToListButton.tsx` — Firestore write actions

### Styling Rules
- All CSS in `src/app/globals.css` — NO Tailwind utility classes
- Design tokens in `:root` — use `var(--bg-base)`, `var(--accent)`, `var(--border)` etc.
- Fonts: DM Sans (body) + DM Serif Display (display/hero) — CSS vars `--font-dm-sans`, `--font-dm-serif`
- Liquid glass: `.glass` class — use on elevated UI (modals, score cards, chips). NOT on poster cards.
- Skeleton loading: use `--skeleton-base`/`--skeleton-highlight` tokens + shimmer animation. No global spinners.
- TMDB images: always `IMG_SMALL` / `IMG_BASE` / `IMG_LARGE` + `path` from `src/lib/tmdb/client.ts`

### Firestore Collections
- `watched` — `{ movieID, title, userID, timeStamp, rating, review, at, name }`
- `watchlist` — same structure
- `users/{uid}` — `{ at, bio, name, followers[], follows[], goingToWatch[] }`
- `tv_progress/{uid}_{showId}` — `{ uid, showId, watched: { "S1E3": true } }`

### Environment Variables
- `NEXT_PUBLIC_TMDB_API_KEY` — TMDB API
- `NEXT_PUBLIC_OMDB_API_KEY` — OMDb API (scores)
- `NEXT_PUBLIC_FIREBASE_*` — Firebase credentials

## Project Architecture (RuFlo/Swarm)

- Follow Domain-Driven Design with bounded contexts
- Keep files under 500 lines
- Use typed interfaces for all public APIs
- Prefer TDD London School (mock-first) for new code
- Use event sourcing for state changes
- Ensure input validation at system boundaries

### Project Config

- **Topology**: hierarchical-mesh
- **Max Agents**: 15
- **Memory**: hybrid
- **HNSW**: Enabled
- **Neural**: Enabled

## Build & Test

```bash
# Lint + typecheck (fast — run after every task)
npm run check

# Lint + typecheck + build (thorough — run before committing)
npm run check:full
```

- ALWAYS run `npm run check` after making code changes — NEVER run eslint or tsc individually
- Run `npm run check:full` before committing to verify build succeeds
- Do NOT run `npm run build`, `npm run lint`, or `tsc` directly — always use the scripts above

## Security Rules

- NEVER hardcode API keys, secrets, or credentials in source files
- NEVER commit .env files or any file containing secrets
- Always validate user input at system boundaries
- Always sanitize file paths to prevent directory traversal
- Run `npx @claude-flow/cli@latest security scan` after security-related changes

## Concurrency: 1 MESSAGE = ALL RELATED OPERATIONS

- All operations MUST be concurrent/parallel in a single message
- Use Claude Code's Task tool for spawning agents, not just MCP
- ALWAYS batch ALL todos in ONE TodoWrite call (5-10+ minimum)
- ALWAYS spawn ALL agents in ONE message with full instructions via Task tool
- ALWAYS batch ALL file reads/writes/edits in ONE message
- ALWAYS batch ALL Bash commands in ONE message

## Swarm Orchestration

- MUST initialize the swarm using CLI tools when starting complex tasks
- MUST spawn concurrent agents using Claude Code's Task tool
- Never use CLI tools alone for execution — Task tool agents do the actual work
- MUST call CLI tools AND Task tool in ONE message for complex work

### 3-Tier Model Routing (ADR-026)

| Tier | Handler | Latency | Cost | Use Cases |
|------|---------|---------|------|-----------|
| **1** | Agent Booster (WASM) | <1ms | $0 | Simple transforms (var→const, add types) — Skip LLM |
| **2** | Haiku | ~500ms | $0.0002 | Simple tasks, low complexity (<30%) |
| **3** | Sonnet/Opus | 2-5s | $0.003-0.015 | Complex reasoning, architecture, security (>30%) |

- Always check for `[AGENT_BOOSTER_AVAILABLE]` or `[TASK_MODEL_RECOMMENDATION]` before spawning agents
- Use Edit tool directly when `[AGENT_BOOSTER_AVAILABLE]`

## Swarm Configuration & Anti-Drift

- ALWAYS use hierarchical topology for coding swarms
- Keep maxAgents at 6-8 for tight coordination
- Use specialized strategy for clear role boundaries
- Use `raft` consensus for hive-mind (leader maintains authoritative state)
- Run frequent checkpoints via `post-task` hooks
- Keep shared memory namespace for all agents

```bash
npx @claude-flow/cli@latest swarm init --topology hierarchical --max-agents 8 --strategy specialized
```

## Swarm Execution Rules

- ALWAYS use `run_in_background: true` for all agent Task calls
- ALWAYS put ALL agent Task calls in ONE message for parallel execution
- After spawning, STOP — do NOT add more tool calls or check status
- Never poll TaskOutput or check swarm status — trust agents to return
- When agent results arrive, review ALL results before proceeding

## V3 CLI Commands

### Core Commands

| Command | Subcommands | Description |
|---------|-------------|-------------|
| `init` | 4 | Project initialization |
| `agent` | 8 | Agent lifecycle management |
| `swarm` | 6 | Multi-agent swarm coordination |
| `memory` | 11 | AgentDB memory with HNSW search |
| `task` | 6 | Task creation and lifecycle |
| `session` | 7 | Session state management |
| `hooks` | 17 | Self-learning hooks + 12 workers |
| `hive-mind` | 6 | Byzantine fault-tolerant consensus |

### Quick CLI Examples

```bash
npx @claude-flow/cli@latest init --wizard
npx @claude-flow/cli@latest agent spawn -t coder --name my-coder
npx @claude-flow/cli@latest swarm init --v3-mode
npx @claude-flow/cli@latest memory search --query "authentication patterns"
npx @claude-flow/cli@latest doctor --fix
```

## Available Agents (60+ Types)

### Core Development
`coder`, `reviewer`, `tester`, `planner`, `researcher`

### Specialized
`security-architect`, `security-auditor`, `memory-specialist`, `performance-engineer`

### Swarm Coordination
`hierarchical-coordinator`, `mesh-coordinator`, `adaptive-coordinator`

### GitHub & Repository
`pr-manager`, `code-review-swarm`, `issue-tracker`, `release-manager`

### SPARC Methodology
`sparc-coord`, `sparc-coder`, `specification`, `pseudocode`, `architecture`

## Memory Commands Reference

```bash
# Store (REQUIRED: --key, --value; OPTIONAL: --namespace, --ttl, --tags)
npx @claude-flow/cli@latest memory store --key "pattern-auth" --value "JWT with refresh" --namespace patterns

# Search (REQUIRED: --query; OPTIONAL: --namespace, --limit, --threshold)
npx @claude-flow/cli@latest memory search --query "authentication patterns"

# List (OPTIONAL: --namespace, --limit)
npx @claude-flow/cli@latest memory list --namespace patterns --limit 10

# Retrieve (REQUIRED: --key; OPTIONAL: --namespace)
npx @claude-flow/cli@latest memory retrieve --key "pattern-auth" --namespace patterns
```

## Quick Setup

```bash
claude mcp add claude-flow -- npx -y @claude-flow/cli@latest
npx @claude-flow/cli@latest daemon start
npx @claude-flow/cli@latest doctor --fix
```

## Claude Code vs CLI Tools

- Claude Code's Task tool handles ALL execution: agents, file ops, code generation, git
- CLI tools handle coordination via Bash: swarm init, memory, hooks, routing
- NEVER use CLI tools as a substitute for Task tool agents

## Session Start Protocol (MANDATORY at the start of EVERY new session)

At the start of each session, query stored project patterns before reading files:

```bash
# Pull accumulated project patterns — use these before searching code
npx @claude-flow/cli@latest memory search --query "cineboxd project patterns" --namespace cineboxd-patterns --limit 20 2>/dev/null || true
```

Use the returned patterns to answer questions or orient yourself. Only fall back to reading files if the memory doesn't cover what you need.

## Pre-Task Protocol (MANDATORY before EVERY task)

Before starting any coding task, ALWAYS run the following to begin SONA trajectory recording:

```bash
# Start SONA trajectory — feeds the intelligence learning system
npx @claude-flow/cli@latest hooks pre-task --session-id "$SESSION_ID" --task "<brief task description>" 2>/dev/null || true
```

## Post-Task Protocol (MANDATORY after EVERY task)

After completing any coding task, ALWAYS run the following in a single Bash call:

```bash
# 1. Verify code quality
npm run check

# 2. End SONA trajectory — records the full pre→post arc for learning
npx @claude-flow/cli@latest hooks post-task --session-id "$SESSION_ID" 2>/dev/null || true

# 3. Store ONE pattern from this task — use a descriptive key, never a timestamp
# Key format: <topic>-<subtopic> e.g. "firestore-schema", "styling-modal", "tmdb-images"
# Value: the non-obvious decision, gotcha, or constraint — 1-3 sentences max
# SKIP if: the pattern is obvious from reading the code, or already in CLAUDE.md
npx @claude-flow/cli@latest memory store \
  --key "<descriptive-kebab-case-key>" \
  --value "<non-obvious decision, gotcha, or constraint learned from this task>" \
  --namespace "cineboxd-patterns" 2>/dev/null || true

# 4. Run neural optimization
npx @claude-flow/cli@latest neural optimize --background 2>/dev/null || true
```

Rules:
- `|| true` ensures ruFlo CLI failures never block the task
- ALWAYS run `hooks pre-task` at the start and `hooks post-task` at the end — this is how SONA learns — NO EXCEPTIONS, even for small tasks
- Store patterns that are non-obvious or project-specific (NOT things derivable from code)
- Namespace all project patterns under `cineboxd-patterns`
- Run `npm run check` FIRST — fix any errors before storing patterns
- If pre-task was skipped at session start, run post-task hooks retroactively at end of task — never skip entirely

## Computation & Quality Rules

- Maximize parallelism: run all independent operations concurrently in a single message
- Use background agents (`run_in_background: true`) for independent tasks whenever possible
- Batch all file reads, edits, and Bash commands that don't depend on each other
- Minimize token usage: be concise in prompts, responses, and agent instructions — no padding, no repetition, no redundant explanations
- Prefer short targeted reads (with offset/limit) over reading entire large files when only a section is needed
- Quality must never be sacrificed for token savings — no cutoffs, no partial implementations, no "good enough"
- Every feature must be fully implemented end-to-end: types → functions → components → wiring → check → commit
- Never leave a task half-done; if blocked, report the blocker instead of shipping incomplete work

## Support

- Documentation: https://github.com/ruvnet/claude-flow
- Issues: https://github.com/ruvnet/claude-flow/issues
