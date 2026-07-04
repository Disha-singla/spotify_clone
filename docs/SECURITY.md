# Security

## Threat model (what this app actually needs to defend against)
This is a consumer-facing music app with user accounts, user-generated content (playlists, reports), and an admin panel. The realistic threats are: credential stuffing/brute force against login, session/token theft via XSS, IDOR-style access to other users' private data (private playlists, other accounts' settings), privilege escalation to ADMIN, and the usual injection classes (SQL injection, NoSQL-style payload injection via loose JSON bodies). It is explicitly **not** currently hardened against: nation-state-level attackers, sophisticated supply-chain attacks on its own dependencies (see the audit gap below), or abuse at a scale requiring distributed rate limiting.

## JWT security
- **Two-token model**: short-lived access token (default 15m, `JWT_ACCESS_EXPIRES_IN`) carried in `Authorization: Bearer`, kept in memory only on the client (never localStorage/sessionStorage — see `frontend/src/lib/tokenHolder.js`), so it isn't readable by an XSS payload that can read arbitrary JS state but not process memory across a token's short lifetime. Long-lived refresh token (default 7d) in an `httpOnly`, `sameSite=lax` cookie scoped to `/api/auth` — never exposed to JS at all.
- **Refresh token rotation**: every `/auth/refresh` call revokes the old `Session` row and issues a new refresh token. A stolen-but-unused old refresh token stops working the instant the legitimate client refreshes.
- **Server-side revocation**: refresh tokens are stored server-side as a SHA-256 hash in `Session.refreshToken` (not the raw token — a DB read alone doesn't yield a usable token) with a `revoked` flag, so logout / password change / password reset can immediately invalidate sessions rather than relying purely on token expiry.
- **Ban enforcement mid-lifetime**: `requireAuth` does a live DB lookup on every request to check `isBanned` — a banned user's still-cryptographically-valid access token stops working immediately, not just at their next login attempt. This is a deliberate trade-off (a DB round-trip on every authenticated request) in exchange for bans actually being enforced in real time.
- **Separate secrets** for access vs refresh tokens (`JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET`) — a leaked access-token secret doesn't also let an attacker forge refresh tokens.

## Password handling
- Hashed with bcrypt, cost factor 12 (`bcrypt.hash(password, 12)`), never stored or logged in plaintext.
- Password reset and email verification tokens are single-use: the raw token is emailed, only its hash (`utils/tokenHash.ts`) is stored, and it's marked `usedAt` on consumption so it can't be replayed.
- Password reset / change revokes all existing sessions for that account (see JWT section) — the assumption is a password change often follows a suspected compromise.
- Login/signup responses use a generic "Invalid credentials" message rather than distinguishing "wrong password" from "no such account", and `forgot-password`/`resend-verification` always return 204 regardless of whether the account exists — both are anti-enumeration measures so an attacker can't use the auth endpoints to discover which emails/usernames are registered.

## Rate limiting
- Global limiter on all `/api/*` routes: `RATE_LIMIT_MAX` (default 200) requests per `RATE_LIMIT_WINDOW_MS` (default 15 min) per IP, via `express-rate-limit`.
- A **stricter** limiter specifically on auth endpoints (signup/login/verify-email/resend-verification/forgot-password/reset-password): 20 requests per 15 minutes per IP — these are exactly the endpoints where brute-forcing or enumeration would otherwise be viable.
- **Known limitation**: this is in-process, per-instance rate limiting. Running multiple backend replicas behind a load balancer means each replica has its own counter, effectively multiplying the real limit by the replica count. A shared store (Redis) would fix this — deliberately not added yet since there's currently no multi-instance deployment target that would need it (see `docker-compose.yml`'s comment on why Redis was left out of Phase 14).

## Input validation strategy
- Every controller that accepts a body/query validates it with a **Zod schema** before touching the database — invalid input never reaches a Prisma call. Validation failures surface as a consistent `400 { error: "Validation failed", details }` shape via the central `errorHandler`.
- Prisma's parameterized queries are used throughout (no raw SQL string concatenation anywhere in the app code), which is the actual SQL-injection defense — Zod validates shape/type, Prisma's query builder is what prevents injection.
- `express.json({ limit: "1mb" })` caps request body size, mitigating trivial large-payload DoS on JSON endpoints.

## Other implemented controls
- `helmet()` sets standard security headers (X-Content-Type-Options, X-Frame-Options-equivalent via CSP frame-ancestors, etc.) on every API response.
- CORS is locked to `CLIENT_URL` with `credentials: true` — not a wildcard origin, since the refresh-token cookie flow requires credentialed requests to a known origin.
- Ownership checks are enforced server-side on every mutating playlist/library/account endpoint (`getOwnedPlaylistOrThrow` etc.) — the frontend hiding a delete button is not the access control; the backend checking `playlist.ownerId === req.user.id` is.
- Admin routes are gated once via `router.use(requireAuth, requireRole('ADMIN'))` at the top of `adminRoutes.ts` rather than repeated per-route, specifically so a future route added to that file can't accidentally ship without the check.
- nginx (frontend container and the compose-level reverse proxy) adds `X-Frame-Options`, `X-Content-Type-Options`, and `Referrer-Policy` headers at the edge as well — defense in depth alongside `helmet()`.

## Known gaps (honest, not fixed in this pass)
- **No Content-Security-Policy tuned for the SPA**: `helmet()`'s default CSP is fairly permissive out of the box and the nginx configs don't add a stricter one, since a correct CSP for a Tailwind/Vite SPA needs per-deployment tuning (inline styles, the exact CDN origins used, etc.) that's outside this pass's scope.
- **No CSRF token**: relies on `sameSite=lax` on the refresh cookie plus the access token requiring `Authorization` header (not automatically sent by the browser like a cookie would be) as the practical CSRF mitigation, rather than a dedicated CSRF token scheme. Reasonable for this API shape (no cookie-authenticated state-changing endpoint exists — the refresh cookie is only read by `/auth/refresh`, which doesn't mutate anything sensitive on its own), but worth being explicit that it's a design choice, not an oversight.
- **Backend has no static analysis / SAST tooling** (no ESLint installed — see `docs/CONTRIBUTING.md` and the Phase 13/14 technical-debt notes). `npm audit` (dependency vulnerabilities) does run in CI (`security.yml`), but there's no equivalent for code-pattern security issues on the backend.
- **Secret detection in CI** (`gitleaks-action` in `security.yml`) has not been run against a real push in this environment (no network access to verify the marketplace action executes end-to-end here) — the workflow is believed correct by inspection, not proven by a live run.
