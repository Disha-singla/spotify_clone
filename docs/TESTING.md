# Testing

## Running tests

```bash
# Backend — Jest + ts-jest + Supertest, 56 tests, no real database needed
cd backend
npm test                    # runs once, with coverage (jest.config.js has collectCoverage: true)

# Frontend — Vitest + React Testing Library, 47 tests
cd frontend
npm test                    # runs once
npm run test:watch          # watch mode, for active development
npm run test:coverage       # with a coverage report
```

Both suites also run in CI on every pull request (`.github/workflows/pr.yml`) and on `main` (`main.yml`).

## What's covered
See `docs/ROADMAP.md` (Milestone 13) for the full breakdown by file. Short version:
- **Backend**: JWT sign/verify, the error-handling middleware, `requireAuth`/`requireRole`/`optionalAuth` (including a regression test locking in a real bug fix — a DB failure during auth no longer gets mislabeled as "invalid token"), admin RBAC end-to-end via Supertest, playlist ownership enforcement end-to-end, and the `/health`/`/ready` observability endpoints.
- **Frontend**: the song-data adapter, the in-memory token holder, the axios client's auth interceptors (including the 401→refresh→retry-once flow), the auth Redux slice, two hooks (`useDebounce`, `useSearchHistory`), and two "critical page" render suites (`LoginPage`, `SongItem`).

## What's *not* covered (be aware before assuming full confidence)
Backend controllers beyond auth/admin/playlist (songs, albums, artists, library, recommendations, notifications, reports, user profile) have no automated test coverage yet. Most frontend components/pages beyond the two named above are untested. Coverage numbers reflect this honestly — run `npm run test:coverage` (frontend) or check the table Jest prints (backend) rather than assuming "tests pass" means "everything is covered."

## How the backend tests avoid needing a real database
`backend/tests/__mocks__/prisma.ts` is a Proxy-based deep mock: the first time a test touches `prisma.<model>.<method>`, the proxy lazily creates a `jest.fn()` for it and remembers it, so `.mockResolvedValue(...)` set in one test doesn't need the mock file updated every time a controller starts calling a new Prisma method. Every backend test file does:
```ts
import { prismaMock, resetPrismaMock } from "./__mocks__/prisma";
jest.mock("../src/config/prisma", () => ({ prisma: prismaMock }));
// ...then normal imports of supertest/createApp/etc.
afterEach(() => resetPrismaMock());
```
The `jest.mock(...)` call has to come before the imports that transitively pull in `config/prisma` (ts-jest doesn't hoist `jest.mock` calls above imports the way babel-jest does) — get the ordering wrong and the real (unmocked) Prisma client gets wired in instead, which will surface as a connection error, not a silent pass.

## Debugging a failing test
- **Backend**: `cd backend && npx jest tests/playlistOwnership.test.ts -t "returns 403"` to run one file/one test by name. `--verbose` for full describe/it output (already on by default per `jest.config.js`).
- **Frontend**: `cd frontend && npx vitest run tests/pages/LoginPage.test.jsx` for one file. RTL's `screen.debug()` inside a test prints the current DOM, which is usually faster than guessing why a query didn't match.
- If a frontend test fails with `React is not defined` or similar module-resolution errors after a dependency change, check `vitest`'s version against the pinned `vite` version in `package.json` — this project hit exactly that mismatch once (see `docs/ROADMAP.md` Milestone 13 notes) and the fix was aligning major versions, not changing test code.
- If a backend test unexpectedly hits a real database / hangs on a connection, it's almost always the `jest.mock` ordering issue described above — check that it's the first thing in the file, before any import of `supertest`/`createApp`/a controller.

## Known environment limitation (this sandbox, not the app)
Prisma's query-engine binary is fetched from `binaries.prisma.sh` at `prisma generate` time, which isn't reachable from the sandbox this project was built in (only a fixed allowlist of registries is reachable). This doesn't affect the test suites above (Prisma is fully mocked in backend tests; the frontend doesn't touch Prisma at all) — it only matters if you try to run `prisma generate`/`migrate`/`db seed` for real in the same restricted environment. In a normal CI runner or local machine with open internet access, this is a non-issue. See `docs/ROADMAP.md` Phase 15 for how the seed script's actual data volumes were verified anyway (a real Postgres instance was installed and used directly, working around the specific missing binary rather than skipping verification).
