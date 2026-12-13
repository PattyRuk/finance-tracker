import { prisma } from "../config/prisma.js";

export function listAccounts(userId: string) {
  return prisma.ledgerAccount.findMany({
    where: { userId, isActive: true },
    orderBy: { name: "asc" },
  });
}

export function getAccount(userId: string, id: string) {
  return prisma.ledgerAccount.findFirst({
    where: { id, userId },
  });
}

export function createAccount(
  userId: string,
  input: { name: string; accountType: string }
) {
  return prisma.ledgerAccount.create({
    data: {
      userId,
      name: input.name,
      accountType: input.accountType,
    },
  });
}

export async function updateAccount(
  userId: string,
  id: string,
  changes: { name?: string; accountType?: string; isActive?: boolean }
) {
  const account = await getAccount(userId, id);
  if (!account) return null;

  return prisma.ledgerAccount.update({
    where: { id },
    data: changes,
  });
}

export async function archiveAccount(userId: string, id: string) {
  const account = await getAccount(userId, id);
  if (!account) return false;

  await prisma.ledgerAccount.update({
    where: { id },
    data: { isActive: false },
  });
  return true;
}
