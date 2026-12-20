import { test, expect, type Page } from "@playwright/test";
const btn = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).first();
async function capture(p: Page, i: number) {
  await p.waitForTimeout(400);
  await p.screenshot({ path: ".local/screen" + i + ".png" });
}
const password = "KataSandiUji9021";
async function enter(page: Page, user: string) {
  await page.locator("[name=login]").fill(user);
  await page.locator("[name=password]").fill(password);
  await btn(page, "Masuk ke KTR Care").click();
  await expect(btn(page, "Beranda")).toBeVisible();
}
async function register(page: Page, user: string, staff = false) {
  await page.goto("/");
  await expect(page.getByText(/simulasi|demo/i)).toHaveCount(0);
  await expect(page.locator(".logo img")).toBeVisible();
  if (staff) {
    await btn(page, "Petugas").click();
    await page.locator("[name=activation]").fill(process.env.TEST_INVITE!);
  }
  await page
    .locator("[name=name]")
    .fill(staff ? "Petugas Pengujian" : "Warga Pengujian");
  await page.locator("[name=login]").fill(user);
  await page.locator("[name=password]").fill(password);
  await page.locator("[name=confirm]").fill(password);
  await btn(page, "Buat akun").click();
  await expect(page.getByText(/Akun berhasil dibuat/)).toBeVisible();
  if (user === "pendaftar") await capture(page, 1);
  await enter(page, user);
}
test("Pendaftaran dan pelaporan antar sesi", async ({ page, browser }) => {
  const admin = await browser.newPage({
    baseURL: "http://127.0.0.1:4197",
    viewport: { width: 1380, height: 900 },
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForSelector(".logo img");
  await page.screenshot({ path: ".local/signup.png", fullPage: true });
  await capture(page, 0);
  await register(admin, "koordinator", true);
  await register(page, "pendaftar");
  await expect(page.locator(".s0 strong")).toHaveText("0");
  await page.screenshot({ path: ".local/warga.png", fullPage: true });
  await capture(page, 2);
  await btn(page, "Lapor").click();
  await page.locator("[name=kind]").selectOption("0");
  await capture(page, 3);
  await page.locator("[name=place]").fill("Sekitar pos ronda");
  await page
    .locator("[name=story]")
    .fill("Terlihat warga merokok di dekat ruang bermain.");
  await page.locator("[name=anon]").check();
  await page.locator("[name=anon]").scrollIntoViewIfNeeded();
  await capture(page, 4);
  const start = Date.now();
  await btn(page, "Kirim laporan").click();
  await expect(btn(admin, "Notifikasi 1")).toBeVisible({ timeout: 5000 });
  console.log("Notifikasi", Date.now() - start);
  await expect(admin.locator(".s0 strong")).toHaveText("1");
  await admin.waitForTimeout(1200);
  await admin.screenshot({ path: ".local/dashboard.png" });
  await btn(admin, "Notifikasi 1").click();
  await admin.getByText("Lihat detail laporan").first().click();
  await expect(admin.getByText("Pelapor · Anonim")).toBeVisible();
  await btn(admin, "Verifikasi dan proses").click();
  await btn(page, "Pantau laporan").click();
  await expect(page.getByText("Laporan telah diverifikasi.")).toBeVisible();
  await admin.locator("[name=note]").fill("Tanda telah dipasang");
  await btn(admin, "Simpan perubahan").click();
  await expect(page.getByText("Tanda telah dipasang")).toBeVisible();
  await btn(page, "Profil").click();
  await btn(page, "Keluar").click();
  await btn(page, "Masuk").click();
  await enter(page, "pendaftar");
  await btn(page, "Riwayat").click();
  await expect(page.locator(".row").first()).toContainText("Selesai");
  await capture(page, 5);
  await admin.close();
});
test("Edukasi dan kuis", async ({ page }) => {
  await register(page, "pembaca");
  await btn(page, "Edukasi").click();
  await btn(page, "Kuis").click();
  for (let i of [1, 0, 2, 1, 2, 0, 1, 2, 1, 0]) {
    await page.locator(".choice").nth(i).click();
    await expect(page.getByText("Tepat!", { exact: true })).toBeVisible();
    await page.locator(".narrow .primary").click();
  }
  await expect(page.getByText("Nilai Anda 100/100")).toBeVisible();
});
test("Lima video bernarasi", async ({ page }) => {
  await register(page, "penonton");
  await btn(page, "Edukasi").click();
  await btn(page, "Video").click();
  await expect(page.locator("video")).toHaveCount(5);
  for (const [i, v] of (await page.locator("video").all()).entries()) {
    await v.evaluate(async (e: HTMLVideoElement) => {
      e.muted = true;
      await e.play();
    });
    await expect
      .poll(() => v.evaluate((e: HTMLVideoElement) => e.currentTime))
      .toBeGreaterThan(0.2);
    expect(
      Math.round(
        await v.evaluate((e: HTMLVideoElement) => {
          e.pause();
          return e.duration;
        }),
      ),
    ).toBe([90, 120, 105, 120, 90][i]);
    expect(
      await v.evaluate((e: HTMLVideoElement) => e.paused && e.controls),
    ).toBe(true);
    await v.evaluate(async (e: HTMLVideoElement) => {
      await e.requestFullscreen();
      if (document.fullscreenElement !== e) throw Error("fullscreen");
      await document.exitFullscreen();
    });
    await page.getByText("Putar ulang").nth(i).click();
    await expect
      .poll(() => v.evaluate((e: HTMLVideoElement) => e.paused))
      .toBe(false);
    await v.evaluate((e: HTMLVideoElement) => e.pause());
  }
});

test("Menolak ID ganda dan memulihkan akses dengan sandi baru", async ({
  page,
}) => {
  await register(page, "pengguna_baru");
  await btn(page, "Profil").click();
  const next = password + "Baru";
  await page.locator("[name=password]").fill(next);
  await page.locator("[name=confirm]").fill(next);
  await btn(page, "Ubah sandi").click();
  await expect(page.getByText("Perubahan berhasil disimpan.")).toBeVisible();
  await btn(page, "Keluar").click();
  await page.locator("[name=name]").fill("Pendaftar");
  await page.locator("[name=login]").fill("pengguna_baru");
  await page.locator("[name=password]").fill(password);
  await page.locator("[name=confirm]").fill(password);
  await btn(page, "Buat akun").click();
  await expect(page.getByRole("alert")).toContainText("Pendaftaran gagal");
  await btn(page, "Masuk").click();
  await page.locator("[name=login]").fill("pengguna_baru");
  await page.locator("[name=password]").fill(password);
  await btn(page, "Masuk ke KTR Care").click();
  await expect(page.getByRole("alert")).toContainText("Tidak bisa masuk");
  await page.locator("[name=password]").fill(next);
  await btn(page, "Masuk ke KTR Care").click();
  await expect(btn(page, "Beranda")).toBeVisible();
});
