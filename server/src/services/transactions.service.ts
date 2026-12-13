import { prisma } from "../config/prisma.js";

type TransactionLineInput = {
  ledgerAccountId: string;
  debitCents: number;
  creditCents: number;
  memo?: string;
};

type TransactionInput = {
  entryDate: Date;
  description: string;
  reference?: string;
  status?: string;
  lines: TransactionLineInput[];
};

export function listTransactions(userId: string) {
  return prisma.journalEntry.findMany({
    where: { userId },
    include: { lines: true },
    orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
  });
}

export function getTransaction(userId: string, id: string) {
  return prisma.journalEntry.findFirst({
    where: { id, userId },
    include: { lines: true },
  });
}

export async function allAccountsBelongToUser(
  userId: string,
  accountIds: string[]
) {
  const uniqueAccountIds = [...new Set(accountIds)];

  const count = await prisma.ledgerAccount.count({
    where: {
      id: { in: uniqueAccountIds },
      userId,
    },
  });

  return count === uniqueAccountIds.length;
}

export function createTransaction(userId: string, input: TransactionInput) {
  return prisma.journalEntry.create({
    data: {
      userId,
      entryDate: input.entryDate,
      description: input.description,
      reference: input.reference ?? null,
      status: input.status ?? "POSTED",
      lines: {
        create: input.lines.map((line) => ({
          ledgerAccountId: line.ledgerAccountId,
          debitCents: line.debitCents,
          creditCents: line.creditCents,
          memo: line.memo ?? null,
        })),
      },
    },
    include: { lines: true },
  });
}

export async function updateTransaction(
  userId: string,
  id: string,
  input: TransactionInput
) {
  const existing = await getTransaction(userId, id);
  if (!existing) return null;

  return prisma.$transaction(async (tx) => {
    // Remove the old lines, then create the replacement lines.
    await tx.journalLine.deleteMany({ where: { journalEntryId: id } });

    return tx.journalEntry.update({
      where: { id },
      data: {
        entryDate: input.entryDate,
        description: input.description,
        reference: input.reference ?? null,
        status: input.status ?? "POSTED",
        lines: {
          create: input.lines.map((line) => ({
            ledgerAccountId: line.ledgerAccountId,
            debitCents: line.debitCents,
            creditCents: line.creditCents,
            memo: line.memo ?? null,
          })),
        },
      },
      include: { lines: true },
    });
  });
}

export async function deleteTransaction(userId: string, id: string) {
  const existing = await getTransaction(userId, id);
  if (!existing) return false;

  await prisma.$transaction([
    prisma.journalLine.deleteMany({ where: { journalEntryId: id } }),
    prisma.journalEntry.delete({ where: { id } }),
  ]);

  return true;
}
