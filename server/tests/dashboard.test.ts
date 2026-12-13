import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import {
  createAccount,
  registerUser,
  resetDatabase,
} from "./helpers.js";

describe("dashboard API", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("summarises income, expenses, and net cash movement", async () => {
    const agent = await registerUser("dashboard@example.com");
    const chequing = await createAccount(agent, "Chequing", "ASSET");
    const salary = await createAccount(agent, "Salary", "INCOME");
    const groceries = await createAccount(agent, "Groceries", "EXPENSE");

    await agent
      .post("/api/v1/transactions")
      .send({
        entryDate: "2026-12-01",
        description: "Salary",
        lines: [
          { ledgerAccountId: chequing.id, debitCents: 10000, creditCents: 0 },
          { ledgerAccountId: salary.id, debitCents: 0, creditCents: 10000 },
        ],
      })
      .expect(201);

    await agent
      .post("/api/v1/transactions")
      .send({
        entryDate: "2026-12-02",
        description: "Groceries",
        lines: [
          { ledgerAccountId: groceries.id, debitCents: 4500, creditCents: 0 },
          { ledgerAccountId: chequing.id, debitCents: 0, creditCents: 4500 },
        ],
      })
      .expect(201);

    const response = await agent
      .get("/api/v1/dashboard/summary?from=2026-12-01&to=2026-12-31")
      .expect(200);

    expect(response.body.data.incomeCents).toBe(10000);
    expect(response.body.data.expenseCents).toBe(4500);
    expect(response.body.data.netCents).toBe(5500);
    expect(response.body.data.recentTransactions).toHaveLength(2);
  });

  it("excludes transactions outside the date range", async () => {
    const agent = await registerUser("range@example.com");
    const chequing = await createAccount(agent, "Chequing", "ASSET");
    const groceries = await createAccount(agent, "Groceries", "EXPENSE");

    await agent
      .post("/api/v1/transactions")
      .send({
        entryDate: "2026-11-15",
        description: "November groceries",
        lines: [
          { ledgerAccountId: groceries.id, debitCents: 4500, creditCents: 0 },
          { ledgerAccountId: chequing.id, debitCents: 0, creditCents: 4500 },
        ],
      })
      .expect(201);

    const response = await agent
      .get("/api/v1/dashboard/summary?from=2026-12-01&to=2026-12-31")
      .expect(200);

    expect(response.body.data.expenseCents).toBe(0);
    expect(response.body.data.recentTransactions).toHaveLength(0);
  });
});
