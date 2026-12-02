import { prisma } from "../config/prisma.js";

// Part A uses one seeded user. Part B will replace this with the logged-in user.
const devUserId = "dev-user";

function startOfDay(date: string) {
  return new Date(`${date}T00:00:00.000Z`);
}

function startOfNextDay(date: string) {
  const nextDay = startOfDay(date);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  return nextDay;
}

export async function getDashboardSummary(from: string, to: string) {
  const fromDate = startOfDay(from);
  const toDate = startOfNextDay(to);

  const lines = await prisma.journalLine.findMany({
    where: {
      entry: {
        userId: devUserId,
        status: "POSTED",
        entryDate: {
          gte: fromDate,
          lt: toDate,
        },
      },
    },
    include: {
      account: true,
    },
  });

  let incomeCents = 0;
  let expenseCents = 0;

  for (const line of lines) {
    if (line.account.accountType === "INCOME") {
      incomeCents += line.creditCents - line.debitCents;
    }

    if (line.account.accountType === "EXPENSE") {
      expenseCents += line.debitCents - line.creditCents;
    }
  }

  const recentTransactions = await prisma.journalEntry.findMany({
    where: {
      userId: devUserId,
      status: "POSTED",
      entryDate: {
        gte: fromDate,
        lt: toDate,
      },
    },
    include: {
      lines: true,
    },
    orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
    take: 5,
  });

  return {
    incomeCents,
    expenseCents,
    netCents: incomeCents - expenseCents,
    recentTransactions,
  };
}
