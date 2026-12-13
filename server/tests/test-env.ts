import { fileURLToPath } from "node:url";

export const TEST_DB_PATH = fileURLToPath(
  new URL("../prisma/test.db", import.meta.url)
);

export const TEST_DATABASE_URL = `file:${TEST_DB_PATH}`;

export const TEST_JWT_SECRET = "test-secret-do-not-use-in-production";
