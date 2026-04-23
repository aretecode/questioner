import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  timeout: 30_000,
  fullyParallel: false,
  reporter: [["line"]],
  use: {
    headless: true,
    viewport: { width: 1660, height: 1180 },
    baseURL: "http://127.0.0.1:8796",
    screenshot: "off",
    trace: "off",
  },
});
