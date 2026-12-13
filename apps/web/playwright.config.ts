import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.E2E_PORT ?? "3100";
const BASE_URL = `http://127.0.0.1:${PORT}`;
const isCI = Boolean(process.env.CI);

// Evaluated by the runner and again by every worker: create the temporary
// database directory once and hand it down through the inherited environment.
const DATABASE_DIR = (process.env.E2E_DATABASE_DIR ??= mkdtempSync(
  join(tmpdir(), "gaspinope-e2e-"),
));

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  // No retries: a flaky test must surface, not be hidden.
  retries: 0,
  reporter: isCI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  // Mobile-first app: mobile viewports wherever the engine supports them.
  // Playwright WebKit is not Safari iOS: the manual iPhone checklist still applies.
  projects: [
    { name: "chromium", use: { ...devices["Pixel 7"] } },
    { name: "webkit", use: { ...devices["iPhone 15"] } },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        viewport: { width: 393, height: 852 },
      },
    },
  ],
  webServer: {
    // What ships: the production build served by Fastify, same origin (decision 21).
    command: "pnpm run build && node ../server/src/main.ts",
    url: `${BASE_URL}/api/v1/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      HOST: "127.0.0.1",
      PORT,
      LOG_LEVEL: "warn",
      DATABASE_PATH: join(DATABASE_DIR, "e2e.db"),
      WEB_DIST_PATH: fileURLToPath(new URL("./dist", import.meta.url)),
    },
  },
});
