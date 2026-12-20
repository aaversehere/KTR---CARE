import { chromium } from "@playwright/test";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4199, strictPort: true },
});
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  await page.goto("http://127.0.0.1:4199/");
  await page.getByRole("alert").waitFor();
  assert(
    await page
      .getByRole("button", { name: "Buat akun", exact: true })
      .isDisabled(),
  );
  assert(
    await page
      .locator(".logo img")
      .evaluate((e) => e.complete && e.naturalWidth > 0),
  );
  await page.screenshot({ path: ".local/layanan.png", fullPage: true });
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  assert(
    await page.getByRole("button", { name: "Masuk ke KTR Care" }).isDisabled(),
  );
  assert(!/simulasi|demo/i.test(await page.locator("body").innerText()));
  console.log("Koneksi belum tersedia: login dan pendaftaran dinonaktifkan");
} finally {
  await browser.close();
  server.httpServer.close();
}
