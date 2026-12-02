import { prisma } from "../config/prisma.js";

// Part A uses one seeded user. Part B will replace this with the logged-in user.
const devUserId = "dev-user";

export function listAccounts() {
  return prisma.ledgerAccount.findMany({
    where: { userId: devUserId, isActive: true },
    orderBy: { name: "asc" },
  });
}

export function getAccount(id: string) {
  return prisma.ledgerAccount.findFirst({
    where: { id, userId: devUserId },
  });
}

export function createAccount(input: { name: string; accountType: string }) {
  return prisma.ledgerAccount.create({
    data: {
      userId: devUserId,
      name: input.name,
      accountType: input.accountType,
    },
  });
}

export async function updateAccount(
  id: string,
  changes: { name?: string; accountType?: string; isActive?: boolean }
) {
  const account = await getAccount(id);
  if (!account) return null;

  return prisma.ledgerAccount.update({
    where: { id },
    data: changes,
  });
}

export async function archiveAccount(id: string) {
  const account = await getAccount(id);
  if (!account) return false;

  await prisma.ledgerAccount.update({
    where: { id },
    data: { isActive: false },
  });
  return true;
}
