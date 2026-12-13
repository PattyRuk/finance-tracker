import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

export function api() {
  return request.agent(app);
}

export async function resetDatabase() {
  await prisma.journalLine.deleteMany();
  await prisma.journalEntry.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.recurringBill.deleteMany();
  await prisma.ledgerAccount.deleteMany();
  await prisma.user.deleteMany();
}

export async function registerUser(
  email = "test@example.com",
  password = "Password123!"
) {
  const agent = request.agent(app);

  await agent
    .post("/api/v1/auth/register")
    .send({ email, password })
    .expect(201);

  return agent;
}

export type ApiAgent = Awaited<ReturnType<typeof registerUser>>;

export async function createAccount(
  agent: ApiAgent,
  name: string,
  accountType: "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE"
) {
  const response = await agent
    .post("/api/v1/accounts")
    .send({ name, accountType })
    .expect(201);

  return response.body.data as {
    id: string;
    name: string;
    accountType: string;
  };
}
