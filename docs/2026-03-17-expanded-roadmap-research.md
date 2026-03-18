# Cineboxd Expanded Roadmap — Research Findings (2026-03-17)

Researched online across competitor apps, emerging trends, APIs, monetization, and social features. Builds on the existing roadmap in `memory/project_improvement_roadmap.md`.

---

## Part 1: Competitor Intelligence (What They Shipped Recently)

### Letterboxd (2025-2026)
- **Video Store** — digital film rental platform for indie/hard-to-find titles (Dec 2025). Launched in 23 countries.
- **Watchlist streaming alerts** — push/email notifications when watchlist films hit your subscribed services (Pro feature, $19/yr).
- **"Films You Own" tracking** — mark physical/digital ownership, filter by owned collection.
- **Custom posters & backdrops** — Patron ($49/yr) can set custom art on profiles, lists, diary entries, and any film.
- **Year in Review / Wrapped** — shareable social-ready graphics (Instagram/TikTok-sized), unique URL per user. Requires 10+ films logged. Massive viral growth driver — social feeds light up every January.
- **Activity filters** — filter your activity feed by type.
- **Android Material Design 3 overhaul** — new nav bar, log/review button centered.
- **Pricing:** Pro $19/yr (no ads, stats, streaming filters, watchlist alerts). Patron $49/yr (custom art, early access, extra stats like "rated higher/lower than community average").

### Trakt (2025-2026)
- **Full redesign (Project LITE)** — modern larger UI across web, iOS, Android, Apple TV, Android TV. Early reception was negative (missing features, cluttered layout).
- **Smart Lists** — "Continue Watching" and "Start Watching" auto-generated lists.
- **Official Android TV app** — discovery, recommendations, "Watch Now" deep links.
- **Plex/Kodi/Jellyfin scrobbling** — auto-tracks what you watch on home media servers.

### SIMKL
- **Browser extension auto-tracking** — detects Netflix, Disney+, Crunchyroll playback and auto-logs.
- **"Taste Profile"** — behavioral charts showing genre preferences across platforms.
- **Friend comparison** — "what hasn't X watched that Y has" overlap view.
- **24+ import sources** — import from any major tracker or custom CSV.
- **Next Episode tracking** — shows the next episode number you need to watch.

### Serializd
- **TV-only focus** — "Letterboxd for TV". Free. Massive community writing thousands of reviews/day.
- **Episode-level reviews** — review individual episodes, not just seasons/shows.
- **Air date monitoring + reminders** — never miss a premiere or new season.

### CineTrak
- **Check-in system** — "watching now" check-ins shared with friends in real-time.
- **Achievements/badges** — unlockable milestones for watching activity (gamification).
- **Collaborative lists** — build shared lists with friends, plan what to watch together.
- **Aggregated scores** — Trakt + IMDb + RT + Metacritic in one view.

---

## Part 2: New Feature Ideas (Beyond Existing Roadmap)

### A. Social & Community (HIGH IMPACT)

#### A1. Watch Check-Ins ("Watching Now")
- One-tap "I'm watching this right now" — shows on your profile and friends' feeds
- Optional spoiler-tagged live reactions during viewing
- **Why:** CineTrak's stickiest feature. Creates daily active usage, not just log-after-watching.

#### A2. Year in Review / Wrapped
- Auto-generated annual stats card: total films, hours, top genres, top directors, most-watched month, longest streak
- Shareable image cards sized for Instagram Stories / TikTok
- Unique shareable URL per user
- **Why:** Letterboxd's #1 viral growth mechanic. Free marketing every January. Users share organically.

#### A3. Friend Taste Comparison
- "Compare with @friend" — Venn diagram of overlap, uniquely watched, rating disagreements
- "X watched 47 films you haven't" with browse link
- **Why:** SIMKL's standout social feature. Drives friend invites.

#### A4. Episode-Level Reviews & Ratings
- Rate and mini-review individual episodes (not just full shows)
- Episode discussion threads (spoiler-gated)
- **Why:** Serializd built an entire app on this. TV fans want granular tracking.

#### A5. Collaborative / Shared Lists
- Invite friends to co-edit a list ("Movie Night Candidates", "Our A24 Rankings")
- Voting/polling on list items ("what should we watch?")
- **Why:** Practical social utility. Drives group engagement.

### B. Gamification & Engagement (MEDIUM IMPACT)

#### B1. Achievements & Badges
- Milestone badges: "First 100 films", "Genre Explorer (10+ genres)", "Marathon (5 films in a day)"
- Director completionist badges: "Watched all Nolan films"
- Seasonal challenges: "Watch 31 horror films in October"
- **Why:** CineTrak proves this works. Drives completionism and return visits.

#### B2. Watch Streaks
- "You've logged a film every day for 14 days" — streak counter on profile
- Weekly/monthly streak goals
- **Why:** Duolingo proved streaks drive daily engagement better than any other mechanic.

#### B3. Trivia & Quiz Integration
- Movie trivia on detail pages (Open Trivia DB — free, no key needed)
- "How well do you know this film?" quiz after logging
- **Why:** Gamification trend in streaming apps. Low effort, high delight.

### C. Discovery & AI (HIGH IMPACT)

#### C1. AI Mood Discovery (already in roadmap — expanded)
- Natural language: "Something like Parasite but funnier" → TMDB discover params via Claude API
- **NEW:** Color psychology quiz (like Taranify) — pick colors → mood → recommendations
- **NEW:** "Surprise Me" button with configurable constraints (genre, length, decade)
- **Why:** Moodflix, Taranify, MovieWiser all launched in 2025 proving demand. Nobody integrates it into a tracker app yet.

#### C2. "Because You Watched X" Recommendations
- TMDB `/movie/{id}/recommendations` endpoint (not yet used)
- Personalized: weight by user's genre preferences from watch history
- **Why:** Netflix's most-used discovery surface. TMDB provides the data free.

#### C3. Trending People
- TMDB `/trending/person/week` — show trending actors/directors
- Link to their filmography on Cineboxd
- **Why:** Untapped TMDB endpoint. Celebrity buzz drives discovery.

#### C4. Studio/Network Pages
- TMDB `/company/{id}` — A24, Blumhouse, Studio Ghibli pages
- TMDB `/network/{id}` — HBO, Netflix originals catalog pages
- **Why:** Brand-loyal viewers want to browse by studio. Easy to build.

### D. Data & Utility (MEDIUM IMPACT)

#### D1. Import from Letterboxd / IMDb / Trakt CSV
- Parse Letterboxd CSV export (diary.csv, ratings.csv, watchlist.csv)
- Parse IMDb CSV export (ratings.csv)
- Map to Cineboxd's Firestore schema via TMDB title search
- **Why:** SIMKL supports 24+ imports. Biggest adoption blocker for switchers is data loss.

#### D2. Export Your Data
- CSV/JSON export of watched, watchlist, ratings, reviews
- GDPR-friendly, builds trust
- **Why:** Users won't commit to a platform they can't leave. Table stakes for trust.

#### D3. Watchtime Calculator
- Sum `runtime` from TMDB for all watched films
- "You've spent 47 days watching movies" on stats page
- Break down by genre, year, director
- **Why:** Letterboxd charges $19/yr for this. Offer it free.

#### D4. Films You Own (Physical/Digital)
- Mark films as "owned" — filter collection by owned
- Letterboxd just shipped this (Pro only). Offer free.
- **Why:** Collectors love cataloging. Differentiator if free.

### E. Technical & Platform (FOUNDATIONAL)

#### E1. PWA (Progressive Web App)
- Next.js has built-in PWA support (`next-pwa` or manual service worker)
- Offline watchlist access, home screen install, push notifications
- Cache recent browsing for offline detail pages
- **Why:** 5-10x cheaper than native apps. No app store friction. Instant updates.

#### E2. Push Notifications (via PWA)
- New episode airing for tracked shows
- Watchlist item now streaming on your services
- Friend activity (X watched Y, X reviewed Y)
- **Why:** Drives return visits. Letterboxd charges for this (Pro).

#### E3. Auto-Tracking via Browser Extension
- Detect Netflix/Disney+/etc. playback → auto-log to Cineboxd
- SIMKL's killer feature — "set it and forget it" tracking
- **Why:** Removes friction entirely. Power users love it.

### F. Content & Enrichment (LOW EFFORT, HIGH POLISH)

#### F1. Movie Quotes on Detail Pages
- MovieQuotes API (500+ movies) — show a famous quote on each detail page
- Fallback: TMDB `/movie/{id}/keywords` for vibe tags
- **Why:** Delight feature. Makes detail pages feel rich and alive.

#### F2. "Where Was This Filmed?" Locations
- TMDB has no location data, but crowd-sourced from Wikidata or manual
- Map view of filming locations
- **Why:** Unique differentiator. Film tourism is a growing niche.

#### F3. Box Office & Budget Data
- OMDb API already provides box office (already integrated)
- **NEW:** Add TMDB `budget` and `revenue` fields to detail pages
- Show ROI: "Made 10x its budget"
- **Why:** Film nerds love business data. Easy from existing API.

#### F4. Content Ratings Badge (already in roadmap — still quick)
- TMDB `/movie/{id}/release_dates` → PG-13, R badge
- TMDB `/tv/{id}/content_ratings` → TV-MA badge
- Show on cards and detail pages
- **Why:** Parents need this. Quick win.

### G. Monetization Ideas (FUTURE)

| Strategy | What | Precedent |
|----------|------|-----------|
| **Freemium Pro** ($19/yr) | No ads, custom profiles, advanced stats, push notifications | Letterboxd Pro |
| **Patron tier** ($49/yr) | Custom posters, early access, director completionist badges | Letterboxd Patron |
| **Affiliate links** | "Watch on Netflix" → affiliate deep link per provider | JustWatch, Reelgood |
| **Curated rentals** | Partner with indie distributors for rental revenue share | Letterboxd Video Store |
| **Merch/prints** | Poster prints of user's top-4 or year in review card | Niche but high-margin |

---

## Part 3: Revised Priority Matrix

### Tier S — Ship These First (Viral + Retention)
1. **Year in Review / Wrapped** — #1 growth mechanic (build before Dec 2026)
2. **Watch Check-Ins** — daily engagement driver
3. **Import from Letterboxd/IMDb CSV** — removes adoption barrier

### Tier A — Strong Differentiators (Free > Competitors' Paid)
4. **Watchtime Calculator + Deep Stats** — free what Letterboxd charges $19 for
5. **AI Mood Discovery** — genuinely novel in tracker space
6. **Achievements & Badges** — gamification drives completionism
7. **Friend Taste Comparison** — social sharing driver

### Tier B — Polish & Depth
8. **Episode-Level Reviews** — TV tracking depth
9. **"Because You Watched" Recommendations** — free TMDB endpoint
10. **Content Ratings Badges** — quick win, parental utility
11. **Director/Writer Pages** — one route extension
12. **Box Office / Budget on Detail Pages** — data enrichment
13. **Collaborative Lists** — group engagement

### Tier C — Platform & Technical
14. **PWA + Push Notifications** — installable, offline, notifications
15. **Data Export** — trust builder
16. **Studio/Network Pages** — A24/Ghibli fans
17. **Trending People** — untapped TMDB endpoint

### Tier D — Ambitious / Later
18. **Browser Extension Auto-Tracking** — SIMKL-style scrobbling
19. **Watch Party Integration** — coordinate remote viewing
20. **Movie Quotes** — delight feature
21. **Filming Locations Map** — niche but unique
22. **Monetization (Pro tier)** — after sufficient user base

---

## Part 4: New APIs Discovered

| API | Use Case | Cost | Auth |
|-----|----------|------|------|
| Open Trivia DB | Movie trivia questions | Free | No key |
| MovieQuotes API | Famous movie quotes | Free | API key |
| Wikidata SPARQL | Awards, filming locations | Free | No key |
| Taranify (concept) | Color psychology → mood recs | Build custom | N/A |

## TMDB Endpoints Still Untapped (Updated)

- `/movie/{id}/recommendations` — algorithmic recs
- `/movie/{id}/release_dates` — content ratings
- `/movie/{id}/keywords` — tags/mood discovery
- `/movie/{id}/reviews` — community reviews
- `/trending/person/week` — trending people
- `/company/{id}` — studio pages (A24, Blumhouse)
- `/network/{id}` — network catalogs (HBO, Netflix originals)
- `/person/{id}/tv_credits` — TV filmography
- `/tv/{id}/content_ratings` — TV-MA etc.
- `budget` + `revenue` fields on movie details (already returned, not displayed)

---

## Sources

- [Letterboxd Pro/Patron features](https://letterboxd.com/about/pro/)
- [Letterboxd Year in Review 2025 FAQ](https://letterboxd.com/journal/2025-letterboxd-year-in-review-faq/)
- [Letterboxd Video Store](https://letterboxd.com/journal/year-in-review-selects-january-2026-video-store/)
- [Trakt redesign (Project LITE)](https://alternativeto.net/news/2025/11/trakt-unveils-a-full-redesign-of-its-movie-and-tv-tracking-platform-for-web-and-mobile/)
- [SIMKL features & pricing](https://simkl.com/vip/)
- [Serializd](https://www.serializd.com/)
- [CineTrak on Google Play](https://play.google.com/store/apps/details/CineTrak_Movie_and_TV_Tracker?id=com.cinetrak.mobile&hl=en)
- [Best movie tracking apps 2026 comparison](https://www.achriom.com/blog/best-movie-tracking-apps)
- [AI mood-based movie recs (Moodflix)](https://moodflix.org/)
- [AI mood recs (Taranify)](https://www.taranify.com/what-movie-to-watch)
- [MovieWiser AI tool](https://www.bestaitools.com/tool/moviewiser/)
- [Gamification trends in OTT 2025](https://www.uniqcast.com/ott-iptv/ott-gamification-guide-2025)
- [PWA guide 2025](https://senorit.de/en/blog/progressive-web-apps-guide-2025)
- [Next.js PWA guide](https://nextjs.org/docs/app/guides/progressive-web-apps)
- [Watch party apps 2026 comparison](https://syncup.tv/blog/best-watch-party-apps-2026)
- [Open Trivia DB](https://opentdb.com/api_config.php)
- [MovieQuotes API](https://apieco.ir/docs/movie-quotes.html)
- [App monetization strategies 2025](https://www.thedroidsonroids.com/blog/top-mobile-app-monetization-models)
