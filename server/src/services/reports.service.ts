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

function monthStart(month: string) {
  return new Date(`${month}-01T00:00:00.000Z`);
}

function nextMonthStart(month: string) {
  const start = monthStart(month);
  start.setUTCMonth(start.getUTCMonth() + 1);
  return start;
}

function monthKey(date: Date) {
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${date.getUTCFullYear()}-${month}`;
}

function listMonths(from: string, to: string) {
  const months: string[] = [];
  const current = new Date(`${from.slice(0, 7)}-01T00:00:00.000Z`);
  const last = new Date(`${to.slice(0, 7)}-01T00:00:00.000Z`);

  while (current <= last) {
    months.push(monthKey(current));
    current.setUTCMonth(current.getUTCMonth() + 1);
  }

  return months;
}

function csvValue(value: string | number) {
  const text = String(value);

  if (text.includes('"') || text.includes(",") || text.includes("\n")) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return `"${text}"`;
}

export async function getCategorySummary(month: string) {
  const start = monthStart(month);
  const end = nextMonthStart(month);

  const categories = await prisma.ledgerAccount.findMany({
    where: {
      userId: devUserId,
      accountType: "EXPENSE",
      isActive: true,
    },
    orderBy: { name: "asc" },
  });

  const lines = await prisma.journalLine.findMany({
    where: {
      account: {
        userId: devUserId,
        accountType: "EXPENSE",
      },
      entry: {
        userId: devUserId,
        status: "POSTED",
        entryDate: {
          gte: start,
          lt: end,
        },
      },
    },
  });

  const totals = new Map<string, number>();

  for (const line of lines) {
    const current = totals.get(line.ledgerAccountId) ?? 0;
    totals.set(
      line.ledgerAccountId,
      current + line.debitCents - line.creditCents
    );
  }

  return categories.map((category) => ({
    categoryAccountId: category.id,
    categoryName: category.name,
    actualCents: totals.get(category.id) ?? 0,
  }));
}

export async function getCashFlow(from: string, to: string) {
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
      entry: true,
    },
  });

  const buckets = new Map<string, { incomeCents: number; expenseCents: number }>();

  for (const month of listMonths(from, to)) {
    buckets.set(month, { incomeCents: 0, expenseCents: 0 });
  }

  for (const line of lines) {
    const month = monthKey(line.entry.entryDate);
    const bucket = buckets.get(month);

    if (!bucket) {
      continue;
    }

    if (line.account.accountType === "INCOME") {
      bucket.incomeCents += line.creditCents - line.debitCents;
    }

    if (line.account.accountType === "EXPENSE") {
      bucket.expenseCents += line.debitCents - line.creditCents;
    }
  }

  return [...buckets.entries()].map(([month, totals]) => ({
    month,
    incomeCents: totals.incomeCents,
    expenseCents: totals.expenseCents,
    netCents: totals.incomeCents - totals.expenseCents,
  }));
}

export async function getTransactionsCsv(from: string, to: string) {
  const fromDate = startOfDay(from);
  const toDate = startOfNextDay(to);

  const transactions = await prisma.journalEntry.findMany({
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
    orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
  });

  const header = ["Date", "Description", "Reference", "Total Cents", "Status"];

  const rows = transactions.map((transaction) => {
    const totalCents = transaction.lines.reduce(
      (sum, line) => sum + line.debitCents,
      0
    );
    const date = transaction.entryDate.toISOString().slice(0, 10);

    return [
      date,
      transaction.description,
      transaction.reference ?? "",
      totalCents,
      transaction.status,
    ]
      .map(csvValue)
      .join(",");
  });

  return [header.map(csvValue).join(","), ...rows].join("\n");
}
