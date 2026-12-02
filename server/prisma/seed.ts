import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client.js";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! }),
});

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "dev@example.com" },
    update: {},
    create: { id: "dev-user", email: "dev@example.com" },
  });

  for (const [name, accountType] of [
    ["Chequing", "ASSET"],
    ["Groceries", "EXPENSE"],
    ["Salary", "INCOME"],
  ]) {
    await prisma.ledgerAccount.upsert({
      where: { id: `${user.id}-${name.toLowerCase()}` },
      update: {},
      create: { id: `${user.id}-${name.toLowerCase()}`, userId: user.id, name, accountType },
    });
  }
}

main().finally(() => prisma.$disconnect());
