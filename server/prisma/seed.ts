import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client.js";
import bcrypt from "bcryptjs";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 10);

  const user = await prisma.user.upsert({
    where: { email: "dev@example.com" },
    update: {
      displayName: "Dev User",
    },
    create: {
      email: "dev@example.com",
      passwordHash,
      displayName: "Dev User",
    },
  });

  const accountNames = ["Chequing", "Savings", "Groceries"];

  for (const name of accountNames) {
    const existing = await prisma.ledgerAccount.findFirst({
      where: { userId: user.id, name },
    });

    if (!existing) {
      await prisma.ledgerAccount.create({
        data: {
          userId: user.id,
          name,
          accountType:
            name === "Groceries"
              ? "EXPENSE"
              : "ASSET",
        },
      });
    }
  }

  console.log("Seed complete:", { user: user.email });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
