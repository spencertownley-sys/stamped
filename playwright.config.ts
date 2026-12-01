import { defineConfig, devices } from "@playwright/test";

// Runs against a local production build (`npm run build && npm run e2e`),
// or against a deployed site with E2E_BASE_URL=https://… npm run e2e.
const remote = process.env.E2E_BASE_URL;
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  use: { baseURL: remote ?? "http://localhost:3200", trace: "off" },
  webServer: remote ? undefined : { command: "npx next start -p 3200", url: "http://localhost:3200", reuseExistingServer: true, timeout: 60_000 },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } } },
    { name: "phone", use: { ...devices["Pixel 7"], launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } } },
  ],
});
