import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { attachUser } from "./middleware/auth.js";
import { authRouter } from "./routes/auth.routes.js";
import { accountsRouter } from "./routes/accounts.routes.js";
import { transactionsRouter } from "./routes/transactions.routes.js";
import { dashboardRouter } from "./routes/dashboard.routes.js";
import { budgetsRouter } from "./routes/budgets.routes.js";
import { recurringBillsRouter } from "./routes/recurringBills.routes.js";
import { reportsRouter } from "./routes/reports.routes.js";
import { usersRouter } from "./routes/users.routes.js";
import { errorHandler } from "./middleware/error.js";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDist = path.resolve(__dirname, "../../client/dist");

if (process.env.NODE_ENV !== "production") {
  app.use(cors({ origin: "http://localhost:5173", credentials: true }));
}

app.use(express.json());
app.use(cookieParser());
app.use(attachUser);

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", usersRouter);
app.use("/api/v1/accounts", accountsRouter);
app.use("/api/v1/transactions", transactionsRouter);
app.use("/api/v1/dashboard", dashboardRouter);
app.use("/api/v1/budgets", budgetsRouter);
app.use("/api/v1/recurring-bills", recurringBillsRouter);
app.use("/api/v1/reports", reportsRouter);

// Unknown API routes should stay JSON (not the React app).
app.use("/api", (_req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Route not found.",
    },
  });
});

if (process.env.NODE_ENV === "production") {
  app.use(express.static(clientDist));

  // SPA fallback for React Router routes.
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
} else {
  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Route not found.",
      },
    });
  });
}

app.use(errorHandler);

export { app };
