# API Specification

Base URL: `/api/v1`

## Conventions

- All protected endpoints require the `session` cookie set by login/register.
- Success: `{ "data": ... }`
- Error: `{ "error": { "code": "...", "message": "...", "details": [...] } }`
- `204 No Content` for deletes.
- Money values are integer cents.
- Dates are `YYYY-MM-DD`; months are `YYYY-MM`.

### Common error codes

| Code                | Status | Meaning                               |
| ------------------- | ------ | ------------------------------------- |
| VALIDATION_ERROR    | 400    | Request failed Zod validation.        |
| UNAUTHORIZED        | 401    | No valid session.                     |
| INVALID_CREDENTIALS | 401    | Wrong email or password.              |
| NOT_FOUND           | 404    | Resource does not exist for the user. |
| INVALID_ACCOUNT     | 400    | Account type or ownership is invalid. |
| INVALID_CATEGORY    | 400    | Budget category is not an expense.    |
| DUPLICATE_BUDGET    | 409    | Budget already exists for the month.  |
| EMAIL_TAKEN         | 409    | Registration email already exists.    |
| INTERNAL_ERROR      | 500    | Unexpected server error.              |

## Health

### GET /health

Public. Returns `{ "status": "ok" }`.

## Authentication

### POST /auth/register

Body:

    { "email": "user@example.com", "password": "Password123!" }

- `201` → `{ "data": <safe user> }` and sets the session cookie.
- `409 EMAIL_TAKEN` if the email exists.
- `400 VALIDATION_ERROR` for a bad email or a password shorter than 8 characters.

### POST /auth/login

Body: same as register.

- `200` → `{ "data": <safe user> }` and sets the session cookie.
- `401 INVALID_CREDENTIALS` for a wrong email or password.

### POST /auth/logout

- `204` and clears the session cookie.

### GET /auth/me

- `200` → `{ "data": <safe user> }`.
- `401 UNAUTHORIZED` when not logged in.

Safe user shape (password hash is never returned):

    {
      "id": "...",
      "email": "user@example.com",
      "displayName": null,
      "firstName": null,
      "lastName": null,
      "phone": null,
      "addressLine1": null,
      "addressLine2": null,
      "city": null,
      "province": null,
      "postalCode": null,
      "country": null,
      "avatarUrl": null,
      "createdAt": "2026-12-16T00:00:00.000Z"
    }

## Profile

All endpoints require authentication.

### GET /users/me

- `200` → `{ "data": <safe user> }`
- `404 NOT_FOUND` if the user record is missing.

### PATCH /users/me

Body (all fields optional; empty string or `null` clears a value):

    {
      "displayName": "Pat",
      "firstName": "Patrick",
      "lastName": "Rukundo",
      "phone": "204-555-0100",
      "addressLine1": "123 Main St",
      "addressLine2": "Unit 4",
      "city": "Winnipeg",
      "province": "MB",
      "postalCode": "R3C 1A1",
      "country": "Canada",
      "avatarUrl": "https://example.com/avatar.png"
    }

- `avatarUrl` must be `null`/empty or start with `http://` or `https://`.
- `200` → `{ "data": <updated safe user> }`
- `400 VALIDATION_ERROR` for invalid input.

## Accounts

All endpoints require authentication and only touch the current user's accounts.

### GET /accounts

`200` → `{ "data": [ { "id", "name", "accountType", "isActive", ... } ] }`
Only active accounts are returned.

### POST /accounts

Body:

    { "name": "Chequing", "accountType": "ASSET" }

`accountType` is one of `ASSET`, `LIABILITY`, `EQUITY`, `INCOME`, `EXPENSE`.

- `201` → `{ "data": account }`

### GET /accounts/:id

- `200` → `{ "data": account }`
- `404 NOT_FOUND`

### PATCH /accounts/:id

Body (all optional): `{ "name": "...", "accountType": "...", "isActive": true }`

- `200` → `{ "data": account }`
- `404 NOT_FOUND`

### DELETE /accounts/:id

Archives the account (`isActive = false`).

- `204`
- `404 NOT_FOUND`

## Transactions

All endpoints require authentication. Transactions are double-entry journal
entries.

### GET /transactions

`200` → `{ "data": [ { "id", "entryDate", "description", "reference", "status", "lines": [...] } ] }`
Newest first.

### POST /transactions

Body:

    {
      "entryDate": "2026-12-01",
      "description": "Weekly groceries",
      "reference": "optional",
      "status": "POSTED",
      "lines": [
        { "ledgerAccountId": "groceries-id", "debitCents": 4500, "creditCents": 0 },
        { "ledgerAccountId": "chequing-id", "debitCents": 0, "creditCents": 4500 }
      ]
    }

Rules:

- At least two lines.
- Each line must have exactly one of `debitCents` or `creditCents` above zero.
- Total debits must equal total credits.
- All referenced accounts must belong to the current user.

- `201` → `{ "data": transaction }`
- `400 VALIDATION_ERROR` for an unbalanced entry or invalid line.
- `400 INVALID_ACCOUNT` when an account is missing or not owned by the user.

### GET /transactions/:id

- `200` → `{ "data": transaction }`
- `404 NOT_FOUND`

### PATCH /transactions/:id

Replaces the whole transaction. Body is the same as `POST`.

- `200` → `{ "data": transaction }`
- `400 VALIDATION_ERROR` / `400 INVALID_ACCOUNT`
- `404 NOT_FOUND`

### DELETE /transactions/:id

- `204`
- `404 NOT_FOUND`

## Dashboard

### GET /dashboard/summary?from=YYYY-MM-DD&to=YYYY-MM-DD

Query: `from` and `to` are required; `from` must be on or before `to`.

`200`:

    {
      "data": {
        "incomeCents": 10000,
        "expenseCents": 4500,
        "netCents": 5500,
        "recentTransactions": [ "... up to 5 ..." ]
      }
    }

Only `POSTED` entries in the date range are counted.

## Budgets

All endpoints require authentication.

### GET /budgets?month=YYYY-MM

`200`:

    {
      "data": [
        {
          "id": "...",
          "categoryAccountId": "...",
          "month": "2026-12",
          "limitCents": 50000,
          "actualCents": 12500,
          "remainingCents": 37500,
          "categoryAccount": { "id": "...", "name": "Groceries" }
        }
      ]
    }

### POST /budgets

Body:

    { "categoryAccountId": "expense-id", "month": "2026-12", "limitCents": 50000 }

- `201` → `{ "data": budget }`
- `404 NOT_FOUND` if the category account is missing.
- `400 INVALID_CATEGORY` if the account is not an EXPENSE account.
- `409 DUPLICATE_BUDGET` if a budget already exists for that category and month.

### PATCH /budgets/:id

Body: `{ "limitCents": 60000 }`

- `200` → `{ "data": budget }`
- `404 NOT_FOUND`

### DELETE /budgets/:id

- `204`
- `404_NOT_FOUND`

## Recurring bills

All endpoints require authentication.

### GET /recurring-bills?active=true|false

`active` is optional. Omit it to return all bills.

`200` → `{ "data": [ bill, ... ] }`, each with `expenseAccount` and
`paymentAccount` included.

### GET /recurring-bills/:id

- `200` → `{ "data": bill }`
- `404 NOT_FOUND`

### POST /recurring-bills

Body:

    {
      "name": "Rent",
      "expenseAccountId": "expense-id",
      "paymentAccountId": "asset-id",
      "amountCents": 120000,
      "frequency": "MONTHLY",
      "nextDueDate": "2026-12-25",
      "isActive": true
    }

`frequency` is one of `WEEKLY`, `MONTHLY`, `QUARTERLY`, `YEARLY`.

- `201` → `{ "data": bill }`
- `404 NOT_FOUND` if an account is missing.
- `400 INVALID_ACCOUNT` if the expense or payment account type is wrong.

### PATCH /recurring-bills/:id

Replaces the bill fields. Body is the same as `POST`.

- `200` → `{ "data": bill }`
- `404 NOT_FOUND` / `400 INVALID_ACCOUNT`

### DELETE /recurring-bills/:id

- `204`
- `404 NOT_FOUND`

## Reports

All endpoints require authentication.

### GET /reports/category-summary?from=YYYY-MM-DD&to=YYYY-MM-DD

Returns spending totals grouped by expense category for the date range.

- `200` → `{ "data": [ { "categoryAccountId", "categoryName", "totalCents" }, ... ] }`

### GET /reports/cash-flow?months=6

Returns monthly income/expense/net totals (default recent months).

- `200` → `{ "data": [ { "month", "incomeCents", "expenseCents", "netCents" }, ... ] }`

### GET /reports/transactions.csv?from=YYYY-MM-DD&to=YYYY-MM-DD

Returns a CSV export of transactions in the date range.

- `200` → `text/csv` file download
