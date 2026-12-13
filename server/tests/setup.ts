import { TEST_DATABASE_URL, TEST_JWT_SECRET } from "./test-env.js";

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.JWT_SECRET = TEST_JWT_SECRET;
process.env.NODE_ENV = "test";
