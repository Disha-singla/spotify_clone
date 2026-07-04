# Contributing

## Coding standards
- **Backend**: TypeScript, `strict: true` (see `backend/tsconfig.json` — includes `noUnusedLocals`/`noUnusedParameters`/`noImplicitReturns`). Run `npx tsc -p tsconfig.json --noEmit` before pushing; CI will catch it anyway, but it's faster locally. There is currently no ESLint set up for the backend (package.json has a `lint` script but the dependency and config were never actually added — see `docs/ROADMAP.md` for when this was found and why it wasn't fixed in the same pass that found it). If you're the one adding it: match the frontend's flat-config style (`frontend/eslint.config.js`) for consistency rather than inventing a second convention.
- **Frontend**: plain JS/JSX (not TypeScript) + ESLint (`npm run lint` in `frontend/`). There are ~9 pre-existing lint errors as of this writing (mostly `react-hooks/set-state-in-effect` in files unrelated to whatever you're touching) — don't feel obligated to fix unrelated pre-existing issues in an unrelated PR, but also don't add new ones; CI's lint step is currently non-blocking (`continue-on-error: true`) specifically because of this backlog, not as a license to ignore lint output going forward.
- **Validation**: every backend controller that accepts user input validates it with a Zod schema before touching Prisma. If you add an endpoint, add the schema — this isn't optional style, it's the actual injection/malformed-input defense (see `docs/SECURITY.md`).
- **Ownership checks**: any endpoint that mutates a user-owned resource (playlists, account settings, etc.) must check ownership server-side, not just hide the UI affordance client-side. Follow the existing `getOwnedPlaylistOrThrow` pattern in `playlistController.ts`.
- **Errors**: throw `AppError(message, statusCode, details?)` for expected/handled error conditions; let unexpected errors propagate to the central `errorHandler` rather than catching-and-swallowing them. Never invent a new ad-hoc error response shape.

## Commit conventions
This repo uses [Conventional Commits](https://www.conventionalcommits.org/), enforced by commitlint via a Husky `commit-msg` hook (root `commitlint.config.js`, extends `@commitlint/config-conventional`). Format:
```
<type>(<optional scope>): <description>

[optional body]
[optional footer]
```
Common types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `ci`, `perf`. Examples:
```
feat(playlists): add drag-to-reorder support
fix(auth): stop mislabeling DB failures as invalid token
docs: add DEPLOYMENT.md
```
The hook rejects a commit with a non-conventional message (e.g. `git commit -m "stuff"` fails; `git commit -m "fix: stuff"` passes the format check, though "stuff" as a description would rightly get flagged in review on its own merits).

## Pre-commit hooks (Husky + lint-staged)
Installed automatically via the root `package.json`'s `prepare` script when you run `npm install` at the repo root. On every commit:
- `lint-staged` runs ESLint `--fix` on staged frontend `.js`/`.jsx` files, and a project-wide `tsc --noEmit` check when staged backend `.ts` files change.
- `commitlint` validates the commit message.

If a hook is legitimately getting in your way (e.g. a WIP commit on a personal branch), `git commit --no-verify` bypasses it — don't make that a habit on branches destined for `main`.

## Branch strategy
- `main` is the deployable branch — every push to it runs the full `main.yml` workflow (tests, build, Docker build verification).
- Feature work happens on branches off `main` (naming convention: `feat/<short-description>`, `fix/<short-description>`, `docs/<short-description>` — matches the commit type prefixes above for consistency, not enforced by tooling).
- Open a PR into `main`; `pr.yml` must pass (lint is non-blocking, everything else isn't) before merging. `security.yml` also runs on PRs (dependency audit + secret scan) and is worth actually reading the output of, not just checking for a green check — a passing dependency audit today doesn't mean the same audit passes next week as new CVEs get disclosed against already-merged dependencies (this is exactly why `security.yml` also runs on a weekly schedule, not just on push/PR).
- Squash-merge is recommended (keeps `main`'s history to one commit per feature, matching the conventional-commit-per-PR-title pattern most GitHub squash-merge setups use) but isn't enforced by any tooling in this repo.
