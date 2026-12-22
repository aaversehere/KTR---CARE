import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
process.env.TEST_INVITE ??= randomUUID();
const port = process.env.TEST_PORT || "4197";
const url = "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "./e2e",
  timeout: 90000,
  workers: 1,
  use: { baseURL: url, channel: "msedge" },
  webServer: {
    command: "node local/server.mjs",
    url,
    env: { PORT: port, TEST_DB: "1", TEST_INVITE: process.env.TEST_INVITE },
    timeout: 90000,
  },
});
