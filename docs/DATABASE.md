# Database

PostgreSQL via Prisma. Schema source of truth: `backend/prisma/schema.prisma`.

## Entity-relationship diagram

```
User ──< Session
User ──< Follow >── User            (self-referential, followerId/followedId)
User ──< ArtistFollow >── Artist
User ──< Playlist ──< PlaylistSong >── Song
User ──< LikedSong >── Song
User ──< SavedAlbum >── Album
User ──< History >── Song
User ──< Notification
User ──< Report
User ──< VerificationToken

Artist ──< Album ──< Song
Artist ──< Song                      (Song.artistId is also direct, not only via Album)
```

Read `A ──< B` as "one A has many B". `>──` on both ends of a line (e.g. `Follow`, `ArtistFollow`, `PlaylistSong`, `LikedSong`, `SavedAlbum`) marks a join table implementing a many-to-many relationship with its own metadata (usually just `createdAt`/`position`).

## Models

| Model | Purpose | Notable columns |
|---|---|---|
| `User` | Account record | `role` (USER/ARTIST/ADMIN), `isBanned`, `emailVerified`, `preferences` (JSON, currently unused by any endpoint — reserved) |
| `Session` | One row per issued refresh token | `refreshToken` stores a SHA-256 hash, never the raw token; `revoked` flag for logout/rotation |
| `Follow` | User follows user | Composite PK `(followerId, followedId)` — a row's existence *is* the fact, no separate id needed |
| `Artist` | Catalog artist | — |
| `ArtistFollow` | User follows artist | Composite PK `(userId, artistId)` |
| `Album` | Catalog album | `featured` flag drives the admin "featured content" view |
| `Song` | Catalog track | `albumId` is nullable (a single can exist without an album); `playCount` incremented by `POST /library/history` |
| `Playlist` | User-owned playlist | `isPublic` gates visibility for non-owners |
| `PlaylistSong` | Track within a playlist | `position` (integer) defines order; unique on `(playlistId, songId)` — a song can't be added twice to the same playlist |
| `LikedSong` | User's liked-songs library | Unique on `(userId, songId)` |
| `SavedAlbum` | User's saved albums | Unique on `(userId, albumId)` |
| `History` | Play history | No unique constraint — the same song can appear many times, once per play |
| `Notification` | In-app notification | `type` enum (`NEW_FOLLOWER`/`PLAYLIST_LIKE`/`SYSTEM`) — see `docs/ARCHITECTURE.md` for which are actually wired to a trigger today |
| `Report` | User-submitted content report | `targetType`/`targetId` is a loose polymorphic reference (not an FK) since a report can target different entity types; validated at the application layer, not the DB layer |
| `VerificationToken` | Email verification / password reset tokens | `tokenHash` stores a hash of the raw token (same pattern as `Session.refreshToken`) so a DB leak alone doesn't hand out usable tokens |

## Cascade behavior
Every child-of-`User` relation (`Playlist`, `LikedSong`, `SavedAlbum`, `History`, `Session`, `Notification`, `Report`, `VerificationToken`, `Follow`, `ArtistFollow`) is `onDelete: Cascade` — deleting a user (`DELETE /auth/account`) cleans up everything that belongs to them in one operation rather than leaving orphaned rows. `Song.albumId` is `onDelete: SetNull` instead: deleting an album shouldn't delete its songs, just detach them.

## Indexes and why they're there
- `User(email)`, `User(username)` — both are also `@unique`, so these explicit indexes are somewhat redundant (a unique constraint already creates an index in Postgres); harmless, but worth knowing they're not adding anything beyond what `@unique` already provides.
- `Session(userId)`, `Playlist(ownerId)`, `LikedSong(userId)`, `SavedAlbum(userId)`, `Album(artistId)`, `Song(artistId)`, `Song(albumId)` — every one-to-many FK gets an index on the FK column, since every "show me all X for this Y" query (a user's playlists, an artist's songs, an album's tracks) filters on exactly that column.
- `Song(title)` — supports `GET /songs?q=` search (see optimization notes below on its limits).
- `History(userId, playedAt)` and `Notification(userId, read)` — composite indexes matching the actual query shape (`WHERE userId = ? ORDER BY playedAt DESC` and `WHERE userId = ? AND read = false`), not just single-column indexes.
- `Report(reporterId)`, `Report(resolved)` — support the admin reports list filtering by either.

## Optimization notes / known limitations
- **Search is not full-text**: `GET /songs?q=` and `GET /albums?q=` do a case-insensitive `contains` match against `title`. A plain B-tree index doesn't meaningfully help a `%foo%` pattern — fine at seed-data scale (a few hundred songs), but a real catalog would want Postgres full-text search (`tsvector`/`tsquery` + a GIN index) or an external search service.
- **`Report.targetId` has no FK**: intentional (it references different tables depending on `targetType`), but it means the database can't enforce that a report's target still exists — that's left to the application, and nothing currently prunes reports whose target was since deleted.
- **No connection pooling layer**: Prisma's own pool is used directly; at higher concurrency, a pooler like PgBouncer in front of Postgres would help, especially in a many-small-instances deployment where each instance's own pool adds up.
- **`playCount` increments**: implemented via Prisma's `increment` helper (`UPDATE ... SET "playCount" = "playCount" + 1`), which is atomic at the database level — not a read-then-write race, despite that being a common mistake in similar code.
