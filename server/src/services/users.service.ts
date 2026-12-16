import { prisma } from "../config/prisma.js";
import { safeUserSelect } from "./auth.service.js";

export type ProfileUpdateInput = {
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
};

export async function getProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });
}

export async function updateProfile(
  userId: string,
  input: ProfileUpdateInput
) {
  return prisma.user.update({
    where: { id: userId },
    data: input,
    select: safeUserSelect,
  });
}
