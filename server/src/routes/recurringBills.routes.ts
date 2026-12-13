import { Router, type Response } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import {
  createBill,
  deactivateBill,
  getBill,
  listBills,
  updateBill,
} from "../services/recurringBills.service.js";

export const recurringBillsRouter = Router();

recurringBillsRouter.use(requireAuth);

const billSchema = z.object({
  name: z.string().trim().min(1),
  expenseAccountId: z.string().min(1),
  paymentAccountId: z.string().min(1),
  amountCents: z.number().int().positive(),
  frequency: z.enum(["WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"]),
  nextDueDate: z
    .iso.date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`)),
  isActive: z.boolean().optional(),
});

const listQuerySchema = z.object({
  active: z.enum(["true", "false"]).optional(),
});

type BillError =
  | "BILL_NOT_FOUND"
  | "EXPENSE_ACCOUNT_NOT_FOUND"
  | "INVALID_EXPENSE_ACCOUNT"
  | "PAYMENT_ACCOUNT_NOT_FOUND"
  | "INVALID_PAYMENT_ACCOUNT";

function sendBillError(res: Response, error: BillError) {
  if (
    error === "BILL_NOT_FOUND" ||
    error === "EXPENSE_ACCOUNT_NOT_FOUND" ||
    error === "PAYMENT_ACCOUNT_NOT_FOUND"
  ) {
    const message =
      error === "BILL_NOT_FOUND"
        ? "Recurring bill not found."
        : error === "EXPENSE_ACCOUNT_NOT_FOUND"
          ? "Expense account not found."
          : "Payment account not found.";

    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message,
      },
    });
    return;
  }

  const message =
    error === "INVALID_EXPENSE_ACCOUNT"
      ? "The expense account must be an EXPENSE account."
      : "The payment account must be an ASSET or LIABILITY account.";

  res.status(400).json({
    error: {
      code: "INVALID_ACCOUNT",
      message,
    },
  });
}

recurringBillsRouter.get("/", async (req, res) => {
  const query = listQuerySchema.parse(req.query);
  const active =
    query.active === undefined ? undefined : query.active === "true";

  const bills = await listBills(req.user!.id, active);

  res.json({ data: bills });
});

recurringBillsRouter.get("/:id", async (req, res) => {
  const bill = await getBill(req.user!.id, req.params.id);

  if (!bill) {
    sendBillError(res, "BILL_NOT_FOUND");
    return;
  }

  res.json({ data: bill });
});

recurringBillsRouter.post("/", async (req, res) => {
  const input = billSchema.parse(req.body);
  const result = await createBill(req.user!.id, input);

  if ("error" in result) {
    sendBillError(res, result.error!);
    return;
  }

  res.status(201).json({ data: result.bill });
});

recurringBillsRouter.patch("/:id", async (req, res) => {
  const input = billSchema.parse(req.body);
  const result = await updateBill(req.user!.id, req.params.id, input);

  if ("error" in result) {
    sendBillError(res, result.error!);
    return;
  }

  res.json({ data: result.bill });
});

recurringBillsRouter.delete("/:id", async (req, res) => {
  const deactivated = await deactivateBill(req.user!.id, req.params.id);

  if (!deactivated) {
    sendBillError(res, "BILL_NOT_FOUND");
    return;
  }

  res.status(204).end();
});
