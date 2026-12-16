# Finance Tracker: How to Run

**Project:** Personal & Small Business Finance Tracker (FinTrack)
**Author:** Patrick Rukundo

This guide explains how to run the project locally for testing. **Docker is the recommended way**, because it needs no Visual Studio and no build tools.

---

## Option 1 (recommended): Run with Docker

### Why Docker?
The project uses `better-sqlite3`, a native SQLite library. On Windows, `npm install` may try to compile it and then requires Visual Studio Build Tools. Docker avoids this completely.

### Requirements
- Docker Desktop (Windows or Mac), **or** Docker Engine with Docker Compose (Linux)
- Docker Desktop must be running before step 4
- No Node.js/npm installation required for this option

### Steps

1. Unzip `Finance_Tracker_Source.zip`.
2. Open a terminal in the unzipped `finance-tracker` folder.
3. Create a file named `.env.docker` in that folder with this content:

   ```
   NODE_ENV=production
   PORT=3000
   DATABASE_URL=file:/app/data/dev.db
   JWT_SECRET=replace-with-a-long-random-secret-at-least-32-chars
   ```

   Any long random value works for local testing. For a fresh random secret (recommended), generate one with:

   ```
   openssl rand -base64 48
   ```

   (Mac/Linux/Git Bash. On Windows PowerShell you can use: `[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }) -as [byte[]])`. Or just type any long random string.)

   > **Windows tip:** make sure the file is named exactly `.env.docker`, not `.env.docker.txt`. In Notepad, choose "Save as type: All files".

4. Build and start the app:

   ```
   docker compose up --build
   ```

   The first build can take a few minutes.

5. Open **http://localhost:3000** in your browser.

   Health check: http://localhost:3000/api/v1/health

The app runs in a **single container** that serves both the API and the built React frontend. The SQLite database is stored in a Docker volume, so it **persists between restarts**. Prisma migrations are applied automatically at startup.

### Using the app
On the login page, choose **Create one** to register a new account, then log in.

### Stopping
- Press `Ctrl+C`, then run `docker compose down`.
- To also **delete the database**, run `docker compose down -v`.

---

## Option 2 (alternative): Run without Docker, using Node.js

### Requirements
- Node.js 20+ and npm
- **Windows only:** Visual Studio 2022 Build Tools with the "Desktop development with C++" workload (needed to compile `better-sqlite3`). After installing it, restart the terminal and run `npm install` again.
- **Mac:** Xcode Command Line Tools (`xcode-select --install`)
- **Linux:** `python3`, `make`, `g++` (for example: `sudo apt install python3 make g++`)

### Steps

1. Unzip the project and open a terminal in the `finance-tracker` folder.

2. Install dependencies:

   ```
   npm install
   ```

3. Create the file `server/.env` with this content:

   ```
   DATABASE_URL="file:./prisma/dev.db"
   PORT=3000
   JWT_SECRET="replace-with-a-long-random-secret"
   ```

4. Generate the Prisma client and set up the database:

   ```
   cd server
   npx prisma generate
   npx prisma migrate deploy
   npx prisma db seed
   cd ..
   ```

5. Start the app:

   ```
   npm run dev
   ```

6. Open **http://localhost:5173** (frontend). The API runs on http://localhost:3000.

### Demo login (available after the seed step)

| Email | Password |
| --- | --- |
| dev@example.com | Password123! |

---

## Optional: run the automated tests

From the project root (after Option 2 setup: dependencies installed and Prisma client generated):

```
npm test
```

## Features to try
- **Dashboard:** date range, summary cards, spending chart, upcoming bills
- **Transactions:** balanced double-entry journal entries (an unbalanced entry is rejected)
- **Accounts:** create and archive accounts
- **Budgets:** monthly limits with spent and remaining amounts
- **Bills:** recurring bills with due dates
- **Reports:** spending by category, cash flow, CSV export
- **Profile:** edit name, phone, address and avatar URL
- **Themes:** dark and light mode toggle in the sidebar
