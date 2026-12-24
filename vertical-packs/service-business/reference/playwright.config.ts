import { defineConfig } from "@playwright/test";
import { e2eDatabaseUrl } from "./e2e/db-url";
import { hashPassword } from "./src/lib/password";

// A sign-in for the test server only, so the tests never need the owner's own.
process.env.ADMIN_EMAIL = "owner@example.com";
process.env.E2E_ADMIN_PASSWORD = "only-for-the-test-server";
try { process.loadEnvFile(); } catch { /* the environment supplies the settings */ }
const PORT = 3111;

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  retries: 0,
  timeout: 30_000,
  use: { baseURL: `http://localhost:${PORT}`, screenshot: "only-on-failure" },
  webServer: {
    command: `npx tsx scripts/e2e-db.ts && npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 240_000,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: process.env.DATABASE_URL ? e2eDatabaseUrl(process.env.DATABASE_URL) : "",
      ADMIN_EMAIL: process.env.ADMIN_EMAIL,
      ADMIN_PASSWORD_HASH: hashPassword(process.env.E2E_ADMIN_PASSWORD),
      E2E_INSECURE_COOKIES: "1",
      E2E_FAULTS: "1",
      RESEND_API_KEY: "test-only",
      RESEND_API_URL: "http://localhost:3112/emails",
    },
  },
});
