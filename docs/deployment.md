# Deployment Guide

This repository has two workspaces: `client` (React SPA) and `server` (Express
API). Data is stored in a SQLite file.

## Build

    npm install
    npm run build

The client build is written to `client/dist`. The server runs from TypeScript
via `tsx`.

## Environment variables

Set these on the server host:

- `DATABASE_URL` — SQLite file URL, e.g. `file:/var/data/finance-tracker.db`
- `PORT` — API port (default `3000`)
- `JWT_SECRET` — long random string used to sign session cookies
- `NODE_ENV=production` — enables the `Secure` session cookie (requires HTTPS)

Do not commit `.env`. Use your host's secret manager or environment settings.

## Database

Apply migrations before starting the server:

    npm run db:migrate

Optionally seed demo data with `npm run db:seed` (development only).

Back up the SQLite file regularly. For multi-instance deployments, move to a
server database such as PostgreSQL.

## Running the API

    npm start -w server

The API listens on `PORT` and exposes routes under `/api/v1`.

## Serving the client

Serve `client/dist` from a static host and point it at the API. In development,
Vite proxies `/api` to `http://localhost:3000`. In production, either:

- host the client and API on the same origin and reverse-proxy `/api` to the
  API, or
- set the API CORS origin and client API base URL to the deployed addresses.

Because sessions use cookies, the client and API should share a site in
production, and HTTPS is required for `Secure` cookies.

## Checklist

- [ ] `npm test` passes
- [ ] `npm run build` passes
- [ ] `JWT_SECRET` is set and is not the example value
- [ ] `DATABASE_URL` points to a writable location
- [ ] Migrations applied
- [ ] `NODE_ENV=production` and HTTPS enabled
- [ ] `.env` and database files are not committed
