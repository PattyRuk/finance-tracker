import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import {
  createAccount,
  registerUser,
  resetDatabase,
} from "./helpers.js";

describe("accounts API", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("creates and lists accounts for the logged-in user", async () => {
    const agent = await registerUser("accounts@example.com");

    const created = await createAccount(agent, "Chequing", "ASSET");
    expect(created.name).toBe("Chequing");

    const response = await agent.get("/api/v1/accounts").expect(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].name).toBe("Chequing");
  });

  it("keeps each user's accounts separate", async () => {
    const alice = await registerUser("alice@example.com");
    const bob = await registerUser("bob@example.com");

    await createAccount(alice, "Alice Chequing", "ASSET");

    const bobList = await bob.get("/api/v1/accounts").expect(200);
    expect(bobList.body.data).toHaveLength(0);

    const aliceList = await alice.get("/api/v1/accounts").expect(200);
    expect(aliceList.body.data).toHaveLength(1);
  });

  it("archives an account", async () => {
    const agent = await registerUser("archive@example.com");
    const account = await createAccount(agent, "Old Account", "ASSET");

    await agent.delete(`/api/v1/accounts/${account.id}`).expect(204);

    const response = await agent.get("/api/v1/accounts").expect(200);
    expect(response.body.data).toHaveLength(0);
  });

  it("returns 404 for another user's account", async () => {
    const alice = await registerUser("owner@example.com");
    const bob = await registerUser("intruder@example.com");

    const account = await createAccount(alice, "Private", "ASSET");

    await bob.get(`/api/v1/accounts/${account.id}`).expect(404);
  });
});
