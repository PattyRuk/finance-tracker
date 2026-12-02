import express from "express";
import cors from "cors";
import { accountsRouter } from "./routes/accounts.routes.js";
import { errorHandler } from "./middleware/error.js";

const app = express();

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/v1/accounts", accountsRouter);
app.use(errorHandler);

export { app };
