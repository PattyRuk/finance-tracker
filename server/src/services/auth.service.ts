import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";

export type SafeUser = {
  id: string;
  email: string;
  createdAt: Date;
};

function toSafeUser(user: {
  id: string;
  email: string;
  createdAt: Date;
}): SafeUser {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export async function registerUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existing) {
    return { error: "EMAIL_TAKEN" as const };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      passwordHash,
    },
  });

  return { user: toSafeUser(user) };
}

export async function loginUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user || !user.passwordHash) {
    return { error: "INVALID_CREDENTIALS" as const };
  }

  const matches = await bcrypt.compare(password, user.passwordHash);

  if (!matches) {
    return { error: "INVALID_CREDENTIALS" as const };
  }

  return { user: toSafeUser(user) };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    return null;
  }

  return toSafeUser(user);
}
