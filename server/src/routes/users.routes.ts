import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { getProfile, updateProfile } from "../services/users.service.js";

export const usersRouter = Router();

usersRouter.use(requireAuth);

const optionalText = z
  .string()
  .trim()
  .max(120)
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .optional();

const profileSchema = z.object({
  displayName: optionalText,
  firstName: optionalText,
  lastName: optionalText,
  phone: optionalText,
  addressLine1: optionalText,
  addressLine2: optionalText,
  city: optionalText,
  province: optionalText,
  postalCode: optionalText,
  country: optionalText,
  avatarUrl: z
    .string()
    .trim()
    .max(500)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional()
    .refine(
      (value) =>
        value === undefined ||
        value === null ||
        /^https?:\/\/.+/i.test(value),
      { message: "Avatar URL must start with http:// or https://." }
    ),
});

function normalizeProfileInput(input: z.infer<typeof profileSchema>) {
  return {
    displayName: input.displayName ?? null,
    firstName: input.firstName ?? null,
    lastName: input.lastName ?? null,
    phone: input.phone ?? null,
    addressLine1: input.addressLine1 ?? null,
    addressLine2: input.addressLine2 ?? null,
    city: input.city ?? null,
    province: input.province ?? null,
    postalCode: input.postalCode ?? null,
    country: input.country ?? null,
    avatarUrl: input.avatarUrl ?? null,
  };
}

usersRouter.get("/me", async (req, res) => {
  const user = await getProfile(req.user!.id);

  if (!user) {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "User not found.",
      },
    });
    return;
  }

  res.json({ data: user });
});

usersRouter.patch("/me", async (req, res) => {
  const input = profileSchema.parse(req.body);
  const user = await updateProfile(req.user!.id, normalizeProfileInput(input));

  res.json({ data: user });
});
