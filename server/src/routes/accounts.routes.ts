import { Router } from "express";
import { z } from "zod";
import {
  listAccounts,
  getAccount,
  createAccount,
  updateAccount,
  archiveAccount,
} from "../services/accounts.service.js";

export const accountsRouter = Router();

const accountType = z.enum(["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"]);

const createSchema = z.object({
  name: z.string().min(1),
  accountType: accountType,
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  accountType: accountType.optional(),
  isActive: z.boolean().optional(),
});

accountsRouter.get("/", async (_req, res) => {
  const accounts = await listAccounts();
  res.json({ data: accounts });
});

accountsRouter.post("/", async (req, res) => {
  const input = createSchema.parse(req.body);
  const account = await createAccount(input);
  res.status(201).json({ data: account });
});

accountsRouter.get("/:id", async (req, res) => {
  const account = await getAccount(req.params.id);
  if (!account) {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Account not found." } });
    return;
  }
  res.json({ data: account });
});

accountsRouter.patch("/:id", async (req, res) => {
  const changes = updateSchema.parse(req.body);
  const account = await updateAccount(req.params.id, changes);
  if (!account) {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Account not found." } });
    return;
  }
  res.json({ data: account });
});

accountsRouter.delete("/:id", async (req, res) => {
  const archived = await archiveAccount(req.params.id);
  if (!archived) {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Account not found." } });
    return;
  }
  res.status(204).end();
});
