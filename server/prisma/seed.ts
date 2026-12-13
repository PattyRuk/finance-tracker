import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client.js";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! }),
});

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 10);

  const user = await prisma.user.upsert({
    where: { email: "dev@example.com" },
    update: { passwordHash },
    create: { id: "dev-user", email: "dev@example.com", passwordHash },
  });

  for (const [name, accountType] of [
    ["Chequing", "ASSET"],
    ["Groceries", "EXPENSE"],
    ["Salary", "INCOME"],
  ]) {
    await prisma.ledgerAccount.upsert({
      where: { id: `${user.id}-${name.toLowerCase()}` },
      update: {},
      create: {
        id: `${user.id}-${name.toLowerCase()}`,
        userId: user.id,
        name,
        accountType,
      },
    });
  }
}

main().finally(() => prisma.$disconnect());
