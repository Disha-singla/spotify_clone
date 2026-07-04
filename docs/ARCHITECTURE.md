# Architecture

## Overview
A two-tier application: a React SPA (frontend) talking to a Node/Express REST API (backend) backed by PostgreSQL via Prisma, with a Socket.IO channel for realtime notifications. In the docker-compose topology, an nginx reverse proxy sits in front of both.

```
┌─────────────┐      HTTP/WS       ┌──────────────┐     SQL      ┌────────────┐
│   Browser   │ ─────────────────► │  nginx (proxy)│             │            │
│  React SPA  │ ◄───────────────── │  /  → frontend│             │            │
└─────────────┘                    │  /api → backend│──────────► │ PostgreSQL │
                                    └──────────────┘  Prisma      │            │
                                           │                       └────────────┘
                                           │ Socket.IO (same origin, /socket.io)
                                           ▼
                                    connected clients
```

## Frontend architecture
- **Stack**: React 19 + Vite, Redux Toolkit for client state (auth session, player/queue state), TanStack React Query for server state (playlists, songs, albums — anything that comes from the API), react-router-dom for routing, Tailwind for styling.
- **State split**: Redux owns things the UI needs synchronously and globally (current track, playback status, liked-songs cache for instant UI feedback, auth user). React Query owns anything fetched from the backend — it handles caching, refetching, and invalidation (e.g. creating a playlist invalidates the user's playlist list query) so components don't hand-roll loading/error state for every API call.
- **API layer** (`src/api/*.js`): one file per resource, each exporting React Query hooks (`useLogin`, `usePlaylist`, `useSongs`, etc.) that wrap `apiClient` calls. Components never call `apiClient` directly — they go through these hooks, which is what keeps cache invalidation consistent (a mutation hook knows which query keys it should invalidate; a raw component wouldn't).
- **`lib/apiClient.js`**: a single axios instance with two interceptors:
  - Request: attaches `Authorization: Bearer <token>` from `lib/tokenHolder.js` (an in-memory-only value — never localStorage, so an XSS payload can't read it off disk).
  - Response: on a 401 from any non-`/auth/*` endpoint, transparently calls `/auth/refresh` once and retries the original request; if refresh itself fails, clears the token and emits a `logout` auth event that the Redux auth slice listens for.
- **Context providers** (`src/context/*.jsx`): `PlayerContextProvider` owns the actual `<audio>` element and playback controls (play/pause/seek/queue advance); `SocketConnection` owns the Socket.IO client lifecycle; `AuthBootstrap` fires the initial `/auth/refresh` attempt on page load so a returning user doesn't have to log in again just because the in-memory access token was lost on refresh.

## Backend architecture
- **Stack**: Express + TypeScript, Prisma ORM over PostgreSQL, JWT auth (access + refresh), Zod for request validation, Socket.IO for realtime push.
- **Layering**: `routes/` (just wires HTTP verbs/paths to controllers + middleware, no logic) → `controllers/` (request/response handling, validation, calls Prisma) → `services/` (external integrations: Cloudinary uploads, email sending) → `config/` (env parsing, Prisma client singleton, logger). There's no separate "repository" layer between controllers and Prisma — Prisma's query builder already is that abstraction, and adding another layer on top would just be indirection without a second implementation to swap in.
- **`middleware/auth.ts`**: `requireAuth` verifies the JWT, then does a live DB lookup to check `isBanned` (a banned user's still-valid JWT is rejected immediately, not just at next login) and attaches `req.user`. `requireRole(...)` gates by role. `optionalAuth` attaches `req.user` if a valid token is present but never rejects — used on routes that behave differently for authed vs anonymous callers (e.g. playlist visibility).
- **`middleware/error.ts`**: a single `errorHandler` at the end of the middleware chain turns `AppError` (expected, has a status code), `ZodError` (validation), and anything else (unexpected → 500, logged, message not leaked) into a consistent `{ error, details }` JSON shape. `asyncHandler` wraps every async controller so a rejected promise reaches `errorHandler` via `next(err)` instead of crashing the process (Express 4 doesn't auto-catch async rejections).
- **Observability**: `pino` structured request logging (method/path/status/duration/request id), skipped in the `test` environment. `/health` (liveness, no DB touch) and `/ready` (readiness, does `SELECT 1`) as separate concerns — a slow DB should fail readiness (pull the instance out of a load balancer's rotation) without failing liveness (which would restart the process needlessly).

## Authentication flow
1. **Signup/login** → server issues a short-lived JWT **access token** (returned in the response body, kept in memory on the client) and a long-lived **refresh token** (set as an `httpOnly`, `sameSite=lax` cookie scoped to `/api/auth` — never readable by JS, so an XSS bug can't steal it directly). The refresh token's hash (not the raw value) is stored server-side in a `Session` row so it can be revoked.
2. **Authenticated requests** send the access token as `Authorization: Bearer <token>`. `requireAuth` verifies it, checks the ban flag, and attaches `req.user`.
3. **Access token expiry** → the frontend's response interceptor catches the 401, calls `POST /auth/refresh` (cookie sent automatically), gets a new access token, and retries the original request — the user never notices. The refresh endpoint also **rotates** the refresh token (revokes the old `Session` row, issues a new one), so a leaked-but-unused old refresh token stops working the moment a legitimate refresh happens.
4. **Logout** revokes the current session's refresh token server-side and clears the cookie client-side.
5. **Password change / reset** revokes *all* sessions for that user, forcing re-login everywhere — the assumption being that a password change often follows a suspected compromise.

## Data flow (example: adding a song to a playlist)
`SongItem` (or similar UI) → `useAddSongToPlaylist(playlistId)` mutation hook → `apiClient.post('/playlists/:id/songs', { songId })` → `requireAuth` middleware → `playlistController.addSongToPlaylist` (ownership check via `getOwnedPlaylistOrThrow`, then validates the song exists, checks for a duplicate, computes the next `position`) → Prisma writes a `PlaylistSong` row → response → React Query's `onSuccess` invalidates the `['playlists', id]` and `['playlists', 'user']` query keys → any component reading that playlist refetches and re-renders with the new track.

## Realtime architecture
- Socket.IO server (`src/realtime/socket.ts`) attaches to the same HTTP server as Express. On connection, a client authenticates by sending its access token; the server verifies it the same way `requireAuth` does and joins that socket to a per-user room (`user:<id>`).
- Server-side events that should notify a user are both persisted as a `Notification` row (so it's there on next login even if the client wasn't connected) **and** emitted to `user:<id>` if that user has an active socket, for instant in-app delivery. As of this codebase, the only wired trigger is a new follower (`userController.followUser`); `NotificationType` also defines `PLAYLIST_LIKE` and `SYSTEM` in the schema, but nothing currently creates notifications of those types — they're reserved for features that haven't been built yet, not working paths. Don't be misled by the seed data script generating random `PLAYLIST_LIKE`/`SYSTEM` rows for demo purposes — that's exercising the schema, not simulating a real trigger.
- The frontend's `SocketConnection` context owns the client instance and re-establishes the connection on reconnect/token refresh; `NotificationBell` subscribes to the relevant event and invalidates the notifications query when one arrives, rather than maintaining a separate realtime-only state tree.
