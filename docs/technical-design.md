# Technical Design Document

**Project:** Personal & Small Business Finance Tracker  
**Stack:** React + Vite, TypeScript, Tailwind CSS, Express, Prisma, SQLite  
**Last updated:** December 13 2026  

---

## 1. Overview

The Finance Tracker is a full-stack web application that helps individuals and small-business owners record income and expenses, organize accounts, set monthly budgets, track recurring bills, and review financial summaries.

Records are stored using a double-entry ledger model: every transaction is a `JournalEntry` made of two or more `JournalLine` rows, and total debits must equal total credits.

## 2. Goals

- Record income and expenses accurately with a balanced ledger.
- Organize money into asset, liability, equity, income, and expense accounts.
- Set monthly budgets per expense category and compare them with actual spend.
- Track recurring bills, amounts, frequencies, and next due dates.
- Show income, expense, net cash movement, spending by category, and cash flow.
- Export filtered transactions as CSV.
- Protect each user's data with authentication and user-scoped queries.

## 3. Future goals

- Bank connections or automatic transaction import.
- Payment processing.
- Tax advice or filing.
- Multi-user households or shared ledgers.

## 4. Architecture

```mermaid
flowchart LR
    Browser["React SPA<br/>Vite + Tailwind"] -->|"fetch /api/v1<br/>session cookie"| API["Express API<br/>TypeScript"]
    API -->|"Zod validation"| Service["Service layer<br/>business rules"]
    Service -->|"Prisma Client"| DB[("SQLite<br/>better-sqlite3")]
```

- The React client is a single-page app served by Vite in development.
- Vite proxies `/api` requests to the Express server on port 3000.
- The Express API is organized into routes, middleware, and service modules.
- Prisma reads and writes the local SQLite database.
- Responses follow a small JSON envelope (`{ data }` or `{ error }`).

## 5. Technology choices

| Technology | Role | Reason |
| :--- | :--- | :--- |
| React + Vite | Frontend | Fast dev server, component UI, simple routing. |
| TypeScript | Language | Shared types on client and server. |
| Tailwind CSS | Styling | Consistent, responsive UI without custom CSS. |
| Node.js + Express | Backend/API | Minimal, well-understood REST framework. |
| Prisma 7 | ORM/migrations | Typed data access and reproducible schema changes. |
| SQLite | Database | Zero-config local database for a capstone project. |
| Zod | Validation | Runtime validation of request bodies and queries. |
| Recharts | Charts | Declarative charts for spending and cash flow. |
| bcryptjs | Passwords | Password hashing without native build steps. |
| jsonwebtoken | Sessions | Signed session tokens stored in cookies. |
| Vitest + Supertest | Testing | Fast API integration tests. |

## 6. Data model summary

Six core entities:

- **User** — owns all financial data.
- **LedgerAccount** — an account or category (`ASSET`, `LIABILITY`, `EQUITY`, `INCOME`, `EXPENSE`).
- **JournalEntry** — the overall transaction.
- **JournalLine** — one debit or credit posting inside a transaction.
- **Budget** — a monthly spending limit for an expense category.
- **RecurringBill** — a repeating bill with a payment account and due date.

See `docs/erd.md` for the full entity-relationship diagram.

## 7. Money and dates

- All money is stored as integer cents (`debitCents`, `limitCents`, `amountCents`).
- The UI formats cents as currency for display.
- Dates use ISO format in the API (`YYYY-MM-DD`).
- Months use `YYYY-MM` (for budgets and category summaries).
- Timestamps are stored as database `DateTime` values.

## 8. Double-entry accounting rule

Every transaction:

1. Has at least two lines.
2. Has exactly one of `debitCents` or `creditCents` greater than zero per line.
3. Has total debits equal to total credits.

The API rejects unbalanced transactions with `400 VALIDATION_ERROR` before anything is saved. Example: a $45 grocery purchase debits **Groceries** (expense) and credits **Chequing** (asset).

## 9. Authentication and sessions

- Users register and log in with email and password.
- Passwords are hashed with bcrypt (cost 10); only `passwordHash` is stored.
- On login, the server signs a JWT (HS256, 7-day expiry) containing the user id and email.
- The JWT is sent in an HTTP-only, `SameSite=Lax` cookie named `session`. In production the cookie is also `Secure`.
- `attachUser` middleware reads the cookie on every request and loads the user.
- `requireAuth` middleware blocks protected routes with `401` when no user is attached.
- Every data query is scoped to the authenticated `userId`, so users cannot read or modify each other's records.
- Logout clears the cookie.

## 10. API conventions

- Base path: `/api/v1`.
- Success responses use `{ "data": ... }`.
- Error responses use `{ "error": { "code": "...", "message": "...", "details": [...] } }`.
- Deletes return `204 No Content`.
- Status codes: `200 OK`, `201 Created`, `204 No Content`, `400` validation, `401` unauthorized, `404` not found, `409` conflict, `500` server error.

## 11. Frontend structure

- `src/pages` — one component per screen.
- The client supports light and dark themes with a persisted preference, a
  collapsible desktop sidebar, and a compact mobile navigation bar.
- `src/components` — shared UI such as `Layout` and `ProtectedRoute`.
- `src/services` — typed fetch wrappers around the API.
- `src/context/AuthContext.tsx` — current user, loading state, login/register/logout.
- `src/types` — shared TypeScript types.
- `src/utils` — formatting helpers.

**Routing:**

- `/login` and `/register` are public.
- All other routes are nested under `ProtectedRoute`, which redirects to `/login` when there is no authenticated user.

## 12. Backend structure

- `src/routes` — Express routers and request validation.
- `src/services` — business logic and Prisma queries.
- `src/middleware` — `attachUser`, `requireAuth`, and the JSON error handler.
- `src/config/prisma.ts` — Prisma client with the `better-sqlite3` adapter.
- `prisma/schema.prisma` — data model.
- `prisma/seed.ts` — development seed data.

## 13. Security considerations

- Passwords are never returned by the API (`toSafeUser`).
- Session cookies are HTTP-only to prevent JavaScript access.
- `SameSite=Lax` reduces cross-site request risk; CORS allows only the Vite origin and includes credentials.
- All input is validated with Zod.
- Queries are user-scoped to prevent horizontal access.
- Secrets (`DATABASE_URL`, `JWT_SECRET`) live in `.env`, which is gitignored.

## 14. Testing strategy

- Vitest + Supertest run integration tests against the real Express app.
- Tests use a throwaway SQLite database (`prisma/test.db`), never `dev.db`.
- Global setup deletes the test database and applies migrations.
- Each test resets tables so tests stay independent.
- Files run serially because they share one SQLite file.
- Covered areas: auth, accounts, transactions, and dashboard totals.

## 15. Running locally

```bash
npm install
cp server/.env.example server/.env   # after the example is added
npm run db:migrate
npm run db:seed
npm run dev                          # API :3000, client :5173
npm test
```

## 16. Future work

- Automated tests for budgets, recurring bills, and reports.
- Pagination for large transaction lists.
- Deployment to a hosted environment with a persistent database.
- Multi-currency support.
