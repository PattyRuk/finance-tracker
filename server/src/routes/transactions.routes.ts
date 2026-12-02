import { Router, type Response } from "express";
import { z } from "zod";
import {
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  allAccountsBelongToUser,
} from "../services/transactions.service.js";

export const transactionsRouter = Router();

const lineSchema = z
  .object({
    ledgerAccountId: z.string().min(1),
    debitCents: z.number().int().nonnegative().default(0),
    creditCents: z.number().int().nonnegative().default(0),
    memo: z.string().optional(),
  })
  .refine(
    (line) => (line.debitCents > 0) !== (line.creditCents > 0),
    {
      message:
        "Each line needs exactly one of debitCents or creditCents to be greater than zero.",
    }
  );

const transactionSchema = z
  .object({
    entryDate: z.iso.date().transform((value) => new Date(value)),
    description: z.string().trim().min(1),
    reference: z.string().optional(),
    status: z.enum(["DRAFT", "POSTED"]).optional(),
    lines: z.array(lineSchema).min(2),
  })
  .superRefine((transaction, context) => {
    const totalDebits = transaction.lines.reduce(
      (total, line) => total + line.debitCents,
      0
    );

    const totalCredits = transaction.lines.reduce(
      (total, line) => total + line.creditCents,
      0
    );

    if (totalDebits !== totalCredits) {
      context.addIssue({
        code: "custom",
        path: ["lines"],
        message: "Total debits must equal total credits.",
      });
    }
  });

function notFound(res: Response) {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Transaction not found.",
    },
  });
}

function invalidAccount(res: Response) {
  res.status(400).json({
    error: {
      code: "INVALID_ACCOUNT",
      message: "One or more ledger accounts were not found.",
    },
  });
}

transactionsRouter.get("/", async (_req, res) => {
  const transactions = await listTransactions();
  res.json({ data: transactions });
});

transactionsRouter.post("/", async (req, res) => {
  const input = transactionSchema.parse(req.body);

  const accountsAreValid = await allAccountsBelongToUser(
    input.lines.map((line) => line.ledgerAccountId)
  );

  if (!accountsAreValid) {
    invalidAccount(res);
    return;
  }

  const transaction = await createTransaction(input);
  res.status(201).json({ data: transaction });
});

transactionsRouter.get("/:id", async (req, res) => {
  const transaction = await getTransaction(req.params.id);

  if (!transaction) {
    notFound(res);
    return;
  }

  res.json({ data: transaction });
});

// PATCH replaces the whole transaction. Send the same shape as POST.
transactionsRouter.patch("/:id", async (req, res) => {
  const input = transactionSchema.parse(req.body);

  const accountsAreValid = await allAccountsBelongToUser(
    input.lines.map((line) => line.ledgerAccountId)
  );

  if (!accountsAreValid) {
    invalidAccount(res);
    return;
  }

  const transaction = await updateTransaction(req.params.id, input);

  if (!transaction) {
    notFound(res);
    return;
  }

  res.json({ data: transaction });
});

transactionsRouter.delete("/:id", async (req, res) => {
  const deleted = await deleteTransaction(req.params.id);

  if (!deleted) {
    notFound(res);
    return;
  }

  res.status(204).end();
});
