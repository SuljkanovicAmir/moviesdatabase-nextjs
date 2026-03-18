# Mobile Nav: Discover Tab + Profile Gear/Sign Out

**Date:** 2026-03-15

## What was built

- Replaced the conditional Feed slot in `BottomNav` with a fixed Discover tab (compass icon). Bottom nav is now always 5 tabs: Home · Movies · TV · Discover · Profile/Sign In.
- Added a gear ⚙ icon button on the profile page (own profile only) next to Edit Profile / Stats. Tapping it opens a small dropdown with "Sign Out". Closes on outside click via `useRef` + `mousedown` handler.

## Files changed

- `src/components/layout/BottomNav.tsx` — swapped Feed for Discover
- `src/components/profile/ProfilePage.tsx` — added `settingsOpen` state, `useRef`, `useRouter`, `signout` call, gear button + dropdown JSX
- `src/app/globals.css` — added `.profile-settings-wrap`, `.profile-settings-btn`, `.profile-settings-dropdown` styles

## Key decisions

- Feed is still accessible from the desktop header; it lost its bottom nav slot to make room for Discover (5-tab cap).
- Logout is intentionally behind a gear icon on the profile page — matches Letterboxd/Instagram pattern. Never in the nav bar itself.
- Header avatar on mobile still navigates directly to profile (no change) — the gear on the profile page is the logout entry point.
