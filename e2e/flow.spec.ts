import { test, expect, type Page } from "@playwright/test";
const btn = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).first();
async function login(p: Page, id: string, staff = false) {
  await p.goto("/");
  if (staff) await btn(p, "Petugas").click();
  await p.locator("[name=login]").fill(id);
  await p.locator("[name=password]").fill("DemoRW05!");
  await btn(p, "Masuk").click();
  await expect(btn(p, "Beranda")).toBeVisible();
}
test("Warga dan admin, realtime, status, grafik, persistensi", async ({
  browser,
  page,
}) => {
  const admin =
    process.env.DEMO_URL || process.env.VITE_DEMO
      ? await page.context().newPage()
      : await browser.newPage({
          baseURL: "http://127.0.0.1:4187",
          viewport: { width: 1380, height: 900 },
        });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForSelector("form");
  await page.screenshot({ path: ".local/login.png" });
  await login(admin, "admin05", true);
  await login(page, "warga01");
  const plot = admin.locator("canvas");
  await admin.waitForTimeout(1200);
  const before = await plot.screenshot();
  await btn(page, "Lapor").click();
  await page.locator("[name=kind]").selectOption("0");
  await page.locator("[name=place]").fill("Pos ronda");
  await page.locator("[name=story]").fill("Simulasi pengujian pelaporan");
  const t = Date.now();
  await btn(page, "Kirim laporan").click();
  await expect(btn(admin, "Notifikasi 1")).toBeVisible({ timeout: 4900 });
  console.log("Notifikasi ms", Date.now() - t);
  await admin.waitForTimeout(1400);
  expect(before.equals(await plot.screenshot())).toBeFalsy();
  await admin.screenshot({ path: ".local/admin.png" });
  await btn(admin, "Notifikasi 1").click();
  await admin.getByText("Lihat detail laporan").first().click();
  await btn(admin, "Verifikasi dan proses").click();
  await btn(page, "Pantau laporan").click();
  await expect(page.getByText("Laporan telah diverifikasi.")).toBeVisible();
  await admin.locator("[name=note]").fill("Tanda telah dipasang");
  await btn(admin, "Simpan perubahan").click();
  await expect(page.getByText("Tanda telah dipasang")).toBeVisible();
  await btn(page, "Profil").click();
  await btn(page, "Keluar").click();
  await login(page, "warga01");
  await page.waitForTimeout(600);
  await page.screenshot({ path: ".local/mobile.png", fullPage: true });
  await btn(page, "Riwayat").click();
  await expect(page.locator(".row").first()).toContainText("Selesai");
  await admin.close();
});
test("MP4 dan kuis", async ({ page }) => {
  await login(page, "warga03");
  await btn(page, "Edukasi").click();
  await btn(page, "Video").click();
  await expect(page.locator("video")).toHaveCount(4);
  for (const v of await page.locator("video").all()) {
    await v.evaluate(async (e: HTMLVideoElement) => {
      e.muted = true;
      await e.play();
    });
    await expect
      .poll(() => v.evaluate((e: HTMLVideoElement) => e.currentTime))
      .toBeGreaterThan(0.2);
    const length = await v.evaluate((e: HTMLVideoElement) => {
      e.pause();
      return e.duration;
    });
    expect([90, 105]).toContain(Math.round(length));
  }
  await btn(page, "Kuis").click();
  for (let i of [1, 0, 2, 1, 2, 0, 1, 2, 1, 0]) {
    await page.locator(".choice").nth(i).click();
    await expect(page.getByText("Tepat!", { exact: true })).toBeVisible();
    await page.locator(".narrow .primary").click();
  }
  await expect(page.getByText("Nilai Anda 100/100")).toBeVisible();
});
test("Laporan anonim RT 03 dan akses kader", async ({ page }) => {
  test.skip(!process.env.DEMO_URL && !process.env.VITE_DEMO);
  const admin = await page.context().newPage();
  const kader = await page.context().newPage();
  await login(admin, "admin05", true);
  await login(kader, "kader03", true);
  await login(page, "warga03");
  await btn(page, "Lapor").click();
  await page.locator("[name=kind]").selectOption("4");
  await page.locator("[name=place]").fill("Lokasi simulasi");
  await page
    .locator("[name=story]")
    .fill("Tidak ada stiker di fasilitas contoh");
  await page.locator("[name=anon]").check();
  await btn(page, "Kirim laporan").click();
  for (const p of [admin, kader]) {
    await btn(p, "Notifikasi 1").click();
    await p.getByText("Lihat detail laporan").first().click();
    await expect(p.getByText("Pelapor · Anonim")).toBeVisible();
  }
  await expect(admin.getByText(/Buka identitas/)).toHaveCount(0);
  await kader.getByText(/Buka identitas/).click();
  await expect(kader.getByText(/Raka Pratama/)).toBeVisible();
  await page.reload();
  await expect(page.locator(".row").first()).toContainText("Belum tersedia");
});
