import { defineConfig, devices } from "@playwright/test";

const testUrl = process.env.TEST_DATABASE_URL;
if (
  !testUrl ||
  !["localhost", "127.0.0.1"].includes(new URL(testUrl).hostname) ||
  new URL(testUrl).pathname != "/weatherwise_test"
)
  throw Error(
    "Set TEST_DATABASE_URL to a migrated local weatherwise_test database.",
  );
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    channel: process.env.PW_CHANNEL,
    baseURL: "http://127.0.0.1:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    env: { DATABASE_URL: testUrl },
    command:
      "node --import ./tests/e2e/provider.mjs node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
