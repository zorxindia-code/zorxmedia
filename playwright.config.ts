import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3200);

/** Runs against the production build: `npm run build && npm test`. */
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: [["list"], ["json", { outputFile: "test-results/results.json" }]],
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  webServer: { command: `npx next start -p ${port}`, port, reuseExistingServer: false },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "firefox", use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } } },
    { name: "webkit", use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } } },
  ],
});
