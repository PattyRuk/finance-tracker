import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import { api, registerUser, resetDatabase } from "./helpers.js";

describe("auth API", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("registers a user and sets a session cookie", async () => {
    const response = await api()
      .post("/api/v1/auth/register")
      .send({ email: "new@example.com", password: "Password123!" })
      .expect(201);

    expect(response.body.data).toMatchObject({ email: "new@example.com" });
    expect(response.body.data.passwordHash).toBeUndefined();

    const cookies = response.headers["set-cookie"] as unknown as string[];
    expect(cookies.some((cookie) => cookie.startsWith("session="))).toBe(true);
  });

  it("rejects duplicate emails", async () => {
    await api()
      .post("/api/v1/auth/register")
      .send({ email: "dup@example.com", password: "Password123!" })
      .expect(201);

    const response = await api()
      .post("/api/v1/auth/register")
      .send({ email: "dup@example.com", password: "Password123!" })
      .expect(409);

    expect(response.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("logs in, returns the current user, and logs out", async () => {
    await registerUser("me@example.com");

    const agent = api();

    const login = await agent
      .post("/api/v1/auth/login")
      .send({ email: "me@example.com", password: "Password123!" })
      .expect(200);

    expect(login.body.data.email).toBe("me@example.com");

    const me = await agent.get("/api/v1/auth/me").expect(200);
    expect(me.body.data.email).toBe("me@example.com");

    await agent.post("/api/v1/auth/logout").expect(204);
    await agent.get("/api/v1/auth/me").expect(401);
  });

  it("rejects bad credentials", async () => {
    await registerUser("bad@example.com");

    await api()
      .post("/api/v1/auth/login")
      .send({ email: "bad@example.com", password: "WrongPassword1!" })
      .expect(401);
  });

  it("blocks protected routes without a session", async () => {
    await api().get("/api/v1/accounts").expect(401);
    await api().get("/api/v1/transactions").expect(401);
    await api().get("/api/v1/budgets?month=2026-12").expect(401);
  });
});
