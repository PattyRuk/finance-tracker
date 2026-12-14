import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import { createAccount, registerUser, resetDatabase } from "./helpers.js";

describe("recurring bills API", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("creates a bill and lists it as active", async () => {
    const agent = await registerUser("bills@example.com");
    const rent = await createAccount(agent, "Rent", "EXPENSE");
    const chequing = await createAccount(agent, "Chequing", "ASSET");

    const created = await agent
      .post("/api/v1/recurring-bills")
      .send({
        name: "Monthly rent",
        expenseAccountId: rent.id,
        paymentAccountId: chequing.id,
        amountCents: 120000,
        frequency: "MONTHLY",
        nextDueDate: "2026-12-25",
      })
      .expect(201);

    expect(created.body.data.name).toBe("Monthly rent");

    const active = await agent
      .get("/api/v1/recurring-bills?active=true")
      .expect(200);

    expect(active.body.data).toHaveLength(1);
    expect(active.body.data[0].expenseAccount.name).toBe("Rent");
    expect(active.body.data[0].paymentAccount.name).toBe("Chequing");
  });

  it("rejects a payment account that is not an asset or liability", async () => {
    const agent = await registerUser("badbill@example.com");
    const rent = await createAccount(agent, "Rent", "EXPENSE");
    const salary = await createAccount(agent, "Salary", "INCOME");

    const response = await agent
      .post("/api/v1/recurring-bills")
      .send({
        name: "Bad bill",
        expenseAccountId: rent.id,
        paymentAccountId: salary.id,
        amountCents: 1000,
        frequency: "MONTHLY",
        nextDueDate: "2026-12-25",
      })
      .expect(400);

    expect(response.body.error.code).toBe("INVALID_ACCOUNT");
  });

  it("deactivates a bill", async () => {
    const agent = await registerUser("deactivate@example.com");
    const rent = await createAccount(agent, "Rent", "EXPENSE");
    const chequing = await createAccount(agent, "Chequing", "ASSET");

    const created = await agent
      .post("/api/v1/recurring-bills")
      .send({
        name: "Internet",
        expenseAccountId: rent.id,
        paymentAccountId: chequing.id,
        amountCents: 8000,
        frequency: "MONTHLY",
        nextDueDate: "2026-12-18",
      })
      .expect(201);

    const id = created.body.data.id;

    await agent.delete(`/api/v1/recurring-bills/${id}`).expect(204);

    const active = await agent
      .get("/api/v1/recurring-bills?active=true")
      .expect(200);

    expect(active.body.data).toHaveLength(0);

    const all = await agent.get("/api/v1/recurring-bills").expect(200);
    expect(all.body.data).toHaveLength(1);
    expect(all.body.data[0].isActive).toBe(false);
  });
});
