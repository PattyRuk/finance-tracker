import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import { createAccount, registerUser, resetDatabase } from "./helpers.js";

describe("budgets API", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("creates a budget and reports actual spending", async () => {
    const agent = await registerUser("budget@example.com");
    const chequing = await createAccount(agent, "Chequing", "ASSET");
    const groceries = await createAccount(agent, "Groceries", "EXPENSE");

    const created = await agent
      .post("/api/v1/budgets")
      .send({
        categoryAccountId: groceries.id,
        month: "2026-12",
        limitCents: 50000,
      })
      .expect(201);

    expect(created.body.data.limitCents).toBe(50000);

    await agent
      .post("/api/v1/transactions")
      .send({
        entryDate: "2026-12-05",
        description: "Groceries",
        lines: [
          { ledgerAccountId: groceries.id, debitCents: 12500, creditCents: 0 },
          { ledgerAccountId: chequing.id, debitCents: 0, creditCents: 12500 },
        ],
      })
      .expect(201);

    const list = await agent
      .get("/api/v1/budgets?month=2026-12")
      .expect(200);

    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].actualCents).toBe(12500);
    expect(list.body.data[0].remainingCents).toBe(37500);
  });

  it("rejects a budget for a non-expense account", async () => {
    const agent = await registerUser("badbudget@example.com");
    const chequing = await createAccount(agent, "Chequing", "ASSET");

    const response = await agent
      .post("/api/v1/budgets")
      .send({
        categoryAccountId: chequing.id,
        month: "2026-12",
        limitCents: 50000,
      })
      .expect(400);

    expect(response.body.error.code).toBe("INVALID_CATEGORY");
  });

  it("rejects a duplicate budget for the same category and month", async () => {
    const agent = await registerUser("dupebudget@example.com");
    const groceries = await createAccount(agent, "Groceries", "EXPENSE");

    const body = {
      categoryAccountId: groceries.id,
      month: "2026-12",
      limitCents: 50000,
    };

    await agent.post("/api/v1/budgets").send(body).expect(201);

    const response = await agent
      .post("/api/v1/budgets")
      .send({ ...body, limitCents: 60000 })
      .expect(409);

    expect(response.body.error.code).toBe("DUPLICATE_BUDGET");
  });

  it("updates and deletes a budget", async () => {
    const agent = await registerUser("editbudget@example.com");
    const groceries = await createAccount(agent, "Groceries", "EXPENSE");

    const created = await agent
      .post("/api/v1/budgets")
      .send({
        categoryAccountId: groceries.id,
        month: "2026-12",
        limitCents: 50000,
      })
      .expect(201);

    const id = created.body.data.id;

    const updated = await agent
      .patch(`/api/v1/budgets/${id}`)
      .send({ limitCents: 60000 })
      .expect(200);

    expect(updated.body.data.limitCents).toBe(60000);

    await agent.delete(`/api/v1/budgets/${id}`).expect(204);

    const list = await agent.get("/api/v1/budgets?month=2026-12").expect(200);
    expect(list.body.data).toHaveLength(0);
  });
});
