import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  outputDir: "./test-results",
  workers: 1,
  globalSetup: "./tests/server.ts",
  use: {
    baseURL: "http://127.0.0.1:4192/table/",
    channel: process.platform === "win32" ? "chrome" : undefined,
  },
});
