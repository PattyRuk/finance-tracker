import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import {
  createAccount,
  registerUser,
  resetDatabase,
} from "./helpers.js";

describe("transactions API", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("creates a balanced transaction", async () => {
    const agent = await registerUser("tx@example.com");
    const chequing = await createAccount(agent, "Chequing", "ASSET");
    const groceries = await createAccount(agent, "Groceries", "EXPENSE");

    const response = await agent
      .post("/api/v1/transactions")
      .send({
        entryDate: "2026-12-01",
        description: "Weekly groceries",
        lines: [
          { ledgerAccountId: groceries.id, debitCents: 4500, creditCents: 0 },
          { ledgerAccountId: chequing.id, debitCents: 0, creditCents: 4500 },
        ],
      })
      .expect(201);

    expect(response.body.data.description).toBe("Weekly groceries");
    expect(response.body.data.lines).toHaveLength(2);
  });

  it("rejects an unbalanced transaction", async () => {
    const agent = await registerUser("unbalanced@example.com");
    const chequing = await createAccount(agent, "Chequing", "ASSET");
    const groceries = await createAccount(agent, "Groceries", "EXPENSE");

    const response = await agent
      .post("/api/v1/transactions")
      .send({
        entryDate: "2026-12-01",
        description: "Bad entry",
        lines: [
          { ledgerAccountId: groceries.id, debitCents: 4500, creditCents: 0 },
          { ledgerAccountId: chequing.id, debitCents: 0, creditCents: 4000 },
        ],
      })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects lines that reference another user's account", async () => {
    const alice = await registerUser("alice-tx@example.com");
    const bob = await registerUser("bob-tx@example.com");

    const aliceAccount = await createAccount(alice, "Alice Cash", "ASSET");
    const bobExpense = await createAccount(bob, "Bob Expense", "EXPENSE");

    const response = await bob
      .post("/api/v1/transactions")
      .send({
        entryDate: "2026-12-01",
        description: "Cross-user entry",
        lines: [
          { ledgerAccountId: bobExpense.id, debitCents: 1000, creditCents: 0 },
          { ledgerAccountId: aliceAccount.id, debitCents: 0, creditCents: 1000 },
        ],
      })
      .expect(400);

    expect(response.body.error.code).toBe("INVALID_ACCOUNT");
  });

  it("updates and deletes a transaction", async () => {
    const agent = await registerUser("edit@example.com");
    const chequing = await createAccount(agent, "Chequing", "ASSET");
    const groceries = await createAccount(agent, "Groceries", "EXPENSE");

    const created = await agent
      .post("/api/v1/transactions")
      .send({
        entryDate: "2026-12-01",
        description: "Original",
        lines: [
          { ledgerAccountId: groceries.id, debitCents: 2000, creditCents: 0 },
          { ledgerAccountId: chequing.id, debitCents: 0, creditCents: 2000 },
        ],
      })
      .expect(201);

    const id = created.body.data.id;

    const updated = await agent
      .patch(`/api/v1/transactions/${id}`)
      .send({
        entryDate: "2026-12-02",
        description: "Updated",
        lines: [
          { ledgerAccountId: groceries.id, debitCents: 3000, creditCents: 0 },
          { ledgerAccountId: chequing.id, debitCents: 0, creditCents: 3000 },
        ],
      })
      .expect(200);

    expect(updated.body.data.description).toBe("Updated");

    await agent.delete(`/api/v1/transactions/${id}`).expect(204);

    const list = await agent.get("/api/v1/transactions").expect(200);
    expect(list.body.data).toHaveLength(0);
  });
});
