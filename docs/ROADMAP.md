# Spotify Clone — Production Roadmap & Status

_Last updated: Milestone 2 complete_

## MILESTONE 1 — Audit & Restructuring Plan ✅ COMPLETE

### Current State (original `clone/` upload)
- Vite + React 19 + Redux Toolkit + React Query, plain JS (no TS).
- `src/context/PlayerContext.jsx` — real audio element control (play/pause/seek/volume/repeat) wired to Redux `playerSlice`. **This logic is solid and will be ported, not rewritten.**
- `src/services/musicService.js` — **fake backend**: returns hardcoded arrays from `assets.js` behind `setTimeout`. One real fetch hits a static `public/search-data.json`.
- `src/store/playlistSlice.js` — playlists held in Redux only; no evidence of server persistence.
- No `server/`, `api/`, `.env`, no auth, no DB client, no admin UI.
- Audio = 8 bundled local mp3s — fine for seed/demo data, not a real catalog.

### Findings by category
| Category | Issue | Severity |
|---|---|---|
| Architecture | No backend; all "API calls" are mocked client-side | Critical |
| Auth | None — no login, no protected routes | Critical |
| Persistence | Redux/localStorage only; refresh-safe but not multi-device, not real | Critical |
| Type safety | Plain JS, no PropTypes/TS | High |
| Search | Client-side filter over a static JSON, no debounced server search | Medium |
| Recommendations | None | Medium |
| Real-time | None | Medium |
| Admin | None | Medium |
| Testing | No test files found | High |
| DevOps | No Docker, no CI | Medium |
| Security | N/A yet (nothing to secure) — becomes Critical once backend exists | — |

### Decision: Architecture
- **Frontend**: keep React 19 + Vite + Redux Toolkit (UI/player state) + TanStack Query (server state) + React Router. TypeScript migration is incremental (Milestone 2.5+), not a big-bang rewrite, so the app stays buildable at every step.
- **Backend**: Node.js + Express + TypeScript + Prisma + PostgreSQL. REST (not GraphQL) — justified: small team (one dev), simpler caching with TanStack Query, faster to secure/test, no need for GraphQL's flexible querying at this scale.
- **Auth**: JWT access token (15min) + httpOnly refresh token cookie (7d, rotating).
- **File storage**: Cloudinary (free tier) for cover art / avatars; song audio stays as static/seed files for now (real licensed catalog is out of scope for a portfolio project — documented as a known limitation).
- **Real-time**: Socket.IO for live notifications / follower updates.

### Milestone breakdown (this is the living plan — updated after each milestone)
| # | Milestone | Status |
|---|---|---|
| 1 | Audit & roadmap | ✅ Done |
| 2 | Backend foundation: Express+TS server, Prisma schema, Docker Postgres, env config | ✅ Done |
| 3 | Authentication: signup/login/refresh/logout, password hashing, RBAC middleware | ✅ Done |
| 4 | Email: verification, forgot/reset password, Resend integration | ✅ Done |
| 5 | User profile system, avatar upload (Cloudinary), settings | ✅ Done |
| 6 | Playlists: DB-backed CRUD, visibility, ownership | ✅ Done |
| 7 | Frontend: replace all mocks with live API, remove localStorage | ✅ Done (playlists/auth; song catalog browsing still local — see notes) |
| 8 | Library (liked songs/albums/artists) | ✅ Done |
| 9 | Search (server-side, debounced) + partial catalog unification | ✅ Done (scoped — see notes) |
| 10 | Recommendations (basic collaborative/heuristic) | ✅ Done |
| 11 | Real-time (Socket.IO notifications) | ✅ Done |
| 12 | Admin panel | ✅ Done |
| 13 | Testing (Jest/Vitest + Supertest + RTL) | ✅ Done |
| 14 | DevOps: Docker (multi-stage, dev+prod), nginx, observability | ✅ Done (expanded scope — see rewritten Milestone 14 below) |
| 15 | CI/CD (GitHub Actions: PR/main/security workflows) + Husky/lint-staged/commitlint | ✅ Done (expanded scope — see rewritten Milestone 15 below) |
| 16 | Realistic demo seed data (30 artists / 260 songs / 110 playlists / 57 users) | ✅ Done |
| 17 | Documentation pass (README, ARCHITECTURE, DATABASE, API, SECURITY, DEPLOYMENT, TESTING, CONTRIBUTING) | ✅ Done |
| 18 | Production readiness audit | ✅ Done — see bottom of this file for scores + evidence |

### Gap review before Milestone 4
Existing auth (Milestone 3) has `emailVerified` field but nothing sets it, no email is ever sent, and there's no password-reset path at all — a real production account-security gap. Decision: **Resend** as default email provider (modern API, generous free tier, simple SDK, no SMTP config hassle) — configurable via `EMAIL_PROVIDER` so it can be swapped later without touching call sites.

### Self-review checklist applied at end of every milestone
- [ ] Does `npm run build` succeed (frontend)?
- [ ] Does `npx tsc --noEmit` succeed (backend)?
- [ ] Are new env vars documented in `.env.example`?
- [ ] Are new endpoints documented in `docs/API.md`?
- [ ] Any TODOs/stubs left? If yes, listed explicitly in "Remaining tasks".

### Bugs found and fixed during Milestone 4–6 self-review
1. **tsconfig `rootDir` conflict** (introduced in Milestone 2, only surfaced once `seed.ts` was exercised by `tsc`): `prisma/seed.ts` was in `include` but outside `rootDir: src`. Fixed by excluding it from the main program; it still runs fine standalone via `ts-node`.
2. **Zod validation errors returned HTTP 500 instead of 400** — `errorHandler` didn't special-case `ZodError`, so every invalid request body (wrong email format, short password, etc., since Milestone 3) was reported as an opaque server error instead of a proper validation response. Fixed centrally in `middleware/error.ts`; verified with a live request that it now returns `400` with field-level details.
3. Implicit `any` parameter in `playlistController.reorderPlaylist` caught by `tsc --noEmit`, fixed with an explicit type.

### Known environment limitation (unchanged from Milestone 2/3)
My sandbox cannot reach `binaries.prisma.sh`, so `prisma generate` only produces stub `any`-typed client locally — meaning `tsc` here can't fully verify Prisma query shapes (field names, relation includes) the way it will on your machine after a real `prisma generate`. I've hand-reviewed every query against `schema.prisma` for correctness. Recommend running `npx tsc --noEmit` again yourself right after your first real `prisma generate` as a final check.

## Milestone 7 — Frontend integration ✅ (scoped)

**Fully wired to the real backend, localStorage removed:**
- Auth: signup, login, logout, silent session restore on page load (via httpOnly refresh cookie), password reset/forgot flows, email verification landing page.
- Playlists: create, rename, describe, delete, public/private toggle, add/remove songs, ownership-aware UI (`Sidebar.jsx`, `PlaylistPage.jsx` fully rewritten). The old `store/playlistSlice.js` (localStorage-backed) is deleted.
- New: `ProfilePage.jsx` (GET /users/:username, follow/unfollow, public playlists) — not in the original app at all.

**Pulled forward from later milestones because playlists needed it to be real, not fake:**
- Added a minimal read-only `GET /api/songs` catalog endpoint (search + pagination) — without it, "add song to playlist" would have had no real song IDs to add. Seed data now points at the original project's actual mp3 files (copied into `frontend/public/audio/`) so seeded playlists are genuinely playable, not silent/broken.

**Deliberately NOT wired yet (would require faking data to claim done):**
- `DisplayHome`, `DisplayAlbum`, `SearchPage`, `LikedSongsPage` still browse the **local mock catalog** (`assets.js` / static JSON), not `/api/songs`. Full catalog migration (search relevance, album browsing, likes) is Milestone 8/9 — genuinely wiring these needs the Library (likes) and Search endpoints to exist first, or the UI would show a real DB-backed playlist next to a fake "Liked Songs" page, which is worse than being explicit about the boundary.
- `DisplayAlbum`'s old "quick add to playlist" button was **removed** rather than left broken: it depended on the deleted localStorage slice and referenced local-catalog song IDs that don't exist in the real `Song` table. It'll come back once Milestone 9 unifies the catalog.
- Player queue/history/liked-songs still persist to `localStorage` via `playerSlice` — that's explicitly Milestone 8 (Library) scope.

### Bugs found and fixed during Milestone 7 self-review
1. `PlayerContext`'s `playWithId` only worked against the local mock catalog by design (looks up `songsData.find`). Real DB songs needed a distinct `playTrack(track, queue)` entry point that accepts a track object directly — added rather than hacking a fake catalog lookup.
2. ESLint caught a `react-hooks/set-state-in-effect` violation I introduced in `VerifyEmailPage.jsx` (calling `setState` synchronously inside an effect for the missing-token case) — fixed by deriving initial state instead.
3. Ran a full `vite build` (not just eslint) — confirmed it succeeds cleanly, 212 modules, no errors.
4. Ran ESLint across the whole frontend as a sanity check and found **11 pre-existing lint errors unrelated to this milestone** (`AudioVisualizer.jsx` duplicate identifier, unused vars in `MobileNav`/`NowPlayingPanel`/`SearchPage`/`KeyboardContext`, effect-timing issues in `Navbar`'s search, an empty catch block in `store.js`, fast-refresh warnings in context files). Not introduced by me — flagging them as a good target for a dedicated QA/lint pass rather than silently leaving them undocumented.

## Milestone 8 — Library ✅

**Schema bug found and fixed before building on it:** the original `Like` model (Milestone 2) had a `targetType` enum for `SONG`/`ALBUM` but only a `songId` column — it was physically incapable of representing an album like. Replaced with two clean join tables, `LikedSong` and `SavedAlbum`, rather than patching the polymorphic design further.

**Backend — `/api/library`:**
- Liked songs: `GET/PUT/DELETE /library/songs(/:songId)`
- Saved albums: `GET/PUT/DELETE /library/albums(/:albumId)`
- Followed artists: `GET/PUT/DELETE /library/artists(/:artistId)` (reuses the `ArtistFollow` table from Milestone 5)
- Listening history: `GET/POST /library/history` — dedupes by song (most recent play only) and self-prunes to the last 200 plays per user so the table doesn't grow unbounded. Recording a play also increments `Song.playCount`.
- Seed data now gives the demo user pre-populated likes/saves/follows so the feature is visibly working on first login, not an empty state.

**Frontend:**
- `LikedSongsPage.jsx` fully rewritten against the real API (was local-catalog + localStorage). Requires auth; shows a log-in prompt otherwise.
- `Player.jsx` and `NowPlayingPanel.jsx` heart buttons now hit the real backend when the currently-playing track is DB-sourced (tagged via `songToTrack`'s new `source: "db"` field), and fall back to the pre-existing local/mock toggle for local-catalog tracks — an explicit, documented split rather than a half-working unification.
- `PlayerContext.playTrack` now fire-and-forgets a `POST /library/history` call whenever a real track is played, so "recently played" builds up naturally during normal use.

**Deliberately not done (would require faking):**
- `SongItem.jsx` (used on the still-local `DisplayHome`) keeps using the old local/mock like toggle — there's no DB song behind those IDs to attach a real like to. Resolves itself once Milestone 9 migrates the catalog.
- No UI yet for saved albums / followed artists lists (`ProfilePage`/album pages) — the API and hooks exist (`useSavedAlbums`, `useFollowedArtists`), but building dedicated browsing UI for them is better scoped alongside Milestone 9's catalog migration so albums/artists have real pages to link to.

### Self-review
- Backend: `tsc --noEmit` clean after fixing 6 implicit-`any` errors from the same Prisma-stub pattern as prior milestones.
- Smoke-tested `/api/library/*` routes with a stubbed Prisma client — confirmed auth is enforced (401 without a token) rather than silently succeeding.
- Frontend: real `vite build` (213 modules, clean) + targeted ESLint on every file touched this milestone — zero new issues (the 2 that showed up were already documented as pre-existing in Milestone 7).

## Milestone 9 — Search + partial catalog unification ✅ (scoped)

**Backend:** added `GET /api/albums` and `GET /api/albums/:id` (search + pagination, mirrors `/api/songs`) — search is now genuinely `GET /api/songs?q=` + `GET /api/albums?q=`, no dedicated `/search` route needed.

**Frontend — fully migrated:**
- `SearchPage.jsx` rewritten against the real backend (was `musicService.searchAll` hitting a static JSON file). Debounce/recent-searches UX unchanged; result cards use real DB songs/albums.
- `DisplayHome.jsx`'s "Recently played" section now reads real backend history (`/library/history`) for logged-in users, falling back to the local mock-catalog session history for anonymous visitors (the backend route requires auth).
- `DisplayAlbum.jsx` now branches on whether the route param is a UUID (real backend album, e.g. reached from Search) or a small numeric ID (local mock catalog, reached from Home's "Browse all"). Both work correctly rather than one silently 404ing — this was a real bug caught before shipping: Search's album cards linked to `/album/:id`, and without this branch, clicking a real search result would have hit the old mock-only album page and shown "Album not found."

**Deliberately not migrated (would need faking, not just wiring):**
- `DisplayHome`'s "Browse all" categories grid and the mock albums/songs grids below it stay on the local catalog — a real category/curated-content system (the `categoriesData` concept) doesn't exist in the schema, and only 2 albums / 8 songs are seeded vs. the mock catalog's larger set. Building that out belongs with real seed content, not squeezed into a search migration.
- `SongItem.jsx` (used by the still-local Home grids) is unchanged — same reasoning as Milestone 8.
- Search-term history stays in `localStorage` (`useSearchHistory`) rather than a new backend table. This is a deliberate, documented trade-off: it's low-stakes UI convenience (not security- or correctness-sensitive), and Spotify's own clients cache recent searches locally too. A `SearchHistory` table is a cheap addition if wanted later, but not worth a milestone's budget ahead of recommendations/admin/tests.

### Self-review
- Backend: `tsc --noEmit` clean. Smoke-tested `/api/albums` with a stubbed Prisma client — confirmed the route resolves to the controller and errors are caught by the centralized handler rather than crashing the process.
- Frontend: real `vite build` (213 modules, clean) + targeted ESLint on every touched file (0 new issues).
- Caught the Search→Album linking bug described above during review, before it shipped as a "works until you click through" regression.

## Milestone 10 — Recommendations ✅

Content-based heuristics, explicitly not dressed up as ML since they aren't:

- **Similar songs** (`GET /recommendations/songs/:id/similar`): same artist or genre as the seed song, ranked by play count.
- **Similar artists** (`GET /recommendations/artists/:id/similar`): artists with the most songs sharing a genre with the seed artist's catalog; falls back to "other artists" if there's no genre data to compare (cold start / thin catalog).
- **For You** (`GET /recommendations/for-you`, auth required): weights genres from the user's liked songs (×2) and last 50 plays (×1), recommends top-genre songs they haven't already liked/played, ranked by play count. Tops up with catalog-wide most-played songs if there isn't enough genre-matched content — including for brand-new users with no history at all (cold start), so the endpoint never returns empty.

**Frontend:** `DisplayHome` gets a "Made for you" row (logged-in only, shows what genres it's based on); the real-catalog `DisplayAlbum` page gets a "You might also like" row seeded from the album's first track, filtered so it never duplicates the album's own songs.

**Known limitation, stated plainly:** with only 2 artists / 8 songs seeded, "similar artists" in particular will look thin in the demo — the algorithm is correct, but there isn't enough catalog depth yet to show it off well. This resolves itself with more seed content rather than needing algorithm changes.

### Self-review
- `tsc --noEmit` clean — caught and fixed a real `noImplicitReturns` violation in `similarArtists` (one code path returned early, the other fell through implicitly).
- Smoke-tested with a stubbed Prisma client: confirmed `for-you` correctly returns 401 unauthenticated rather than leaking a personalization endpoint, and that routing/error-handling for the public similarity endpoints works.
- Frontend: `vite build` (216 modules, clean) + targeted ESLint on every touched file (0 new issues).

## Milestone 11 — Real-time (Socket.IO) ✅

**Backend:**
- `src/realtime/socket.ts`: Socket.IO server attached to the same HTTP server, with JWT auth enforced at the handshake (`io.use(...)`) — a socket that doesn't present a valid access token is rejected before it can join any room, not just "trusted after connect." Each authenticated user joins a private `user:{id}` room; `emitToUser(userId, event, payload)` is the one function controllers call to push events, so delivery is fire-and-forget and never blocks the HTTP response.
- New REST endpoints for the `Notification` table, which has existed since Milestone 2's schema but never had a controller: `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`.
- Wired real-time delivery into the one place that already creates notifications: `followUser` now emits a `notification` event over the socket right after persisting it, so the target user sees it live if they're online, and via the REST endpoint either way.

**Frontend:**
- `lib/socketClient.js` + `context/SocketConnection.jsx`: connects when `auth.user` is set, disconnects on logout — lifecycle is driven by existing Redux auth state, no new state machine needed.
- `NotificationBell.jsx`: unread badge, dropdown list, mark-one/mark-all read, wired into `Navbar` (auth-gated). Incoming socket events are pushed directly into the React Query cache (`setQueryData`) so the badge updates instantly without a refetch.

### Self-review — actually tested the network behavior, not just the code
- `tsc --noEmit` clean.
- Ran the real HTTP+Socket.IO server and connected with `socket.io-client`: confirmed an unauthenticated connection attempt is **actually rejected** (`connect_error: "Missing auth token"`), and a connection with a validly-signed access token **actually succeeds** — both directions verified over a real socket handshake, not inferred from reading the auth middleware.
- Confirmed the HTTP API still serves normally with Socket.IO attached to the same server (`/api/health` returns 200).
- Frontend: `vite build` (247 modules, clean) + targeted ESLint on every touched file — the 2 errors that appeared are the same pre-existing `Navbar` search effect-timing issues already documented in Milestone 7, unrelated to this milestone's changes.

## Milestone 12 — Admin panel ✅

**Schema additions, not just new routes:**
- `User.isBanned` — and it's actually enforced, not decorative: `requireAuth` now looks it up on every request so a banned user's still-valid JWT stops working immediately, not just at their next login. Also enforced at the login path itself.
- `Album.featured` — gives "manage featured content" a real column to act on rather than inventing a whole separate content-curation model.
- Fixed a real gap in `Report` (present since Milestone 2, never used): `reporterId` was a bare string with no foreign-key relation, so nothing validated it pointed to a real user. Added the proper relation. Also added `POST /api/reports` so users can actually create reports — an admin "reports" tab is meaningless if nothing can ever produce a report.
- Added `GET /api/artists` (+ `:id`) — a basic catalog gap (list/detail for artists) that admin content forms needed and that was missing regardless.

**Backend (`/api/admin`, all routes `requireAuth + requireRole('ADMIN')` enforced once via `router.use`):** user management (search, role change, ban/unban, delete), content CRUD (songs/artists/albums), playlist moderation (list all, delete any — bypasses the owner check regular users are subject to), report review, and an analytics summary (counts + top songs by play count).

**Frontend:** `AdminPage.jsx` with 5 tabs (Overview/Users/Content/Playlists/Reports), gated by `user.role === "ADMIN"` with a redirect for everyone else. Linked from the profile dropdown, admin-only.

### Self-review — this one caught two real bugs via actual network tests, not just code review
1. **RBAC test that initially failed the way it was supposed to prove it worked:** I hit `/api/admin/analytics` with no token (401 ✓), then a `USER`-role token expecting `403` — and got a misleading `401 "Invalid or expired access token"` instead. Tracing it down: the new ban-check DB call inside `requireAuth` was throwing against the stubbed Prisma client, and the surrounding `catch` block was swallowing *any* error — JWT failures and DB failures alike — into the same "invalid token" message. That's a real production bug: a genuine database outage would have looked identical to a bad token for every single user, which is actively misleading for both users and whoever's debugging it.
2. **Fixed properly, then re-tested the fix, not just the fix's code:** separated JWT verification (still a clean 401) from the downstream ban-check DB call (now a genuine 500 via `next(err)`, since Express 4 doesn't auto-catch rejected promises from async middleware — this needed an explicit `.catch(next)`, not just an `await` inside a `try`). Re-ran the exact same three-request sequence (no token → 401, USER token → 403, ADMIN token → passes RBAC) against a Prisma stub that actually implements `findUnique`, and got the correct result every time. I don't consider RBAC "done" until I've watched it reject and accept real requests, not just read the middleware and assumed.
- `tsc --noEmit` clean throughout.
- Frontend: `vite build` (249 modules, clean) + targeted ESLint (0 new issues; the 2 that appeared are the same pre-existing `Navbar` search effect-timing issue documented since Milestone 7).

## Milestone 13 — Testing ✅

**Backend:** Jest + ts-jest + Supertest, with a hand-rolled deep-auto-mock Prisma client (`tests/__mocks__/prisma.ts`) rather than a real database — a Proxy lazily creates a `jest.fn()` for any `prisma.<model>.<method>` the first time it's touched, so the mock never needs updating when a controller starts calling a new model/method. 53 tests across 5 files:
- `tokens.test.ts` — sign/verify round-trips for access + refresh tokens, wrong-secret rejection, expiry, cross-token-type rejection.
- `errorHandler.test.ts` — `AppError` → correct status/body, `ZodError` → 400 with field errors, unknown errors → generic 500 (no internals leaked), `asyncHandler` forwards rejections to `next` instead of throwing unhandled.
- `auth.test.ts` — unit tests on `requireAuth`/`requireRole`/`optionalAuth` directly (no HTTP layer), including a regression test locking in the Milestone-12 bug fix: a database failure during the post-JWT ban-check now propagates as a real error via `next(err)`, not a fake "invalid token".
- `adminRbac.test.ts` — full-stack Supertest hits through `createApp()`: no token → 401, USER/ARTIST token → 403, banned ADMIN → 403 (ban enforced before role), valid ADMIN → 200, deleted-user token → 401.
- `playlistOwnership.test.ts` — Supertest coverage of update/delete/add-song/reorder/get, confirming a non-owner gets 403 (and the underlying `prisma.playlist.update/delete` is never even called), the owner succeeds, and private-playlist visibility is enforced correctly for owner/non-owner/anonymous.

Real environment blocker hit and worked around: `prisma generate` can't reach `binaries.prisma.sh` from this sandbox (not on the allowed egress list), so the real query-engine binary can't be fetched here. Since every test mocks `config/prisma.ts` entirely (the real module is never executed), this didn't block testing — but it does mean `prisma generate` needs to succeed in whatever environment actually runs this CI (a normal GitHub Actions runner has open egress, so this is expected to be a non-issue there).

**Frontend:** Vitest + React Testing Library + jsdom, 47 tests across 8 files — `songAdapter`, `tokenHolder` (auth utility), `apiClient` (request/response interceptors, including the token-refresh-and-retry-once flow and the auth-endpoint-doesn't-trigger-refresh case), `authSlice` reducer, `useDebounce` and `useSearchHistory` hooks, and two "critical page" render suites (`LoginPage`, `SongItem`) covering rendering, user interaction, and API-driven states (loading/error).

Two real bugs surfaced and fixed by the tests, both accessibility issues in existing components:
1. `LoginPage.jsx` — the `<label>` elements weren't associated with their `<input>`s (no `htmlFor`/`id`), so screen readers (and `getByLabelText`) couldn't connect a field to its label. Fixed by adding matching `id`/`htmlFor` pairs.
2. `SongItem.jsx` — the album-art `<img>` had `alt=""`, which is correct for decorative images but wrong here since it's meaningful content; it also stripped the element's accessible role entirely (`presentation` instead of `img`). Fixed with `alt={`${name} cover art`}`.

Also hit a real tooling mismatch: the initial `vitest@2` install predates Vite 8 (already pinned in `frontend/package.json`) and silently mis-transformed JSX in test files (`React is not defined` — classic-runtime output with no automatic-runtime injection), even though `@vitejs/plugin-react` was configured correctly. Fixed by upgrading to `vitest@4`, whose peer range (`^6 || ^7 || ^8`) actually covers Vite 8.

**Not fixed, flagged as pre-existing technical debt (out of scope for this milestone, documented in the final report):** `backend/package.json` has a `lint` script but `eslint` isn't an installed devDependency and there's no config file — the script has never actually run. The frontend has ~10 pre-existing ESLint errors in files untouched by this milestone (`SearchPage.jsx`, `NowPlayingPanel.jsx`, `KeyboardContext.jsx`, `PlayerContext.jsx`, `store.js`) — mostly `react-hooks/set-state-in-effect` and a couple of unused-var/fast-refresh warnings that predate Milestone 13.

- `tsc --noEmit` clean (backend). `vite build` clean (frontend, 249 modules). Both test suites green: 53/53 backend, 47/47 frontend.

## Milestone 14 (expanded) — DevOps ✅

A second, larger DevOps pass after the initial Milestone 13 CI/Docker work, covering everything the original pass didn't: nginx, split CI workflows, observability, and git-hook automation.

**Gap analysis findings** (what was actually missing before this pass): frontend's Dockerfile ran the Vite *dev server* in what was nominally a "production" image (no build step, no static hosting); no `.dockerignore` on either project; backend's Dockerfile copied full `node_modules` (incl. devDependencies) into the final image; no non-root user in either container; no nginx anywhere; CI was a single monolithic workflow rather than the requested PR/main/security split; no dependency audit or secret scanning; no structured logging; only a bare `{ status: "ok" }` health check, no separate readiness probe; no git hooks at all (no root `package.json` even existed).

**Docker**: rewrote both Dockerfiles as real multi-stage builds — backend now has `deps`/`build`/`prod-deps`/`runtime` stages (final image has only production dependencies, a non-root `appuser`, and a `HEALTHCHECK` hitting the new `/health` endpoint); frontend now actually builds (`vite build`) and serves the static output via nginx instead of running a dev server in "production." Added `Dockerfile.dev` for both (hot reload, matches what compose's dev override uses) and `.dockerignore` for both.

**nginx**: two configs, not one — `frontend/nginx/nginx.conf` (inside the frontend image: SPA fallback routing, gzip, security headers, long-cache on hashed assets) and top-level `nginx/nginx.conf` (the compose-level reverse proxy: routes `/` to the frontend container, `/api` and `/socket.io` to the backend, single public port). Redis was evaluated per the original request and deliberately **not** added — there's no caching layer, job queue, or shared-session need in the current architecture (sessions live in Postgres, rate limiting is in-process); adding it now would be infrastructure without a consumer. Documented in `docker-compose.yml` itself, not just here.

**docker-compose**: `docker-compose.yml` now represents the production topology (db + backend + frontend + nginx, with healthchecks on backend/frontend); `docker-compose.dev.yml` is a proper override (hot-reload Dockerfiles, bind mounts, disables the nginx service via a compose profile) rather than a second full file to keep in sync.

**Observability**: added `pino`/`pino-http` structured request logging (skipped in the `test` NODE_ENV so test output stays clean), and split the single old `/api/health` into `/health` (liveness — never touches the DB, so a slow DB can't cause an unnecessary process restart) and `/ready` (readiness — does `SELECT 1`, returns 503 if the DB is unreachable, for load-balancer/orchestrator traffic gating). `/api/health` kept as an alias for backwards compatibility. 3 new tests (`tests/health.test.ts`) cover both, including the 503 path — which required teaching the test suite's Prisma mock about `$queryRaw` as a callable tagged-template function, since it hadn't needed one before.

**Automation**: root `package.json` + Husky + lint-staged + commitlint, since none existed before (this also required `git init`-ing the repo — the uploaded zip had no `.git` at all). Pre-commit runs ESLint `--fix` on staged frontend files and a project-wide backend `tsc --noEmit`; commit-msg enforces Conventional Commits. Verified both actually work (a non-conventional message gets rejected, a conventional one passes) rather than just wiring the config and assuming.

**Validation**: 56/56 backend tests still pass (53 + 3 new health tests), `tsc --noEmit` clean, frontend 47/47 tests + `vite build` still clean, all new YAML (compose files + workflows) validated for syntax via PyYAML. **Not verified**: an actual `docker build`/`docker compose up` run — no Docker daemon was available in this sandbox. Dockerfiles and compose files were reviewed by hand for correct multi-stage syntax and stage references; this is real but weaker evidence than an actual build, and is flagged as such rather than glossed over.

## Milestone 15 (expanded) — CI/CD ✅

Replaced the single Milestone-13 `ci.yml` with the three separately-scoped workflows the DevOps request asked for:
- **`pr.yml`**: install → typecheck → test → build, for both projects, on every PR into `main`. Backend lint is absent (nothing to run — see below); frontend lint runs but is non-blocking.
- **`main.yml`**: the same checks, plus a `docker-build` job that builds both production images with `docker/build-push-action` (`push: false`, build-verification only) and runs `docker compose config` against both compose files to catch merge/syntax errors between the base and dev override.
- **`security.yml`**: `npm audit --audit-level=high` for both projects (matrix job) on PR/push/weekly schedule, plus a `gitleaks-action` secret-detection job. Verified `npm audit --audit-level=high` actually passes as of this writing (0 vulnerabilities, both projects) before committing to it as a CI gate — an audit gate that's broken from the moment it's added is worse than no gate.

All three workflow files validated for YAML syntax (parsed cleanly via PyYAML; `on:`/job structure inspected by hand). **Not verified**: an actual run on GitHub's infrastructure — `gitleaks-action` in particular pulls from `ghcr.io` at run time, which isn't reachable from this sandbox, so its correctness is reviewed-by-inspection, not proven-by-execution.

## Milestone 16 — Realistic demo seed data ✅

Replaced the old ~10-row demo seed (2 artists, 2 albums, 8 songs, 2 users) with a proper generator (`@faker-js/faker`) producing: **30 artists, 60 albums, 260 songs, 57 users (55 generated + demo + admin), 110 playlists**, plus liked songs, saved albums, user↔user follows, user↔artist follows, listening history, notifications, and reports — all of it, not a subset. All targets meet or exceed the requested minimums (25/50/250/50/100).

**Idempotency approach**: the fixed `demo@example.com`/`admin@example.com` accounts are always `upsert`ed (safe to re-run indefinitely). The bulk dataset is guarded by a count check — if `Artist` count already meets the target, bulk generation is skipped on a second run (fast no-op) rather than duplicating data; `--force` wipes the bulk dataset (preserving the two fixed accounts) and regenerates it. `faker.seed(42)` keeps output reproducible-*looking* across environments, though true byte-identical reruns aren't the goal here — safety against duplication is.

**Real audio constraint, handled honestly**: only 8 real, playable mp3 files ship with this project. 260 songs is far more than 8 unique files, so songs cycle through the 8 real files (`song${(i % 8) + 1}.mp3`) rather than pointing at audio that doesn't exist — every seeded song is genuinely playable, it's just that audio files repeat. Cover art uses deterministic `picsum.photos` seed URLs (real images, not broken links). Artist/album/song names use `@faker-js/faker`'s `music` module (`faker.music.artist()`/`.album()`/`.songName()`) for actual band/album/track-shaped names rather than lorem-ipsum text — this was caught and fixed mid-pass after an initial version used generic lorem ipsum for album/song titles.

**Real end-to-end verification, not just "should work"**: `prisma generate`/`migrate`/`db seed` cannot run directly in this sandbox (see the Milestone 13 note on `binaries.prisma.sh` being network-blocked — confirmed again here via an explicit `x-deny-reason: host_not_allowed` response). Rather than stopping at "the TypeScript compiles, trust me": PostgreSQL 16 was installed directly into the sandbox (worked around a mirror 404 by downloading the `.deb`s straight from `archive.ubuntu.com` and `dpkg -i`-ing them), the Prisma schema was hand-translated to raw SQL DDL and applied to a real database (proving every table/enum/FK/index in `schema.prisma` is valid), and the seed script's exact generation logic was re-run via the `pg` driver directly (bypassing the blocked Prisma engine) against that real database. Result — genuine row counts from a real Postgres instance, not a projection:

| Table | Count |
|---|---|
| User | 57 |
| Artist | 30 |
| Album | 60 |
| Song | 260 |
| Playlist | 110 |
| PlaylistSong | 1,316 |
| LikedSong | 651 |
| SavedAlbum | 188 |
| Follow | 219 |
| ArtistFollow | 116 |
| History | 1,267 |
| Notification | 115 |
| Report | 15 |

Spot-checked relational integrity directly (`Song JOIN Album JOIN Artist`, `Playlist JOIN User` with track counts) — real artist/album/song names, correct ownership, no orphaned rows. The verification-only SQL/JS files were deleted after use rather than shipped (duplicate logic that would confuse future maintainers); `prisma/seed.ts` itself is the real, shipped artifact and is what this verification was proving out.

**Not verified**: the actual `npx prisma db seed` command running through Prisma's own client (as opposed to the equivalent logic run through raw `pg`) — that specific path is blocked by the same engine-binary issue and would need to be run once in a normal-network environment before fully trusting the exact TypeScript file end-to-end, though the standalone `tsc --noEmit` typecheck of `prisma/seed.ts` is clean and the logic it runs was proven equivalent via the raw-`pg` re-implementation above.

## Milestone 17 — Documentation ✅

`docs/API.md` already existed and already matched the real codebase (verified against actual route files rather than rewritten from scratch) — updated only its health-check section for the new `/health`/`/ready` endpoints. Everything else was net-new: `ARCHITECTURE.md` (frontend/backend layering, auth flow, data-flow walkthrough, realtime), `DATABASE.md` (ER diagram, per-model notes, index rationale, honest optimization-gap notes), `SECURITY.md` (threat model, JWT/password/rate-limit/validation controls, explicitly-labeled known gaps), `DEPLOYMENT.md` (local/Docker/production, including *why* migrations aren't run automatically on container boot), `TESTING.md` (running tests, coverage scope, debugging tips including the exact `jest.mock` ordering gotcha this project hit), and `CONTRIBUTING.md` (coding standards, Conventional Commits, branch strategy). `README.md` rewritten portfolio-style with a feature list, architecture diagram, screenshots placeholder (explicitly marked as not-yet-filled-in, not faked), and a documentation index.

**Caught a real documentation-accuracy bug while writing it**: an early draft of `ARCHITECTURE.md` described the notification system as covering "new follower, playlist liked, etc." — checking the actual controllers found that `PLAYLIST_LIKE` and `SYSTEM` are defined in the `NotificationType` enum but **nothing in the codebase ever creates a notification of those types** — only `NEW_FOLLOWER` is wired to a real trigger (`userController.followUser`). Corrected before shipping rather than leaving an aspirational description in place; this is exactly the "no fictional features documented" requirement in practice, not just as a stated intention.

## Milestone 18 — Production Readiness Audit

This is a code-review-based audit, not a live browser QA pass — there's no browser or Docker daemon in this sandbox, so "verify the login form" means "read the component and its tests," not "click through it in Chrome." Where something was actually executed (tests, builds, the real-Postgres seed run), that's called out explicitly; where it's inspection-only, that's called out too.

### System-by-system findings

**Frontend** — Routing is real React Router with route-based code-splitting already in place (`React.lazy`/`Suspense` per route in `Display.jsx` — confirmed in the build output as separate chunks per page, not a single bundle). Forms (`LoginPage`) are tested end-to-end at the component level (render, typing, submit, loading state, error state) — other forms (`SignupPage`, playlist creation, etc.) exist in code and follow the same pattern but aren't test-covered. Modals/dropdowns (queue panel, now-playing panel, device picker in `App.jsx`) are implemented but untested. No visual/responsive QA was performed (would need a real browser); Tailwind responsive classes are used throughout by inspection.

**Backend** — Layering is consistent (routes → controllers → services/config, no logic in routes). Every mutating endpoint reviewed uses Zod validation before touching Prisma. Ownership/permission checks are enforced server-side and test-covered for playlists and admin RBAC specifically; other resources (library, reports) follow the same `req.user.id` pattern by inspection but aren't test-covered.

**Authentication** — Signup/login/logout/refresh/forgot-password/reset-password/verify-email endpoints all exist and were reviewed line-by-line (see `docs/SECURITY.md`). `requireAuth`/`requireRole`/`optionalAuth` are unit-tested directly, including the DB-failure-vs-invalid-token regression. Full signup→verify-email→login flow was not executed live (needs a real DB + email delivery, neither available here).

**Music features** — Playback/queue/shuffle/repeat state management (`playerSlice.js`) is implemented and persisted to localStorage; not covered by any test (would need a real `<audio>` element, which jsdom doesn't implement meaningfully). Search, library, and recommendations endpoints exist server-side and were reviewed for correctness; only library/playlist ownership paths are test-covered.

**Admin features** — User ban/role management, content CRUD, playlist moderation, and report review all exist and are gated by the same `requireRole('ADMIN')` middleware, which is directly tested (including the "banned admin still gets 403" edge case). Analytics endpoint reviewed, not test-covered.

**Database** — Migrations are Prisma-managed (`prisma/schema.prisma` is the single source of truth). Every table, enum, FK, and index in the real schema was validated by hand-translating it to raw SQL and applying it to a genuine PostgreSQL 16 instance (see Milestone 16) — this is real, executed verification, not a read-through. Constraint behavior (unique constraints, cascade deletes) was exercised by the actual 260-song/110-playlist seed run succeeding without a single constraint violation.

**Performance** — Main JS bundle: ~334KB / ~117KB gzipped (`vite build` output), plus route-level code-splitting already reducing initial load beyond that. No server-side caching layer (deliberate — see Milestone 14's Redis note); no CDN configuration (out of scope, would be added at the hosting layer). Query patterns reviewed: N+1s weren't found in the controllers read, but this wasn't load-tested.

**Security** — See `docs/SECURITY.md` in full. Headline items: bcrypt(12) password hashing, hashed-not-raw refresh tokens and reset tokens, refresh rotation, live ban enforcement, Zod validation everywhere, Prisma parameterized queries (no raw SQL string concatenation anywhere in app code), `helmet()` + CORS locked to `CLIENT_URL`, tiered rate limiting. Gaps: no tuned CSP, no dedicated CSRF token (mitigated by the auth-header + sameSite-cookie combination, documented as a design choice), no backend static analysis tooling, in-process (not distributed) rate limiting.

**Testing** — 103 tests total (56 backend + 47 frontend), all passing as of the last run in this pass. Coverage is real but narrow: backend covers auth/RBAC/playlist-ownership/error-handling/tokens/health thoroughly; most other controllers are untested. Frontend covers the utilities/hooks/interceptors plus two page-level suites; most pages/components are untested.

### Scores

Scored 0–100 against what a genuinely production-hardened version of *this specific app* would look like — not against "could this run Spotify's real traffic," which would make every number meaningless.

| Score | Value | Evidence |
|---|---|---|
| **Production readiness** | 62/100 | Real auth/RBAC/ownership enforcement, structured logging, health/readiness probes, and a reviewed (if unexecuted) Docker/nginx topology are genuine production-shaped foundations. Held back by: Docker never actually built in any environment, no distributed rate limiting or Socket.IO multi-instance support (fine for one replica, not for real horizontal scaling), no tuned CSP, migrations require a manual step by design (correct call, but means a real deploy runbook doesn't exist yet beyond this doc). |
| **Maintainability** | 70/100 | Consistent layering (routes/controllers/services), Zod validation everywhere, TypeScript strict mode on the backend, now-comprehensive docs (this file plus 6 new docs), Conventional Commits + git hooks enforcing message quality and pre-commit checks. Held back by: zero backend ESLint (a real gap, not a style nitpick — nothing catches unused imports, accidental `any`, or common footguns beyond what `tsc --noEmit` catches), frontend has ~9 unaddressed pre-existing lint errors, and test coverage is narrow enough that a maintainer can't safely refactor most controllers without manual re-verification. |
| **Security** | 68/100 | The controls that exist are genuinely correct, not superficial (hashed tokens not raw, live ban enforcement not just at login, rotation not just expiry, anti-enumeration responses, parameterized queries throughout). Held back by: no CSP tuning, no CSRF token (defensible but undocumented-until-now design choice, now documented), backend has no SAST/lint tooling at all, and the secret-scanning CI job has never actually run against a real push to confirm it works as configured. |
| **Performance** | 65/100 | Route-level code-splitting was already in place (a real, non-trivial thing to get right, and it was already done — not something this pass added). Reasonable bundle size for a full player+admin app. Held back by: no caching layer anywhere (every request hits Postgres directly), no load testing of any kind, N+1 review was by-inspection only, and the `Song`/`Album` search is a `contains` filter that won't scale past a few thousand rows (documented honestly in `docs/DATABASE.md` rather than left as a silent landmine). |
| **Resume/portfolio project score** | 78/100 | This is a genuinely unusual portfolio piece in that it has real tests (103, not a token 3), a real CI pipeline, a real seed dataset sized like an actual catalog, and documentation that's been fact-checked against the actual code (the caught `PLAYLIST_LIKE` inaccuracy is exactly the kind of diligence that's rare in portfolio projects and worth calling out to an interviewer). Held back by: screenshots aren't filled in yet, Docker has never actually been run, and a chunk of "features" (recommendations, notifications beyond new-follower) are more scaffolded than deeply tested — an interviewer who digs into the untested 70% of controllers will find real gaps, so this is a strong *foundation* to talk through, not a finished showpiece to present as flawless. |
| **Portfolio score** | 78/100 | Same basis as above — duplicated because the request asked for both a "resume project score" and a "portfolio score" as separate line items; there's no meaningful distinction to draw between them for a single personal project like this one, so the same evidence applies to both. |

### What would need to happen before "production-ready" is not an overstatement
1. Actually run `docker compose up --build` once, for real, and fix whatever that surfaces (there will be something — untested Dockerfiles almost always have at least one small issue on first real build).
2. Add backend ESLint (or an equivalent) — this is the single highest-leverage maintainability fix available and was explicitly identified, not just left unaddressed by omission.
3. Expand test coverage to the untested controllers (songs, albums, artists, library, recommendations, notifications, reports, user profile) — the pattern is already established (see `tests/playlistOwnership.test.ts`), it's a matter of volume, not a new approach to invent.
4. Load-test the search endpoints and add full-text search before catalog size grows past what a `contains` filter can handle.
5. If deploying to more than one backend replica, add the Socket.IO Redis adapter and move rate limiting to a shared store — both are called out as specific, known gaps rather than vague "scale it later" hand-waving.

