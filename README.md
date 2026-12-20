# KTR Care · RW 05

**Bersama Wujudkan Lingkungan Bebas Asap Rokok**

Aplikasi warga RT 01–07 untuk edukasi, pelaporan, pemantauan dan tindak lanjut. Setiap pengguna mendaftarkan akun pribadi. Tidak ada akun bawaan. Dashboard menghitung data laporan yang benar-benar tersimpan.

## Memulai

Pilih Daftar Akun dan tentukan Warga atau Petugas. Isi nama, kategori atau jabatan, RT dan ID dengan 3–32 huruf Latin, angka, garis bawah atau tanda hubung. Buat sandi 10–72 karakter dan ulangi. ID dinormalisasi menjadi huruf kecil. Setelah pendaftaran, masuk menggunakan ID dan sandi. Ubah sandi di Profil.

- Warga bisa memilih kategori remaja, warga umum, kader kesehatan atau tenaga kesehatan. Kategori ini tidak memberikan hak petugas.
- Petugas memakai kunci bersama dari pengelola untuk memilih jabatan dan RT saat mendaftar. ID dan sandi tetap milik masing-masing.
- Warga memilih Lapor, mengisi lokasi, kategori dan kronologi, lalu memantau Riwayat. Petugas membuka lonceng, memverifikasi laporan dan menambahkan catatan untuk menyelesaikan laporan.
- Jangan menyebut identitas dalam narasi laporan. Label anonim menyembunyikan identitas dari warga lain dan admin umum. Pengurus RT dan kader yang ditugaskan di RT kejadian serta Puskesmas dapat membukanya dengan pencatatan audit.

## Pengembangan lokal

Gunakan Node 24. Jalankan npm ci dan npm run dev, lalu buka http://127.0.0.1:4173. PGlite memakai .local/mandiri dengan skema PostgreSQL dan notifikasi SSE. Data lokal tidak diunggah ke Supabase. Gunakan profil browser terpisah untuk dua akun. Server ini khusus pengembangan di loopback. Jangan gunakan data pribadi di lingkungan pengujian.

## Konfigurasi Supabase dan Vercel

1. Gunakan proyek Supabase baru. Jalankan seluruh migrasi di supabase/migrations secara berurutan sampai 004_realtime_filter.sql. Periksa publikasi supabase_realtime untuk tabel updates. Jangan impor akun atau data latihan terdahulu.
2. Aktifkan autentikasi sandi dan nonaktifkan pendaftaran Auth publik langsung. Pendaftaran mandiri aplikasi melewati POST /api/signup. Fungsi server memeriksa input dan membuat pengguna Auth dengan alamat internal berbasis ID. Alamat ini tidak digunakan untuk email. Pembuatan profil, penugasan, dan validasi kunci berada dalam satu transaksi register_profile yang hanya dapat dipanggil service_role. Jika koneksi putus di antara pembuatan Auth dan profil, periksa akun tanpa profil secara privat sebelum mencoba ulang.
3. Isi .env.local dan pengaturan Production di Vercel sesuai .env.example. VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY adalah URL proyek dan kunci publik. SUPABASE_SERVICE_ROLE_KEY hanya untuk fungsi server dan pemilik sistem. Jangan menaruh kunci privat pada variabel berawalan VITE_. VITE_VIDEO_URL opsional untuk bucket publik khusus video. Secara default gunakan /video.
4. Jalankan npm run build dan deploy Vite beserta fungsi api melalui Vercel. Tanpa konfigurasi Supabase, build publik menampilkan pemberitahuan layanan belum tersedia. Jangan menetapkan VITE_LOCAL pada proyek publik.
5. Uji alur akun dan privasi pada proyek pengujian terpisah sebelum rilis. Terapkan pembatasan laju permintaan /api/signup di Vercel dan verifikasi domain, kuota, serta kebijakan privasi sebelum memasukkan data warga.

## Panduan khusus pemilik sistem

Uji integrasi Supabase prarilis pada 21 Desember 2026 berhasil dengan dua sesi terpisah. Registrasi warga dan admin menghasilkan HTTP 201. Admin menerima notifikasi dan melihat nama Anonim. Warga melihat status Diproses lalu Selesai. Supabase Realtime mengirim tiga pembaruan. Akun dan laporan pengujian telah dihapus.

Jalankan npm run owner -- shared di terminal privat untuk membuat atau mengganti satu kunci bagi seluruh petugas. Ikuti konfigurasi lokal di bawah bila memakai PGlite. Database hanya menyimpan hash. Pemegang kode dapat mendaftar pada jabatan mana pun termasuk Puskesmas yang bisa melihat identitas anonim se-RW. Bagikan hanya kepada petugas resmi. Rotasi kode tidak mencabut akun yang sudah aktif.

Untuk pemulihan, verifikasi identitas secara langsung. Jalankan npm run owner -- recover ID dan berikan sandi baru secara privat. Minta pengguna menggantinya segera di Profil. Hindari merekam keluaran terminal. Perintah owner menggunakan Supabase secara default. Untuk basis data pengembangan saja, hentikan server lokal dan jalankan di PowerShell terpisah dengan $env:KTR_LOCAL_OWNER='1'. 

## Dokumen

- [Hasil dan prosedur pengujian](PENGUJIAN.md)
- [Naskah video](media/naskah.md)
- [Proses render dan atribusi suara](media/README.md)

## Rujukan edukasi

- [PP Nomor 28 Tahun 2024, Pasal 443](https://jdih.maritim.go.id/cfind/source/files/pp/2024/pp-nomor-28-tahun-2024.pdf#page=188)
- [WHO tentang tembakau dan nikotin](https://www.who.int/en/news-room/fact-sheets/detail/tobacco/)
- [Kementerian Kesehatan mengenai paparan asap pada anak](https://keslan.kemkes.go.id/view_artikel/479/sayangi-anak-anda-hati-hati-bahaya-merokok)

