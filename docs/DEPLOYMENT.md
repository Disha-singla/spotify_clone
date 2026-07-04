# Deployment

## Local (no Docker)
```bash
# Backend
cd backend
cp .env.example .env        # fill in real secrets before anything but local dev
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed         # optional — see docs/DATABASE.md and prisma/seed.ts
npm run dev                 # http://localhost:4000

# Frontend (separate terminal)
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:4000/api
npm install
npm run dev                 # http://localhost:5173
```
Requires a running local PostgreSQL matching `DATABASE_URL` in `backend/.env`.

## Docker (recommended for a full local stack)

**Production-style stack** (built images, nginx reverse proxy, single entry point):
```bash
docker compose up --build
# → http://localhost:8080  (nginx, fronting both frontend and backend)
# → http://localhost:4000  (backend published directly too, for debugging)
# → http://localhost:5432  (postgres, published for a local DB client)
```
Then, in a separate step (the app container doesn't auto-migrate on boot by design — see note below):
```bash
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run prisma:seed
```

**Development stack** (hot reload, no nginx):
```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
# → http://localhost:5173  (Vite dev server, HMR)
# → http://localhost:4000  (backend, ts-node-dev auto-restart)
```

**Why migrations aren't run automatically on container start**: running `prisma migrate deploy` as part of the container's `CMD` means every restart/redeploy re-runs migration logic, which is the wrong failure mode for a production container (a bad migration should be a deliberate, observable step, not something that happens silently on every restart/scale-up event). Run it explicitly as shown above, or wire it into your CI/CD pipeline's deploy step instead of the container's startup.

## Building images directly (without compose)
```bash
# Backend production image
docker build -t spotify-clone-backend ./backend

# Frontend production image (nginx-served static build)
docker build -t spotify-clone-frontend ./frontend --build-arg VITE_API_URL=/api

# Development images
docker build -t spotify-clone-backend:dev -f backend/Dockerfile.dev ./backend
docker build -t spotify-clone-frontend:dev -f frontend/Dockerfile.dev ./frontend
```

## Production deployment (beyond docker-compose)
`docker-compose.yml` is a genuinely production-shaped topology (multi-stage builds, non-root containers, health checks, nginx at the edge) and is a reasonable target for a single-VM deployment (a $5-20/mo VPS running `docker compose up -d` behind a domain + TLS terminator). For anything beyond that:

- **Database**: point `DATABASE_URL` at a managed Postgres instance (RDS, Neon, Supabase, etc.) instead of the `db` container — the app doesn't care, it's just a connection string. Run `prisma migrate deploy` against it from CI, not from a container.
- **TLS**: neither nginx config in this repo terminates TLS — put this stack behind a load balancer/CDN that does (or add a certbot sidecar + server block if running genuinely standalone).
- **Horizontal scaling**: the backend is stateless (JWT-based auth, no in-memory session store) *except* for the in-process rate limiter and the Socket.IO connection registry, both of which are per-instance. Running more than one backend replica means: (a) the effective rate limit multiplies by replica count (see `docs/SECURITY.md`), and (b) a Socket.IO client's realtime notifications only reach it if it's connected to the same replica that emits the event — a real multi-replica deployment needs the Socket.IO Redis adapter, which isn't wired up yet.
- **Secrets**: `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET`/`DATABASE_URL`/`CLOUDINARY_*`/`RESEND_API_KEY` should come from your platform's secret manager, not `.env` files, in any real deployment — the `.env.example` files exist for local dev convenience only.
- **Observability**: `/health` and `/ready` (see `docs/ARCHITECTURE.md`) are meant to be wired into whatever orchestrator you deploy to (Kubernetes liveness/readiness probes, an ALB health check target, etc.) — they're already there, just need pointing at.

## What's verified vs. what isn't
Verified in this repo's own CI-equivalent checks: builds, tests, typechecking, and (per `docs/ROADMAP.md` Phase 15) a real end-to-end seed run against genuine PostgreSQL. **Not verified**: an actual `docker build`/`docker compose up` run, since no Docker daemon was available in the sandbox this was built in — see `docs/ROADMAP.md` Phase 14 notes. Treat the Docker path as reviewed-but-unexecuted until it's run once in a real environment (or until `main.yml`'s `docker-build` CI job goes green on a real push).
