import { Router, type Response } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import {
  createBudget,
  deleteBudget,
  listBudgets,
  updateBudget,
} from "../services/budgets.service.js";

export const budgetsRouter = Router();

budgetsRouter.use(requireAuth);

const monthSchema = z
  .string()
  .regex(
    /^\d{4}-(0[1-9]|1[0-2])$/,
    "Month must use the YYYY-MM format."
  );

const createSchema = z.object({
  categoryAccountId: z.string().min(1),
  month: monthSchema,
  limitCents: z.number().int().positive(),
});

const updateSchema = z.object({
  limitCents: z.number().int().positive(),
});

const listQuerySchema = z.object({
  month: monthSchema,
});

function budgetNotFound(res: Response) {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Budget not found.",
    },
  });
}

function accountNotFound(res: Response) {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Expense account not found.",
    },
  });
}

function invalidCategory(res: Response) {
  res.status(400).json({
    error: {
      code: "INVALID_CATEGORY",
      message: "Budgets can only be created for expense accounts.",
    },
  });
}

function duplicateBudget(res: Response) {
  res.status(409).json({
    error: {
      code: "DUPLICATE_BUDGET",
      message: "A budget already exists for this category and month.",
    },
  });
}

budgetsRouter.get("/", async (req, res) => {
  const query = listQuerySchema.parse(req.query);
  const budgets = await listBudgets(req.user!.id, query.month);

  res.json({ data: budgets });
});

budgetsRouter.post("/", async (req, res) => {
  const input = createSchema.parse(req.body);
  const result = await createBudget(req.user!.id, input);

  if ("error" in result) {
    if (result.error === "ACCOUNT_NOT_FOUND") {
      accountNotFound(res);
      return;
    }

    if (result.error === "INVALID_CATEGORY") {
      invalidCategory(res);
      return;
    }

    duplicateBudget(res);
    return;
  }

  res.status(201).json({ data: result.budget });
});

budgetsRouter.patch("/:id", async (req, res) => {
  const changes = updateSchema.parse(req.body);
  const budget = await updateBudget(
    req.user!.id,
    req.params.id,
    changes.limitCents
  );

  if (!budget) {
    budgetNotFound(res);
    return;
  }

  res.json({ data: budget });
});

budgetsRouter.delete("/:id", async (req, res) => {
  const deleted = await deleteBudget(req.user!.id, req.params.id);

  if (!deleted) {
    budgetNotFound(res);
    return;
  }

  res.status(204).end();
});
