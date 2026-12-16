# Deployment Guide

This repository has two workspaces: `client` (React SPA) and `server` (Express
API). Data is stored in a SQLite file.

## Recommended: Docker

The simplest deployment/run path is Docker. The container serves both the API
and the built React app on the same origin.

### Requirements

- Docker Desktop (Windows/Mac) or Docker Engine + Docker Compose (Linux)

### Environment

Create `.env.docker` in the project root (do not commit it):

    NODE_ENV=production
    PORT=3000
    DATABASE_URL=file:/app/data/dev.db
    JWT_SECRET=replace-with-a-long-random-secret

### Run

    docker compose up --build

- App: http://localhost:3000
- Health check: http://localhost:3000/api/v1/health

The container applies Prisma migrations on startup (`prisma migrate deploy`).
SQLite data is stored in the `sqlite_data` Docker volume (`/app/data/dev.db`) and
persists across restarts. Stop with `docker compose down` (add `-v` to delete
the database volume).

Do not scale SQLite horizontally (single container only).

## Manual (without Docker)

### Build

    npm install
    npm run build

The client build is written to `client/dist`. The server runs from TypeScript
via `tsx`.

### Environment variables

Set these on the server host (or in `server/.env` for local runs):

- `DATABASE_URL` — SQLite file URL, e.g. `file:./prisma/dev.db`
- `PORT` — API port (default `3000`)
- `JWT_SECRET` — long random string used to sign session cookies
- `NODE_ENV=production` — enables the `Secure` session cookie (requires HTTPS)

Do not commit `.env`. Use your host's secret manager or environment settings.

### Database

Apply migrations before starting the server:

    npm run db:migrate:deploy

Optionally seed demo data with `npm run db:seed` (development only).

Back up the SQLite file regularly. For multi-instance deployments, move to a
server database such as PostgreSQL.

### Running the API

    npm start -w server

The API listens on `PORT` and exposes routes under `/api/v1`.

### Serving the client

In production (`NODE_ENV=production`), the Express server serves `client/dist`
and falls back to `index.html` for client-side routes (same-origin). This is
the default supported production path.

In development, Vite proxies `/api` to `http://localhost:3000`.

If you host the client separately, point it at the API and configure CORS/API
base URL accordingly. Because sessions use cookies, the client and API should
share a site in production, and HTTPS is required for `Secure` cookies.

## Checklist

- [ ] `npm test` passes
- [ ] `npm run build` passes
- [ ] `JWT_SECRET` is set and is not the example value
- [ ] `DATABASE_URL` points to a writable location
- [ ] Migrations applied (`db:migrate:deploy` / Docker startup)
- [ ] `NODE_ENV=production` and HTTPS enabled (for non-local deployment)
- [ ] `.env` / `.env.docker` and database files are not committed
