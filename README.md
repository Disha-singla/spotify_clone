# Spotify Clone — Full-Stack Rebuild

A production-shaped rebuild of a Spotify-style music app: React frontend, Node/Express + TypeScript API, PostgreSQL via Prisma, real-time notifications over Socket.IO, an admin panel, and a full test/CI/Docker pipeline behind it.

## Status
All 17 planned phases/milestones are complete or verified to the extent this sandbox environment allows (Docker builds and a live Postgres seed run have specific, documented verification gaps — see `docs/ROADMAP.md` and the final delivery report for exactly what was and wasn't executed). Not a toy CRUD demo: real auth token rotation, real ownership/RBAC enforcement backed by tests, a real (if scoped) CI pipeline, and a seed dataset sized like an actual catalog (30 artists / 260 songs / 110 playlists / 57 users) rather than three placeholder rows.

## Feature list
- **Auth**: signup/login/logout, access+refresh JWT rotation, email verification, forgot/reset password, account deletion, role system (USER/ARTIST/ADMIN)
- **Music catalog**: artists, albums, songs — server-side search and pagination
- **Playlists**: full CRUD, ownership enforcement, cover image upload, reordering, public/private visibility
- **Library**: liked songs, saved albums, followed artists, listening history
- **Recommendations**: content-based heuristics ("similar to this song/artist", "for you")
- **Social**: user-to-user follows, artist follows
- **Real-time**: Socket.IO-delivered notifications (new follower today; the schema reserves room for more)
- **Admin panel**: user management (ban/role change), content CRUD, playlist moderation, report review, analytics dashboard
- **Reports**: users can report content; admins review/resolve
- **Player**: real audio playback, queue, shuffle/repeat, persisted across reloads

## Screenshots
_Not included in this pass — add screenshots of the login page, home/browse view, an open playlist, the now-playing bar, and the admin dashboard here before publishing this as a portfolio piece. Placeholder:_

| Login | Browse | Playlist | Admin |
|---|---|---|---|
| _screenshot_ | _screenshot_ | _screenshot_ | _screenshot_ |

## Architecture overview
React SPA ↔ Express/TypeScript REST API ↔ PostgreSQL (Prisma), plus a Socket.IO channel for realtime push. Full detail, including the auth flow and data-flow walkthrough, in **`docs/ARCHITECTURE.md`**.

```
Browser ──HTTP/WS──► nginx (reverse proxy, prod topology) ──► frontend (static, nginx) 
                                                          └──► backend (Express) ──► PostgreSQL
```

## What's in this package
```
spotify-clone/
├── backend/                 # Node + Express + TypeScript + Prisma API
│   ├── src/                 # routes → controllers → services/config
│   ├── prisma/schema.prisma
│   ├── prisma/seed.ts       # idempotent demo-data generator (see docs/DATABASE.md)
│   ├── tests/                # Jest + Supertest, 56 tests
│   ├── Dockerfile            # production (multi-stage, non-root, healthcheck)
│   ├── Dockerfile.dev        # development (hot reload)
│   └── .env.example
├── frontend/                 # React (Vite) SPA
│   ├── src/
│   │   ├── api/               # React Query hooks per resource
│   │   ├── lib/                # axios client + token handling
│   │   ├── pages/               # route-level components
│   │   └── ...                   # player/UI components
│   ├── tests/                  # Vitest + RTL, 47 tests
│   ├── nginx/nginx.conf         # SPA routing + compression + security headers
│   ├── Dockerfile               # production (nginx-served static build)
│   ├── Dockerfile.dev           # development (Vite dev server)
│   └── .env.example
├── nginx/nginx.conf           # compose-level reverse proxy (routes / and /api)
├── docker-compose.yml         # db + backend + frontend + nginx (production topology)
├── docker-compose.dev.yml     # dev override: hot reload, no reverse proxy
├── .github/workflows/         # pr.yml, main.yml, security.yml
├── .husky/                    # pre-commit (lint-staged), commit-msg (commitlint)
└── docs/
    ├── ROADMAP.md              # living milestone/phase tracker
    ├── ARCHITECTURE.md
    ├── DATABASE.md
    ├── API.md
    ├── SECURITY.md
    ├── DEPLOYMENT.md
    ├── TESTING.md
    └── CONTRIBUTING.md
```

## Setup guide

### Local, no Docker
```bash
# Backend
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed        # 30 artists / 60 albums / 260 songs / 57 users / 110 playlists
npm run dev                 # http://localhost:4000

# Frontend (separate terminal)
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:4000/api
npm install
npm run dev                  # http://localhost:5173
```

### Docker
```bash
docker compose up --build                  # production-style topology → http://localhost:8080
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run prisma:seed

# or, for hot-reload local development instead:
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```
Full deployment guide (including production beyond a single compose stack): **`docs/DEPLOYMENT.md`**.

## Demo credentials (after seeding)
- `demo@example.com` / `Password123!`
- `admin@example.com` / `Password123!` (role: ADMIN — profile menu → Admin)

Seeded non-fixed users share the same password for demo convenience; none of them are email-verified (no verification token was actually issued for synthetic accounts). To exercise the verification/reset flows, sign up a fresh account through the app — without `RESEND_API_KEY` set, the email body prints to the backend console instead of sending for real.

## Testing
```bash
cd backend && npm test              # Jest + Supertest, 56 tests, no real DB needed (Prisma is mocked)
cd frontend && npm test             # Vitest + React Testing Library, 47 tests
```
Runs in CI on every PR and push to `main`. Full breakdown, coverage notes, and debugging tips: **`docs/TESTING.md`**.

## Documentation index
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — frontend/backend architecture, auth flow, data flow, realtime
- [`docs/DATABASE.md`](docs/DATABASE.md) — schema, relationships, indexes, ER diagram, optimization notes
- [`docs/API.md`](docs/API.md) — every endpoint, grouped by resource
- [`docs/SECURITY.md`](docs/SECURITY.md) — threat model, JWT/password/rate-limiting/validation controls, known gaps
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — local/Docker/production deployment
- [`docs/TESTING.md`](docs/TESTING.md) — running tests, what's covered, debugging
- [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) — coding standards, commit conventions, branch strategy
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — the full build history, phase by phase, including bugs found and environment limitations hit along the way

## Honest caveats (read before treating this as "done")
- Docker builds are reviewed for correctness but **not executed** in the environment this was built in (no Docker daemon available) — verify with a real `docker compose up --build` before relying on it.
- Backend has no ESLint configured despite a `lint` script existing in `package.json` — pre-existing gap, not fixed in this pass (see `docs/CONTRIBUTING.md`).
- Frontend has ~9 pre-existing ESLint errors in files unrelated to any of this work, left as-is rather than fixed opportunistically in an unrelated pass.
- See `docs/ROADMAP.md`'s final phase for a full, scored production-readiness audit with evidence per score, including what would need to happen before this is genuinely production-ready rather than production-*shaped*.
