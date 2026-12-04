import { Router } from "express";
import { z } from "zod";
import {
  getCashFlow,
  getCategorySummary,
  getTransactionsCsv,
} from "../services/reports.service.js";

export const reportsRouter = Router();

const monthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must use the YYYY-MM format.");

const dateRangeSchema = z
  .object({
    from: z.iso.date(),
    to: z.iso.date(),
  })
  .refine((query) => query.from <= query.to, {
    message: "The from date must be on or before the to date.",
    path: ["to"],
  });

reportsRouter.get("/category-summary", async (req, res) => {
  const query = z.object({ month: monthSchema }).parse(req.query);
  const data = await getCategorySummary(query.month);

  res.json({ data });
});

reportsRouter.get("/cash-flow", async (req, res) => {
  const query = dateRangeSchema.parse(req.query);
  const data = await getCashFlow(query.from, query.to);

  res.json({ data });
});

reportsRouter.get("/transactions.csv", async (req, res) => {
  const query = dateRangeSchema.parse(req.query);
  const csv = await getTransactionsCsv(query.from, query.to);

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="transactions.csv"'
  );
  res.send(csv);
});
