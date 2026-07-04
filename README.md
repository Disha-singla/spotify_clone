# Spotify Clone

A full-stack music streaming platform inspired by Spotify, featuring authentication, playlists, search, real-time notifications, and an admin dashboard.

Built with React, TypeScript, Node.js, Express, PostgreSQL, and Prisma.

## Features

- User authentication and authorization
- Music playback controls
- Playlist creation and management
- Song likes and personal library
- Search for songs, artists, albums, and playlists
- User profiles and follow system
- Real-time notifications
- Admin dashboard
- Listening history
- Recommendation system

## Tech Stack

### Frontend

- React
- TypeScript
- Redux Toolkit
- TanStack Query
- React Router

### Backend

- Node.js
- Express
- TypeScript
- Prisma ORM

### Database

- PostgreSQL

### Additional Technologies

- JWT Authentication
- Socket.IO
- Cloudinary
- Docker

## Core Features

### Authentication

- Signup
- Login
- Logout
- Email verification
- Password reset
- JWT authentication
- Role-based authorization

### Music Catalog

- Artists
- Albums
- Songs
- Search
- Pagination

### Playlists

- Create playlists
- Edit playlists
- Delete playlists
- Public/private playlists
- Cover images
- Song reordering

### Library

- Liked songs
- Saved albums
- Followed artists
- Listening history

### Social

- User follows
- Artist follows
- Notifications

### Admin Dashboard

- User management
- Content moderation
- Reports management

## Architecture

React SPA → Express REST API → PostgreSQL (Prisma)

Socket.IO is used for real-time notifications and updates.

Additional documentation is available in the `docs/` directory.

## Project Structure

```text
spotify-clone/
├── backend/
├── frontend/
├── docs/
├── docker-compose.yml
└── .github/workflows/
```

## Local Setup

### Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
npm run dev
```

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Docker

```bash
docker compose up --build
```

## Demo Credentials

User:

```text
demo@example.com
Password123!
```

Admin:

```text
admin@example.com
Password123!
```

## Testing

Backend:

```bash
cd backend
npm test
```

Frontend:

```bash
cd frontend
npm test
```

## Documentation

- Architecture → docs/ARCHITECTURE.md
- Database → docs/DATABASE.md
- API → docs/API.md
- Security → docs/SECURITY.md
- Deployment → docs/DEPLOYMENT.md
- Testing → docs/TESTING.md

## License

MIT
