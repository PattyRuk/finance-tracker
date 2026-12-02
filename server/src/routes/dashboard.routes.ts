import { Router } from "express";
import { z } from "zod";
import { getDashboardSummary } from "../services/dashboard.service.js";

export const dashboardRouter = Router();

const summaryQuerySchema = z
  .object({
    from: z.iso.date(),
    to: z.iso.date(),
  })
  .refine((query) => query.from <= query.to, {
    message: "The from date must be on or before the to date.",
    path: ["to"],
  });

dashboardRouter.get("/summary", async (req, res) => {
  const query = summaryQuerySchema.parse(req.query);
  const summary = await getDashboardSummary(query.from, query.to);

  res.json({ data: summary });
});
