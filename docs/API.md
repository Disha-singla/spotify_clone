# API Documentation

Base URL (dev): `http://localhost:4000/api`

All authenticated routes require header: `Authorization: Bearer <accessToken>`
Refresh token is stored in an httpOnly cookie scoped to `/api/auth`, set automatically on login/signup/refresh.

## Auth

### POST /auth/signup
Body: `{ email, username, password, displayName }`
201 → `{ accessToken, user }` + sets refresh cookie

### POST /auth/login
Body: `{ emailOrUsername, password }`
200 → `{ accessToken, user }` + sets refresh cookie
Rate limited: 20 requests / 15 min per IP.

### POST /auth/refresh
No body (reads refresh cookie). Rotates the refresh token (old one revoked).
200 → `{ accessToken }`

### POST /auth/logout
Revokes current session's refresh token, clears cookie. 204.

### GET /auth/me
Requires auth. 200 → `{ user }`

### PATCH /auth/password
Requires auth. Body: `{ currentPassword, newPassword }`. Revokes all sessions on success. 204.

### DELETE /auth/account
Requires auth. Deletes the user (cascades to playlists/likes/etc). 204.

## Error shape
```json
{ "error": "message", "details": { } }
```

## Health & readiness
`GET /health` → `{ status: "ok", uptimeSeconds, timestamp }` — liveness probe, doesn't touch the database.
`GET /ready` → `{ status: "ready", database: "up" }` (200) or `{ status: "not ready", database: "down", error }` (503) — readiness probe, checks DB connectivity via `SELECT 1`.
`GET /api/health` → kept for backwards compatibility with existing callers, same as `/health`.

### POST /auth/verify-email
Body: `{ token }`. 204 on success.

### POST /auth/resend-verification
Body: `{ email }`. Always 204 (anti-enumeration).

### POST /auth/forgot-password
Body: `{ email }`. Always 204 (anti-enumeration). Sends reset email if account exists.

### POST /auth/reset-password
Body: `{ token, newPassword }`. Revokes all sessions on success. 204.

## Users

### GET /users/:username
Public profile + follower/following/playlist counts. If authed, includes `isFollowing`/`isSelf`.

### PATCH /users/me
Requires auth. Body: `{ displayName?, bio? }`

### GET /users/me/settings
### PATCH /users/me/settings
Requires auth. Body: any subset of `{ theme, autoplay, explicitContent, emailNotifications }`. Merged into stored preferences JSON.

### POST /users/me/avatar
Requires auth. `multipart/form-data`, field name `avatar`. Max 5MB, JPEG/PNG/WebP. Requires Cloudinary env vars configured — returns 503 otherwise.

### POST /users/:username/follow
### DELETE /users/:username/follow
Requires auth. Idempotent.

## Playlists

### POST /playlists
Requires auth. Body: `{ title, description?, isPublic? }`

### GET /playlists/:id
Public if `isPublic`, otherwise owner-only (403 for others).

### GET /playlists/user/:username
Owner sees all their playlists; others see only public ones.

### PATCH /playlists/:id
### DELETE /playlists/:id
Owner only (403 otherwise).

### POST /playlists/:id/cover
Owner only. `multipart/form-data`, field name `cover`.

### POST /playlists/:id/songs
Body: `{ songId }`. 409 if already present.

### DELETE /playlists/:id/songs/:songId

### PUT /playlists/:id/songs/order
Body: `{ songIds: [...] }` — must be exactly the playlist's current song IDs in new order.

## Songs (read-only catalog, pulled forward from Milestone 9)

### GET /songs?q=&page=&pageSize=
Search by title/genre/artist name. `pageSize` max 50.
200 → `{ songs, total, page, pageSize, totalPages }`

### GET /songs/:id

## Library

All routes require auth.

### GET /library/songs — liked songs, most recent first
### PUT /library/songs/:songId — like (idempotent)
### DELETE /library/songs/:songId — unlike (idempotent)

### GET /library/albums — saved albums
### PUT /library/albums/:albumId
### DELETE /library/albums/:albumId

### GET /library/artists — followed artists
### PUT /library/artists/:artistId
### DELETE /library/artists/:artistId

### GET /library/history — last 50 plays, deduped by song
### POST /library/history — body `{ songId }`, records a play and increments the song's play count. Self-prunes to the most recent 200 plays per user.

## Albums (read-only catalog)

### GET /albums?q=&page=&pageSize=
Search by title/artist name. 200 → `{ albums, total, page, pageSize, totalPages }`

### GET /albums/:id
Includes full track list.

---
_Search is covered by `GET /songs?q=` + `GET /albums?q=` — no separate `/search` endpoint._

## Recommendations (content-based heuristics, not ML)

### GET /recommendations/songs/:id/similar
Same artist or genre as the seed song, ranked by play count.

### GET /recommendations/artists/:id/similar
Artists sharing a genre with the seed artist, ranked by matching song count.

### GET /recommendations/for-you
Requires auth. Weighted by the user's liked songs + recent plays; falls back to catalog-wide most-played for cold start. 200 → `{ songs, basedOn: string[] }` (`basedOn` is the genres it used).

## Notifications

All routes require auth.

### GET /notifications
200 → `{ notifications, unreadCount }` (most recent 30)

### PATCH /notifications/:id/read
### PATCH /notifications/read-all

## WebSocket (Socket.IO)

Connect to the backend origin (not `/api`) with `auth: { token: <accessToken> }` in the handshake. Connections without a valid token are rejected at handshake time.

```js
import { io } from "socket.io-client";
const socket = io("http://localhost:4000", { auth: { token: accessToken } });
socket.on("notification", (notification) => { /* same shape as GET /notifications rows */ });
```

Currently emitted events: `notification` (new follower, more types as Notification-producing features are added).

## Artists (read-only catalog)

### GET /artists — list all, alphabetical
### GET /artists/:id — includes albums + songs

## Reports

### POST /reports
Requires auth. Body: `{ targetType: "SONG"|"ALBUM"|"ARTIST"|"PLAYLIST"|"USER", targetId, reason }`

## Admin

All routes require auth + `role: ADMIN`.

### GET /admin/analytics
Counts (users/songs/albums/artists/playlists/plays/unresolved reports) + top 5 songs by play count.

### GET /admin/users?q=&page=&pageSize=
### PATCH /admin/users/:id — body `{ role?, isBanned? }`. Banning revokes all sessions immediately. Can't modify your own account.
### DELETE /admin/users/:id — can't delete your own account here (use `/auth/account`).

### POST/PATCH/DELETE /admin/songs(/:id)
### POST/PATCH/DELETE /admin/artists(/:id)
### POST/PATCH/DELETE /admin/albums(/:id)

### GET /admin/playlists?q=&page=&pageSize= — every playlist, any owner
### DELETE /admin/playlists/:id — moderation delete, bypasses ownership

### GET /admin/reports
### PATCH /admin/reports/:id/resolve
