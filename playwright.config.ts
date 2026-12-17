import { defineConfig, devices } from "@playwright/test";

// Run against a deployed site with E2E_BASE_URL=https://your-app.example npm run test:e2e.
// Without it, Playwright starts the application itself.
const port = Number(process.env.PORT ?? 3000);
const externalBaseUrl = process.env.E2E_BASE_URL?.trim() || undefined;
const baseURL = externalBaseUrl ?? `http://localhost:${port}`;
const inCi = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: inCi,
  retries: inCi ? 2 : 0,
  reporter: inCi ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: externalBaseUrl
    ? undefined
    : {
        // In CI the pipeline builds first, so the production server is tested.
        command: inCi ? "npm run start" : "npm run dev",
        url: `${baseURL}/health`,
        reuseExistingServer: !inCi,
        timeout: 120_000,
      },
});
