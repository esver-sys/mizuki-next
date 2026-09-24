import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 90_000,
  expect: { timeout: 25_000 },
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:5322",
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: "pnpm start",
    url: "http://127.0.0.1:5322/other/image-curve/",
    env: { PORT: "5322" },
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
