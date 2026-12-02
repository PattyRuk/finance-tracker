import { prisma } from "../config/prisma.js";

// Part A uses one seeded user. Part B will replace this with the logged-in user.
const devUserId = "dev-user";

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

export function listTransactions() {
  return prisma.journalEntry.findMany({
    where: { userId: devUserId },
    include: { lines: true },
    orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
  });
}

export function getTransaction(id: string) {
  return prisma.journalEntry.findFirst({
    where: { id, userId: devUserId },
    include: { lines: true },
  });
}

export async function allAccountsBelongToUser(accountIds: string[]) {
  const uniqueAccountIds = [...new Set(accountIds)];

  const count = await prisma.ledgerAccount.count({
    where: {
      id: { in: uniqueAccountIds },
      userId: devUserId,
    },
  });

  return count === uniqueAccountIds.length;
}

export function createTransaction(input: TransactionInput) {
  return prisma.journalEntry.create({
    data: {
      userId: devUserId,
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

export async function updateTransaction(id: string, input: TransactionInput) {
  const existing = await getTransaction(id);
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

export async function deleteTransaction(id: string) {
  const existing = await getTransaction(id);
  if (!existing) return false;

  await prisma.$transaction([
    prisma.journalLine.deleteMany({ where: { journalEntryId: id } }),
    prisma.journalEntry.delete({ where: { id } }),
  ]);

  return true;
}
