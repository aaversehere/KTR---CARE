# KTR Care · RW 05

Aplikasi React untuk monitoring pelanggaran dan edukasi Kawasan Tanpa Rokok di RT 01–07. Gunakan hanya data fiktif saat demonstrasi.

## Demonstrasi dua tab

Buka [demo KTR Care](https://ktr-care-rw05.vercel.app). Masuk di dua tab baru pada browser dan profil yang sama. Pilih Warga di tab pertama dan Petugas di tab kedua. Sandi simulasi untuk semua akun adalah `DemoRW05!`.

| ID | Akses |
|---|---|
| warga01 | Remaja RT 01 |
| warga03 | Warga RT 03 |
| admin05 | Pengelola RW tanpa akses identitas anonim |
| rt01, rt03 | Pengurus RT yang bersangkutan |
| kader03 | Kader resmi RT 03 |
| puskesmas | Petugas seluruh RW |

Buat laporan di tab warga. Tekan lonceng di tab petugas, pilih Lihat detail laporan, lalu Verifikasi dan proses. Isi catatan saat menandai Selesai. Periksa Riwayat di tab warga.

Versi Vercel tanpa kredensial Supabase memakai simulasi satu browser. Data fiktif beserta identitas disimpan di localStorage dan dapat diperiksa oleh pemilik browser. Sesi per tab memakai sessionStorage. Hapus data situs untuk mengulang dari awal. Simulasi ini tidak memberikan perlindungan server dan tidak menyinkronkan perangkat.

## Server pengembangan lokal

Gunakan Node.js 24 dan npm. Dari folder proyek jalankan

```sh
npm ci
npm run dev
```

Buka http://127.0.0.1:4173 melalui dua profil browser berbeda agar cookie sesi tidak bercampur. Server membangun antarmuka lalu melayani PostgreSQL lokal berbasis PGlite di .local/db dan notifikasi SSE. Jalankan ulang setelah mengedit kode. Jangan mengekspos server ini ke internet. Akun lokal tetap dan khusus simulasi. Jika ada konfigurasi Supabase di .env.local, frontend memakai Supabase.

## Aktivasi Supabase

1. Siapkan proyek Supabase baru. Pada database kosong jalankan isi [migrasi](supabase/migrations/001_core.sql) sekali melalui SQL Editor. Pastikan tabel updates masuk ke publikasi supabase_realtime dan fungsi ktr dapat dipanggil melalui Data API oleh authenticated.
2. Nonaktifkan pendaftaran publik dan gunakan autentikasi email serta sandi. ID login dipetakan ke alamat internal, tanpa mengirim email. Akun dibuat oleh server dengan admin API. Jangan gunakan pemulihan via email untuk alamat internal.
3. Isi .env.local dan variabel Production Vercel sesuai .env.example. VITE_SUPABASE_URL berisi URL proyek dan VITE_SUPABASE_ANON_KEY berisi kunci publik. SUPABASE_SERVICE_ROLE_KEY hanya untuk server. Jangan berikan awalan VITE_ pada kunci privat. Simpan semua berkas rahasia di luar Git.
4. Jalankan `npm run seed` satu kali untuk membuat akun percontohan dengan kata sandi acak di .local/akses.txt. Simpan berkas tersebut secara privat. Akun simulasi browser tidak disalin ke cloud. Gunakan proyek tersendiri untuk data riil.
5. Deploy ulang setelah mengatur variabel. Saat URL Supabase tersedia, aplikasi memakai Supabase Auth, RPC dan Realtime. Hilangkan VITE_DEMO=1 dari perintah build Vercel sebelum penerapan riil. Lakukan uji dua perangkat sesuai [panduan pengujian](PENGUJIAN.md).
6. Pada mode Supabase, admin umum membuka Profil untuk membuat akun warga dan mengatur ulang sandi warga. Hanya pemilik sistem yang mengatur penugasan petugas lewat staff_assignments. Penugasan RT dan Kader memerlukan nomor RT, Admin dan Puskesmas memakai NULL. Jangan menaikkan peran hanya berdasarkan kategori profil.

### Privasi dan aliran data

Warga melihat ringkasan laporan dan detail milik sendiri. Petugas dibatasi berdasarkan RT kejadian. Pengurus RT serta kader yang ditugaskan dan Puskesmas bisa membuka identitas anonim melalui tindakan terpisah yang dicatat. Admin umum tidak mendapat identitas anonim. Pemilik infrastruktur database tetap memiliki akses administratif. Hindari informasi pengenal dalam kronologi dan catatan.

Fungsi ktr membuat laporan, menyimpan kepemilikan, riwayat, dan notifikasi secara atomik. Tabel updates mengirim sinyal tanpa detail pribadi. Aplikasi memuat ulang data sesuai hak akses serta menyinkronkan ulang setiap 10 detik dan saat kembali online. Notifikasi sistem memerlukan izin dan halaman aktif. Push browser tertutup belum tersedia.

## Animasi dan rekaman

Empat pratinjau MP4 memuat gerakan, teks dan musik orisinal. Lihat [naskah dan durasi](media/naskah.md). Letakkan rekaman di .recordings dengan nama 1.wav, 2.wav, 3.wav dan 4.wav. MP3 atau M4A juga didukung. Jalankan `npm run film` untuk merender ulang animasi Canvas dengan FFmpeg. Periksa suara, subtitle, dan sinkronisasi lalu perbarui label pratinjau di halaman Edukasi. Pastikan izin distribusi tersedia sebelum memublikasikan hasil bersuara. Berkas suara mentah diabaikan Git.

MP4, poster dan subtitle tersedia dari public/video. Untuk CDN Supabase Storage, unggah MP4 ke bucket publik khusus video edukasi, lalu isi VITE_VIDEO_URL dengan URL dasar bucket tanpa garis miring terakhir. Jangan unggah data pelapor ke bucket publik.

## Rujukan edukasi

- [PP Nomor 28 Tahun 2024, Pasal 443](https://jdih.maritim.go.id/cfind/source/files/pp/2024/pp-nomor-28-tahun-2024.pdf#page=188)
- [WHO tentang tembakau dan nikotin](https://www.who.int/en/news-room/fact-sheets/detail/tobacco/)
- [Kementerian Kesehatan mengenai paparan asap pada anak](https://keslan.kemkes.go.id/view_artikel/479/sayangi-anak-anda-hati-hati-bahaya-merokok)

