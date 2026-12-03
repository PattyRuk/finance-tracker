import { prisma } from "../config/prisma.js";

// Part A uses one seeded user. Part B will replace this with the logged-in user.
const devUserId = "dev-user";

function monthRange(month: string) {
  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);

  return { start, end };
}

async function addActuals<
  T extends { categoryAccountId: string; limitCents: number }
>(budgets: T[], month: string) {
  const { start, end } = monthRange(month);
  const categoryIds = [
    ...new Set(budgets.map((budget) => budget.categoryAccountId)),
  ];

  const lines = await prisma.journalLine.findMany({
    where: {
      ledgerAccountId: { in: categoryIds },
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

  const actualByCategory = new Map<string, number>();

  for (const line of lines) {
    const current = actualByCategory.get(line.ledgerAccountId) ?? 0;

    actualByCategory.set(
      line.ledgerAccountId,
      current + line.debitCents - line.creditCents
    );
  }

  return budgets.map((budget) => {
    const actualCents = actualByCategory.get(budget.categoryAccountId) ?? 0;

    return {
      ...budget,
      actualCents,
      remainingCents: budget.limitCents - actualCents,
    };
  });
}

export async function listBudgets(month: string) {
  const budgets = await prisma.budget.findMany({
    where: {
      userId: devUserId,
      month,
    },
    include: {
      categoryAccount: true,
    },
  });

  const budgetsWithActuals = await addActuals(budgets, month);

  return budgetsWithActuals.sort((a, b) =>
    a.categoryAccount.name.localeCompare(b.categoryAccount.name)
  );
}

export async function createBudget(input: {
  categoryAccountId: string;
  month: string;
  limitCents: number;
}) {
  const account = await prisma.ledgerAccount.findFirst({
    where: {
      id: input.categoryAccountId,
      userId: devUserId,
      isActive: true,
    },
  });

  if (!account) {
    return { error: "ACCOUNT_NOT_FOUND" as const };
  }

  if (account.accountType !== "EXPENSE") {
    return { error: "INVALID_CATEGORY" as const };
  }

  const existing = await prisma.budget.findFirst({
    where: {
      userId: devUserId,
      categoryAccountId: input.categoryAccountId,
      month: input.month,
    },
  });

  if (existing) {
    return { error: "DUPLICATE_BUDGET" as const };
  }

  const budget = await prisma.budget.create({
    data: {
      userId: devUserId,
      categoryAccountId: input.categoryAccountId,
      month: input.month,
      limitCents: input.limitCents,
    },
    include: {
      categoryAccount: true,
    },
  });

  const [budgetWithActuals] = await addActuals([budget], input.month);

  return { budget: budgetWithActuals };
}

export async function updateBudget(id: string, limitCents: number) {
  const existing = await prisma.budget.findFirst({
    where: {
      id,
      userId: devUserId,
    },
  });

  if (!existing) {
    return null;
  }

  const budget = await prisma.budget.update({
    where: { id },
    data: { limitCents },
    include: {
      categoryAccount: true,
    },
  });

  const [budgetWithActuals] = await addActuals([budget], budget.month);

  return budgetWithActuals;
}

export async function deleteBudget(id: string) {
  const existing = await prisma.budget.findFirst({
    where: {
      id,
      userId: devUserId,
    },
  });

  if (!existing) {
    return false;
  }

  await prisma.budget.delete({
    where: { id },
  });

  return true;
}
