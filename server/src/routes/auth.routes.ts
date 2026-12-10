import { Router } from "express";
import { z } from "zod";
import {
  getCurrentUser,
  loginUser,
  registerUser,
} from "../services/auth.service.js";
import {
  clearSessionCookieOptions,
  requireAuth,
  sessionCookieOptions,
  signSession,
} from "../middleware/auth.js";

export const authRouter = Router();

const credentialsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
});

authRouter.post("/register", async (req, res) => {
  const input = credentialsSchema.parse(req.body);
  const result = await registerUser(input.email, input.password);

  if ("error" in result) {
    res.status(409).json({
      error: {
        code: "EMAIL_TAKEN",
        message: "An account with this email already exists.",
      },
    });
    return;
  }

  const token = signSession(result.user);
  res.cookie("session", token, sessionCookieOptions());

  res.status(201).json({ data: result.user });
});

authRouter.post("/login", async (req, res) => {
  const input = credentialsSchema.parse(req.body);
  const result = await loginUser(input.email, input.password);

  if ("error" in result) {
    res.status(401).json({
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Email or password is incorrect.",
      },
    });
    return;
  }

  const token = signSession(result.user);
  res.cookie("session", token, sessionCookieOptions());

  res.json({ data: result.user });
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie("session", clearSessionCookieOptions());
  res.status(204).end();
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await getCurrentUser(req.user!.id);

  if (!user) {
    res.clearCookie("session", clearSessionCookieOptions());
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "You need to log in.",
      },
    });
    return;
  }

  res.json({ data: user });
});
