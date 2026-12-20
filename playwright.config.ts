import { defineConfig } from "@playwright/test";
const port = "4187";
const url = process.env.DEMO_URL || "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "./e2e",
  timeout: 90000,
  workers: 1,
  use: { baseURL: url, channel: "msedge" },
  webServer: process.env.DEMO_URL
    ? undefined
    : {
        command: "node local/server.mjs",
        url: url,
        env: { PORT: port, SKIP_BUILD: "1", TEST_DB: "1" },
        timeout: 60000,
      },
});
