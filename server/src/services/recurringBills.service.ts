import { prisma } from "../config/prisma.js";

// Part A uses one seeded user. Part B will replace this with the logged-in user.
const devUserId = "dev-user";

const billInclude = {
  expenseAccount: true,
  paymentAccount: true,
};

export type RecurringBillInput = {
  name: string;
  expenseAccountId: string;
  paymentAccountId: string;
  amountCents: number;
  frequency: string;
  nextDueDate: Date;
  isActive?: boolean;
};

export type BillAccountError =
  | "EXPENSE_ACCOUNT_NOT_FOUND"
  | "INVALID_EXPENSE_ACCOUNT"
  | "PAYMENT_ACCOUNT_NOT_FOUND"
  | "INVALID_PAYMENT_ACCOUNT";

export async function validateBillAccounts(
  expenseAccountId: string,
  paymentAccountId: string
): Promise<BillAccountError | null> {
  const accountIds = [...new Set([expenseAccountId, paymentAccountId])];

  const accounts = await prisma.ledgerAccount.findMany({
    where: {
      id: { in: accountIds },
      userId: devUserId,
    },
  });

  const expenseAccount = accounts.find(
    (account) => account.id === expenseAccountId
  );

  const paymentAccount = accounts.find(
    (account) => account.id === paymentAccountId
  );

  if (!expenseAccount) {
    return "EXPENSE_ACCOUNT_NOT_FOUND";
  }

  if (expenseAccount.accountType !== "EXPENSE") {
    return "INVALID_EXPENSE_ACCOUNT";
  }

  if (!paymentAccount) {
    return "PAYMENT_ACCOUNT_NOT_FOUND";
  }

  if (
    paymentAccount.accountType !== "ASSET" &&
    paymentAccount.accountType !== "LIABILITY"
  ) {
    return "INVALID_PAYMENT_ACCOUNT";
  }

  return null;
}

export function listBills(active?: boolean) {
  return prisma.recurringBill.findMany({
    where: {
      userId: devUserId,
      ...(active === undefined ? {} : { isActive: active }),
    },
    include: billInclude,
    orderBy: [{ isActive: "desc" }, { nextDueDate: "asc" }, { name: "asc" }],
  });
}

export function getBill(id: string) {
  return prisma.recurringBill.findFirst({
    where: {
      id,
      userId: devUserId,
    },
    include: billInclude,
  });
}

export async function createBill(input: RecurringBillInput) {
  const accountError = await validateBillAccounts(
    input.expenseAccountId,
    input.paymentAccountId
  );

  if (accountError) {
    return { error: accountError };
  }

  const bill = await prisma.recurringBill.create({
    data: {
      userId: devUserId,
      name: input.name,
      expenseAccountId: input.expenseAccountId,
      paymentAccountId: input.paymentAccountId,
      amountCents: input.amountCents,
      frequency: input.frequency,
      nextDueDate: input.nextDueDate,
      isActive: input.isActive ?? true,
    },
    include: billInclude,
  });

  return { bill };
}

export async function updateBill(id: string, input: RecurringBillInput) {
  const existing = await getBill(id);

  if (!existing) {
    return { error: "BILL_NOT_FOUND" as const };
  }

  const accountError = await validateBillAccounts(
    input.expenseAccountId,
    input.paymentAccountId
  );

  if (accountError) {
    return { error: accountError };
  }

  const bill = await prisma.recurringBill.update({
    where: { id },
    data: {
      name: input.name,
      expenseAccountId: input.expenseAccountId,
      paymentAccountId: input.paymentAccountId,
      amountCents: input.amountCents,
      frequency: input.frequency,
      nextDueDate: input.nextDueDate,
      ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
    },
    include: billInclude,
  });

  return { bill };
}

export async function deactivateBill(id: string) {
  const existing = await prisma.recurringBill.findFirst({
    where: {
      id,
      userId: devUserId,
    },
  });

  if (!existing) {
    return false;
  }

  await prisma.recurringBill.update({
    where: { id },
    data: { isActive: false },
  });

  return true;
}
