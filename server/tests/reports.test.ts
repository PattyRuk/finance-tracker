import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import { createAccount, registerUser, resetDatabase } from "./helpers.js";

describe("reports API", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function seedDecember(
    agent: Awaited<ReturnType<typeof registerUser>>
  ) {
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
        entryDate: "2026-12-05",
        description: "Groceries",
        lines: [
          { ledgerAccountId: groceries.id, debitCents: 4500, creditCents: 0 },
          { ledgerAccountId: chequing.id, debitCents: 0, creditCents: 4500 },
        ],
      })
      .expect(201);
  }

  it("summarises category spending", async () => {
    const agent = await registerUser("reports@example.com");
    await seedDecember(agent);

    const response = await agent
      .get("/api/v1/reports/category-summary?month=2026-12")
      .expect(200);

    const groceries = response.body.data.find(
      (row: { categoryName: string }) => row.categoryName === "Groceries"
    );

    expect(groceries.actualCents).toBe(4500);
  });

  it("returns monthly cash flow", async () => {
    const agent = await registerUser("cashflow@example.com");
    await seedDecember(agent);

    const response = await agent
      .get("/api/v1/reports/cash-flow?from=2026-12-01&to=2026-12-31")
      .expect(200);

    expect(response.body.data).toEqual([
      {
        month: "2026-12",
        incomeCents: 10000,
        expenseCents: 4500,
        netCents: 5500,
      },
    ]);
  });

  it("exports transactions as CSV", async () => {
    const agent = await registerUser("csv@example.com");
    await seedDecember(agent);

    const response = await agent
      .get("/api/v1/reports/transactions.csv?from=2026-12-01&to=2026-12-31")
      .expect(200);

    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.text).toContain(
      '"Date","Description","Reference","Total Cents","Status"'
    );
    expect(response.text).toContain('"Groceries"');
  });
});
