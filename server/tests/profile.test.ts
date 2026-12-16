import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { registerUser, resetDatabase } from "./helpers.js";

describe("profile API", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("returns the current user's profile", async () => {
    const agent = await registerUser("profile@example.com");

    const response = await agent.get("/api/v1/users/me").expect(200);

    expect(response.body.data.email).toBe("profile@example.com");
    expect(response.body.data.displayName).toBeNull();
    expect(response.body.data).not.toHaveProperty("passwordHash");
  });

  it("updates profile fields", async () => {
    const agent = await registerUser("edit-profile@example.com");

    const response = await agent
      .patch("/api/v1/users/me")
      .send({
        displayName: "Pat",
        firstName: "Patrick",
        lastName: "Rukundo",
        phone: "204-555-0100",
        addressLine1: "123 Main St",
        addressLine2: "Unit 4",
        city: "Winnipeg",
        province: "MB",
        postalCode: "R3C 1A1",
        country: "Canada",
        avatarUrl: "https://example.com/avatar.png",
      })
      .expect(200);

    expect(response.body.data.displayName).toBe("Pat");
    expect(response.body.data.firstName).toBe("Patrick");
    expect(response.body.data.city).toBe("Winnipeg");
    expect(response.body.data.avatarUrl).toBe("https://example.com/avatar.png");
    expect(response.body.data).not.toHaveProperty("passwordHash");

    const me = await agent.get("/api/v1/users/me").expect(200);
    expect(me.body.data.displayName).toBe("Pat");
  });

  it("rejects an invalid avatar URL", async () => {
    const agent = await registerUser("bad-avatar@example.com");

    const response = await agent
      .patch("/api/v1/users/me")
      .send({
        avatarUrl: "not-a-url",
      })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("requires authentication", async () => {
    const response = await request(app).get("/api/v1/users/me").expect(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });
});
