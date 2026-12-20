# Pengujian registrasi dan pelaporan mandiri

## Lingkungan dan prosedur

Gunakan Node 24, Windows dan Edge. Konfigurasi pengujian lokal harus tanpa variabel Supabase. Jalankan dari direktori proyek.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
node tests/offline.mjs
node tests/media.mjs
npm.cmd run e2e
```

Tes lokal memakai PGlite dengan fungsi auth.uid pengganti serta data uji terisolasi. Pengujian registrasi server menggunakan pengganti klien Supabase. Pengujian melalui Edge memakai dua sesi dan ukuran viewport 390 × 844 serta 1380 × 900. Hasil ini tidak mengukur performa internet atau perangkat fisik.

## Hasil lokal 20 Desember 2026

Build, dua tes Vitest, empat skenario Edge dan pemeriksaan formulir tanpa database lulus. Pada satu percobaan lokal, notifikasi terlihat 225 ms setelah klik. Uji video mencakup putar, jeda, layar penuh dan putar ulang kelima MP4 dengan audio browser dibisukan. FFmpeg memeriksa aliran suara secara terpisah. Perubahan sandi diuji dengan penolakan sandi lama. Proses pemulihan melalui pengelola Supabase belum diuji.

## Pemeriksaan lokal

- Penolakan login sebelum registrasi, ID ganda, kunci salah atau kosong, penggunaan satu kunci lintas jabatan dan RT, serta rotasi kunci.
- Hak akses laporan pribadi, ringkasan aman dan penolakan pembukaan identitas oleh admin umum. Kader dan pengurus RT setempat serta Puskesmas memiliki akses yang tercatat di audit.
- Respons pendaftaran server, penghapusan akun Auth jika transaksi profil ditolak dan validasi sebelum panggilan layanan.
- Pendaftaran mandiri warga dan petugas, dashboard awal kosong, pelaporan anonim, lonceng, verifikasi dan penyelesaian laporan, catatan, keluar lalu masuk kembali.
- Akses tanpa konfigurasi database, formulir dinonaktifkan dan pesan layanan tampil.
- Media diuji melalui FFmpeg untuk durasi, H.264, 1080p30, AAC, puncak suara di enam bagian per video serta urutan waktu subtitle. Sampel visual dan audio diperiksa secara terpisah. Pengujian otomatis tidak menilai pelafalan setiap kata.

## Bukti tampilan

[Pendaftaran](docs/pendaftaran.png) · [Beranda warga](docs/mobile.png) · [Dashboard petugas](docs/admin.png)

## Sebelum produksi

1. Pasang migrasi pada proyek Supabase pengujian dan periksa peran database, penonaktifan pendaftaran Auth langsung serta ketersediaan fungsi Vercel.
2. Buat kunci bersama dan daftarkan dua pengguna pada perangkat fisik berbeda. Pastikan kunci dapat dipakai ulang dengan ID berbeda dan ID ganda ditolak. Uji pemulihan melalui pengelola dan penggantian sandi.
3. Laporkan kasus fiktif dari RT 01. Catat latensi lonceng petugas, cek grafik dan ikuti status hingga selesai. Periksa data setelah login ulang dan saat koneksi pulih.
4. Ulangi secara anonim pada RT 03. Uji API tiap peran dan audit akses. Periksa izin notifikasi browser dan audio.
5. Uji video dan teks pada Chrome Android dan Safari iOS. Hanya setelah verifikasi lintas perangkat dan persetujuan penggunaan layanan, gabungkan ke main dan periksa deployment Vercel.

