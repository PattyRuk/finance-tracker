import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";

export type SafeUser = {
  id: string;
  email: string;
  displayName: string | null;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  country: string | null;
  avatarUrl: string | null;
  createdAt: Date;
};

export const safeUserSelect = {
  id: true,
  email: true,
  displayName: true,
  firstName: true,
  lastName: true,
  phone: true,
  addressLine1: true,
  addressLine2: true,
  city: true,
  province: true,
  postalCode: true,
  country: true,
  avatarUrl: true,
  createdAt: true,
} as const;

export async function registerUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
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
    select: safeUserSelect,
  });

  return { user };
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

  const safeUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: safeUserSelect,
  });

  if (!safeUser) {
    return { error: "INVALID_CREDENTIALS" as const };
  }

  return { user: safeUser };
}

export async function getCurrentUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });
}
