import { readFileSync } from "node:fs";
import { strFromU8, unzipSync } from "fflate";
import { quiz } from "../src/quiz";
import { test, expect, type Page } from "@playwright/test";
const btn = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).first();
async function capture(p: Page, i: number) {
  await p.waitForTimeout(400);
  await p.screenshot({ path: ".local/screen" + i + ".png" });
}
const password = "Sandi6";
async function enter(page: Page, user: string) {
  await page.locator("[name=name]").fill(user);
  await page.locator("[name=password]").fill(password);
  await btn(page, "Masuk ke KTR Care").click();
  await expect(btn(page, "Beranda")).toBeVisible();
  if (user !== "koordinator") await btn(page, "Lanjut ke Beranda").click();
}
async function register(page: Page, user: string, staff = false) {
  await page.goto("/");
  await expect(page.getByText(/simulasi|demo/i)).toHaveCount(0);
  await expect(page.locator(".logo img")).toBeVisible();
  if (staff) {
    await btn(page, "Petugas").click();
    await page.locator("[name=activation]").fill(process.env.TEST_INVITE!);
  }
  await page.locator("[name=name]").fill(user);
  await page.locator("[name=password]").fill(password);
  await page.locator("[name=confirm]").fill(password);
  await btn(page, "Buat akun").click();
  await expect(page.getByText(/Akun berhasil dibuat/)).toBeVisible();
  if (user === "pendaftar") await capture(page, 1);
  await enter(page, user);
}
test("Pendaftaran dan pelaporan antar sesi", async ({
  page,
  browser,
  baseURL,
}) => {
  const admin = await browser.newPage({
    baseURL,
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
  await page.locator("[name=setting]").selectOption("3");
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
  await expect(admin.locator(".settingsChart canvas")).toBeVisible();
  const rtChartBox = await admin.locator(".card.chart").boundingBox();
  const settingsChartBox = await admin.locator(".settingsChart").boundingBox();
  expect(rtChartBox && settingsChartBox && settingsChartBox.y > rtChartBox.y).toBe(true);
  const category = admin.getByRole("button", { name: /^Tempat bermain anak/ });
  await category.click();
  await expect(category).toHaveAttribute("aria-pressed", "true");
  await expect(
    admin.getByText("Laporan per RT · Tempat bermain anak"),
  ).toBeVisible();
  await expect(admin.getByText(/Laporan terbanyak di RT 01/)).toBeVisible();
  await admin
    .locator(".settingsChart")
    .getByRole("button", { name: /Tempat kerja/ })
    .click();
  await expect(admin.locator(".s0 strong")).toHaveText("0");
  await btn(admin, "Reset").click();
  await expect(admin.locator(".s0 strong")).toHaveText("1");
  await admin.waitForTimeout(1200);
  await admin.screenshot({ path: ".local/dashboard.png", fullPage: true });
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

  await btn(admin, "Hapus laporan").click();
  await admin.locator("[name=reason]").fill("Duplikat");
  await btn(admin, "Pindahkan ke Sampah").click();
  await expect(page.locator(".row")).toHaveCount(0);
  await btn(admin, "Sampah").click();
  await btn(admin, "Pulihkan").click();
  await expect(page.locator(".row")).toHaveCount(1);
  await btn(admin, "Unduh Excel").click();
  for (const [label, file] of [
    ["Unduh semua laporan", "all"],
    ["Unduh sesuai filter", "filtered"],
  ]) {
    if (file === "filtered")
      await admin.getByLabel("Filter RT").selectOption("3");
    const download = admin.waitForEvent("download", { timeout: 8000 });
    await btn(admin, label).click();
    await (await download).saveAs(".local/" + file + ".xlsx");
  }
  const xlsx = unzipSync(readFileSync(".local/all.xlsx"));
  expect(strFromU8(xlsx["xl/workbook.xml"])).toContain("Rekap per Tatanan");
  expect(xlsx["xl/charts/chart2.xml"]).toBeDefined();
  await admin.close();
});
test("Edukasi dan kuis", async ({ page }) => {
  await register(page, "pembaca");
  await btn(page, "Edukasi").click();
  for (let i = 0; i < 4; i++) {
    await page.locator(".learn button").nth(i).click();
    await expect(page.locator(".references a")).toHaveCount(i === 0 ? 4 : 3);
    await btn(page, "Semua modul").click();
  }
  await btn(page, "Kuis").click();
  const soundToggle = page.locator(".sound-toggle");
  await expect(soundToggle).toBeVisible();
  await expect(soundToggle).toHaveAttribute("aria-pressed", "true");
  await soundToggle.click();
  await expect(soundToggle).toHaveAttribute("aria-pressed", "false");
  await soundToggle.click();
  await expect(soundToggle).toHaveAttribute("aria-pressed", "true");
  const first = new Set();
  for (let n = 0; n < 10; n++) {
    const prompt = await page.locator(".narrow h2").innerText();
    first.add(prompt);
    const question = quiz.find((q) => q[0] === prompt)!;
    await btn(page, question[1][question[2]]).click();
    await expect(page.locator(".quiz-react.is-correct")).toBeVisible();
    await expect(page.getByText("Tepat!", { exact: true })).toBeVisible();
    await page.locator(".narrow .primary").click();
  }
  await expect(page.getByText("Nilai Anda 100/100")).toBeVisible();
  await expect(page.getByText(/Duta KTR/)).toBeVisible();
  await btn(page, "Ulangi kuis").click();
  const nextPrompt = await page.locator(".narrow h2").innerText();
  expect(first.has(nextPrompt)).toBe(false);
  const nextQuestion = quiz.find((q) => q[0] === nextPrompt)!;
  const wrongIdx = (nextQuestion[2] + 1) % nextQuestion[1].length;
  await btn(page, nextQuestion[1][wrongIdx]).click();
  await expect(page.locator(".quiz-react.is-wrong")).toBeVisible();
  await expect(page.getByText("Belum tepat.", { exact: true })).toBeVisible();
  await expect(page.getByText("Tet-toot!", { exact: true })).toBeVisible();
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
    ).toBe(10);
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

test("Menolak nama ganda pada RT yang sama dan memulihkan akses dengan sandi baru", async ({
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
  await page.locator("[name=name]").fill("pengguna_baru");
  await page.locator("[name=password]").fill(password);
  await page.locator("[name=confirm]").fill(password);
  await btn(page, "Buat akun").click();
  await expect(page.getByRole("alert")).toContainText("Nama sudah dipakai");
  await btn(page, "Masuk").click();
  await page.locator("[name=name]").fill("pengguna_baru");
  await page.locator("[name=password]").fill(password);
  await btn(page, "Masuk ke KTR Care").click();
  await expect(page.getByRole("alert")).toContainText("Tidak bisa masuk");
  await page.locator("[name=password]").fill(next);
  await btn(page, "Masuk ke KTR Care").click();
  await expect(btn(page, "Beranda")).toBeVisible();
});

test("Ajakan berhenti setelah modul pertama", async ({ page }) => {
  await register(page, "Pelajar");
  const masuk = async () => {
    await btn(page, "Profil").click();
    await btn(page, "Keluar").click();
    await btn(page, "Masuk").click();
    await page.locator("[name=name]").fill("pelajar");
    await page.locator("[name=password]").fill(password);
    await btn(page, "Masuk ke KTR Care").click();
  };
  await masuk();
  await btn(page, "Mulai Belajar").click();
  await btn(page, "Tandai selesai").click();
  await expect(page.getByText(/1 dari 4 modul/)).toBeVisible();
  await masuk();
  await expect(btn(page, "Beranda")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Video 16:9 utuh di layar HP", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await register(page, "Penonton HP");
  await btn(page, "Edukasi").click();
  await btn(page, "Video").click();
  const v = page.locator("video").first();
  await expect
    .poll(() => v.evaluate((video: HTMLVideoElement) => video.videoWidth))
    .toBe(1024);
  await expect
    .poll(() => v.evaluate((video: HTMLVideoElement) => video.videoHeight))
    .toBe(576);
  await expect(v).toHaveAttribute("poster", "/video/1.png");
  await expect(v.locator("track")).toHaveAttribute("default", "");
  await expect
    .poll(() => v.evaluate((video: HTMLVideoElement) => video.currentSrc))
    .toContain("/video/1.mp4");
  await v.evaluate(async (el: HTMLVideoElement) => {
    el.muted = true;
    await el.play();
  });
  await expect
    .poll(() => v.evaluate((el: HTMLVideoElement) => el.currentTime))
    .toBeGreaterThan(0.2);
});

test("Panel Puskesmas menampilkan grafik 8 tatanan di bawah Laporan per RT", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1380, height: 900 });
  await page.goto("/");
  await btn(page, "Petugas").click();
  await page.locator("[name=role]").selectOption("Puskesmas");
  await page.locator("[name=activation]").fill(process.env.TEST_INVITE!);
  await expect(page.locator("[name=activation]")).toHaveAttribute(
    "type",
    "password",
  );
  await page.getByLabel("Tampilkan kunci aktivasi").click();
  await expect(page.locator("[name=activation]")).toHaveAttribute(
    "type",
    "text",
  );
  await page.getByLabel("Sembunyikan kunci aktivasi").click();
  await expect(page.locator("[name=activation]")).toHaveAttribute(
    "type",
    "password",
  );
  await page.locator("[name=name]").fill("Perawat Puskesmas");
  await page.locator("[name=password]").fill(password);
  await page.locator("[name=confirm]").fill(password);
  await btn(page, "Buat akun").click();
  await expect(page.getByText(/Akun berhasil dibuat/)).toBeVisible();
  await page.locator("[name=name]").fill("Perawat Puskesmas");
  await page.locator("[name=password]").fill(password);
  await btn(page, "Masuk ke KTR Care").click();
  await expect(btn(page, "Beranda")).toBeVisible();
  await expect(page.getByLabel("Filter tatanan", { exact: true })).toBeVisible();
  await expect(page.locator(".settingsChart canvas")).toBeVisible();
  const rtChartBox = await page.locator(".card.chart").boundingBox();
  const settingsChartBox = await page.locator(".settingsChart").boundingBox();
  expect(rtChartBox && settingsChartBox && settingsChartBox.y > rtChartBox.y).toBe(true);
});
