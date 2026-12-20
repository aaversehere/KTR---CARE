# Catatan pengujian KTR Care

Pengujian 20 Desember 2026 pada Windows dan Microsoft Edge. Demo Vercel diuji di https://ktr-care-rw05.vercel.app menggunakan data latihan. Tampilan HP diuji dengan viewport 390 × 844 dan tampilan admin 1380 × 900.

## Hasil

| Skenario | Lingkungan | Hasil |
|---|---|---|
| Masuk, keluar, login ulang, riwayat tetap ada | Server lokal dan demo publik | Lulus |
| Warga RT 01 mengirim laporan, admin melihat angka lonceng tanpa refresh | Dua sesi lokal | Lulus, 324 ms dari klik hingga indikator terlihat |
| Alur serupa melalui dua tab satu profil | Vercel simulasi | Lulus, 4.379 ms dalam satu percobaan |
| Perubahan grafik setelah pengiriman | Lokal dan Vercel | Lulus, gambar grafik sebelum dan sesudah berbeda |
| Admin membuka detail, memverifikasi dan menyelesaikan dengan catatan | Lokal dan Vercel | Lulus, warga melihat kedua pembaruan |
| Anonim RT 03, admin umum tidak dapat membuka, kader RT 03 bisa | Vercel simulasi | Lulus di tampilan |
| Penolakan akses lintas RT, anonimitas, audit tiga pembukaan, pembatasan tabel langsung | PostgreSQL PGlite dengan simulasi auth.uid | Lulus |
| Duplikasi kirim, penolakan penyelesaian tanpa catatan, baca notifikasi, simpan progres dan nilai | PostgreSQL PGlite | Lulus |
| Empat MP4 | Lokal dan Vercel | Lulus pemutaran awal di Edge dengan audio dibisukan. Durasi terdeteksi 90, 105, 90 dan 105 detik |
| Kuis | Lokal dan Vercel | Lulus sepuluh soal dengan umpan balik dan hasil 100/100 |

Waktu notifikasi merupakan sampel tunggal, termasuk waktu otomasi browser. Hasil simulasi dua tab tidak mengukur latensi Supabase. Bukti visual tersedia di [dashboard admin](docs/admin.png) dan [beranda warga](docs/mobile.png).

## Mengulang pengujian

Gunakan Node 24, npm dan Microsoft Edge. Jalankan npm ci sebelum pengujian. Gunakan konfigurasi tanpa variabel Supabase untuk pengujian lokal.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run e2e
```

Playwright menjalankan database terpisah di memori. Tes khusus simulasi browser dilewati pada mode server lokal. Untuk menguji versi Vercel dengan data sintetis, gunakan terminal PowerShell tersendiri selama demo satu browser aktif.

```powershell
$env:DEMO_URL='https://ktr-care-rw05.vercel.app'
npm.cmd run e2e
```

## Uji penerimaan yang tersisa

- Setelah Supabase aktif, gunakan dua perangkat fisik dan akun demo privat yang terpisah. Lakukan alur RT 01 hingga selesai. Catat durasi dari pengiriman hingga lonceng muncul tanpa refresh dan cek target lima detik.
- Ulangi untuk laporan anonim RT 03. Periksa respons jaringan dari warga lain, admin umum, RT 01, RT 03, kader dan Puskesmas. Pastikan identitas hanya muncul pada RPC berwenang. Cocokkan pembukaan dengan audit_logs.
- Verifikasi pengelolaan akun warga, perubahan sandi dan penolakan reset akun petugas. Putuskan jaringan, sambungkan kembali lalu periksa sinkronisasi dan pengiriman ulang. Uji izin suara serta notifikasi sistem pada perangkat tujuan.
- Setelah rekaman tersedia, putar keempat video sampai habis pada HP dan laptop. Periksa kejelasan suara terhadap musik, subtitle, jeda, putar ulang dan layar penuh.
- Belum ada pengujian beban atau audit keamanan produksi. Gunakan data simulasi sampai seluruh uji penerimaan selesai.
