import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import {
  TEST_DATABASE_URL,
  TEST_DB_PATH,
  TEST_JWT_SECRET,
} from "./test-env.js";

export default function setup() {
  rmSync(TEST_DB_PATH, { force: true });
  rmSync(`${TEST_DB_PATH}-journal`, { force: true });

  execSync("npx prisma migrate deploy", {
    env: {
      ...process.env,
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: TEST_JWT_SECRET,
    },
    stdio: "inherit",
  });
}
