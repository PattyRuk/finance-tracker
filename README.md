# Personal & Small Business Finance Tracker

A full-stack web app for individuals and small-business owners to record income
and expenses, manage accounts, set monthly budgets, track recurring bills, and
review financial reports.

Built with React + Vite, TypeScript, Tailwind CSS, Express, Prisma, and SQLite.

## Features

- **Accounts** — create and archive asset, liability, equity, income, and
  expense accounts.
- **Transactions** — double-entry journal entries with multiple debit/credit
  lines. The API rejects unbalanced entries.
- **Dashboard** — income, expenses, net cash movement, spending by category,
  upcoming bills, and recent transactions.
- **Budgets** — monthly limits per expense category with actual spending and
  remaining amounts.
- **Recurring bills** — amounts, frequencies, next due dates, and active status.
- **Reports** — category spending, monthly cash flow, and CSV export.
- **Profile** — edit display name, phone, address, and avatar URL.
- **Authentication** — register, log in, log out, and session-protected routes.
- **Interface** — responsive layout with a collapsible desktop sidebar, mobile
  navigation, light/dark theme support, and polished charts and tables.

## Screens

- Login / Register
- Dashboard
- Transactions
- Accounts
- Budgets
- Bills
- Reports
- Profile

Wireframes: [docs/wireframes](docs/wireframes/README.md)

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS, Recharts, Lucide React |
| Backend | Node.js, Express 5, TypeScript |
| Database | SQLite with Prisma 7 |
| Validation | Zod |
| Auth | bcryptjs, JWT in an HTTP-only cookie |
| Testing | Vitest + Supertest |

## Getting started

### Prerequisites

- Node.js 20+ (tested on Node 22)
- npm

### Install

    npm install

### Environment

Copy the example file and set a real secret:

    cp server/.env.example server/.env

Edit `server/.env` and replace `JWT_SECRET` with a long random string. Generate
one with:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

### Database

    npm run db:migrate
    npm run db:seed

The seed creates a development user:

- Email: `dev@example.com`
- Password: `Password123!`

### Run

    npm run dev

- API: http://localhost:3000
- Client: http://localhost:5173

Vite proxies `/api` requests to the API.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Run API and client together. |
| `npm run build` | Type-check and build client and server. |
| `npm test` | Run the API test suite. |
| `npm run db:migrate` | Apply Prisma migrations. |
| `npm run db:seed` | Seed development data. |
| `npm run db:studio` | Open Prisma Studio. |

## Project structure

    finance-tracker/
    ├── client/                 React + Vite frontend
    │   └── src/
    │       ├── components/     Layout, ProtectedRoute
    │       ├── context/        AuthContext
    │       ├── pages/          One component per screen
    │       ├── services/       Typed API wrappers
    │       ├── types/          Shared types
    │       └── utils/          Formatting helpers
    ├── server/                 Express + Prisma backend
    │   ├── prisma/             Schema, migrations, seed
    │   └── src/
    │       ├── config/         Prisma client
    │       ├── middleware/     Auth and error handling
    │       ├── routes/         Express routers
    │       └── services/       Business logic
    └── docs/                   TSD, ERD, API spec, wireframes

## API

All endpoints are under `/api/v1`. Protected endpoints require the `session`
cookie set by login or register.

- `GET /health`
- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `GET|PATCH /users/me`
- `GET|POST /accounts`, `GET|PATCH|DELETE /accounts/:id`
- `GET|POST /transactions`, `GET|PATCH|DELETE /transactions/:id`
- `GET /dashboard/summary`
- `GET|POST /budgets`, `PATCH|DELETE /budgets/:id`
- `GET|POST /recurring-bills`, `GET|PATCH|DELETE /recurring-bills/:id`
- `GET /reports/category-summary`, `GET /reports/cash-flow`,
  `GET /reports/transactions.csv`

Full details: [docs/api.md](docs/api.md)

## Testing

    npm test

Tests run against a throwaway SQLite database (`server/prisma/test.db`) and
cover auth, accounts, transactions, dashboard, budgets, bills, reports, and
profile.

## Documentation

- [Technical Design](docs/technical-design.md)
- [Entity Relationship Diagram](docs/erd.md)
- [API Specification](docs/api.md)
- [Wireframes](docs/wireframes/README.md)
- [Deployment](docs/deployment.md)
- [How to Run](docs/how-to-run.md)

## Security notes

- Passwords are hashed with bcrypt; the API never returns password hashes.
- Sessions use an HTTP-only, SameSite=Lax cookie. The cookie is `Secure` when
  `NODE_ENV=production`.
- Every query is scoped to the authenticated user.
- `.env` is gitignored; never commit real secrets.

## Run with Docker

Requirements: Docker + Docker Compose.

Create a file named `.env.docker` in the project root (do not commit it) with:

    NODE_ENV=production
    PORT=3000
    DATABASE_URL=file:/app/data/dev.db
    JWT_SECRET=your-long-random-secret

Then build and start:

    docker compose up --build

Open `http://localhost:3000`. Health check: `http://localhost:3000/api/v1/health`.

SQLite data is persisted in the `sqlite_data` volume. Stop with `docker compose down`, or delete data with `docker compose down -v`.
