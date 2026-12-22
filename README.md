# KTR Care · RW 05

**Bersama Wujudkan Lingkungan Bebas Asap Rokok**

Aplikasi warga RT 01–07 untuk edukasi, pelaporan, pemantauan dan tindak lanjut. Setiap pengguna mendaftarkan akun pribadi. Tidak ada akun bawaan. Dashboard menghitung data laporan yang benar-benar tersimpan.

## Memulai

Pilih Daftar Akun dan isi nama lengkap, kategori atau jabatan, RT, serta sandi minimal 6 karakter (maksimal 72 byte). Masuk dengan nama lengkap dan sandi. Bila nama sama, pilih RT. Bila nama dan RT sama, tambahkan pembeda pada nama lengkap saat mendaftar dan gunakan nama itu saat masuk. Ubah sandi melalui Profil.

- Warga dapat memilih Mulai Belajar atau Lanjut ke Beranda setiap kali masuk sampai modul pertama ditandai selesai.
- Petugas dapat membuka detail laporan di wilayah tugas, memilih Hapus laporan dan mengisi alasan untuk semua status. Admin RW dapat memulihkan dari Sampah sebelum batas 30 hari. Tugas pg_cron memeriksa kedaluwarsa setiap lima menit di Supabase.
- Admin RW memilih Unduh Excel di Beranda atau Laporan. Unduh sesuai filter memakai RT, status, pencarian nomor, tanggal WIB dan jenis. Unduh semua laporan mengabaikan filter. Kelima lembar tidak memuat laporan di Sampah. Hindari menyebut identitas dalam lokasi dan catatan yang ikut diekspor.

- Warga bisa memilih kategori remaja, warga umum, kader kesehatan atau tenaga kesehatan. Kategori ini tidak memberikan hak petugas.
- Petugas memakai kunci bersama dari pengelola untuk memilih jabatan dan RT saat mendaftar. Nama dan sandi tetap milik masing-masing.
- Warga memilih Lapor, mengisi lokasi, kategori dan kronologi, lalu memantau Riwayat. Petugas membuka lonceng, memverifikasi laporan dan menambahkan catatan untuk menyelesaikan laporan.
- Jangan menyebut identitas dalam narasi laporan. Label anonim menyembunyikan identitas dari warga lain dan admin umum. Pengurus RT dan kader yang ditugaskan di RT kejadian serta Puskesmas dapat membukanya dengan pencatatan audit.

## Pengembangan lokal

Gunakan Node 24. Jalankan npm ci dan npm run dev, lalu buka http://127.0.0.1:4173. PGlite memakai .local/mandiri dengan skema PostgreSQL dan notifikasi SSE. Data lokal tidak diunggah ke Supabase. Gunakan profil browser terpisah untuk dua akun. Server ini khusus pengembangan di loopback. Jangan gunakan data pribadi di lingkungan pengujian.

## Konfigurasi Supabase dan Vercel

1. Gunakan proyek Supabase baru. Jalankan seluruh migrasi di supabase/migrations secara berurutan sampai 007_settings_quiz.sql. Periksa publikasi supabase_realtime untuk tabel updates. Jangan impor akun atau data latihan terdahulu.
2. Aktifkan autentikasi sandi dan nonaktifkan pendaftaran Auth publik langsung. Pendaftaran mandiri aplikasi melewati POST /api/signup. Fungsi server memeriksa input dan membuat pengguna Auth dengan alamat internal acak. Alamat ini tidak digunakan untuk email. Pembuatan profil, penugasan, dan validasi kunci berada dalam satu transaksi register_profile yang hanya dapat dipanggil service_role. Jika koneksi putus di antara pembuatan Auth dan profil, periksa akun tanpa profil secara privat sebelum mencoba ulang.
3. Isi .env.local dan pengaturan Production di Vercel sesuai .env.example. VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY adalah URL proyek dan kunci publik. SUPABASE_SERVICE_ROLE_KEY hanya untuk fungsi server dan pemilik sistem. Jangan menaruh kunci privat pada variabel berawalan VITE_. VITE_VIDEO_URL opsional untuk bucket publik khusus video. Secara default gunakan /video.
4. Jalankan npm run build dan deploy Vite beserta fungsi api melalui Vercel. Tanpa konfigurasi Supabase, build publik menampilkan pemberitahuan layanan belum tersedia. Jangan menetapkan VITE_LOCAL pada proyek publik.
5. Uji alur akun dan privasi pada proyek pengujian terpisah sebelum rilis. Terapkan pembatasan laju permintaan /api/signup dan /api/login di Vercel dan verifikasi domain, kuota, serta kebijakan privasi sebelum memasukkan data warga.

## Panduan khusus pemilik sistem

Uji integrasi Supabase prarilis pada 21 Desember 2026 berhasil dengan dua sesi terpisah. Registrasi warga dan admin menghasilkan HTTP 201. Admin menerima notifikasi dan melihat nama Anonim. Warga melihat status Diproses lalu Selesai. Supabase Realtime mengirim tiga pembaruan. Akun dan laporan pengujian telah dihapus.

Jalankan npm run owner -- shared di terminal privat untuk membuat atau mengganti satu kunci bagi seluruh petugas. Ikuti konfigurasi lokal di bawah bila memakai PGlite. Database hanya menyimpan hash. Pemegang kode dapat mendaftar pada jabatan mana pun termasuk Puskesmas yang bisa melihat identitas anonim se-RW. Bagikan hanya kepada petugas resmi. Rotasi kode tidak mencabut akun yang sudah aktif.

Untuk pemulihan, verifikasi identitas secara langsung. Jalankan npm run owner -- recover "Nama Lengkap" 3 (angka RT tanpa nol di depan) dan berikan sandi baru secara privat. Minta pengguna menggantinya segera di Profil. Hindari merekam keluaran terminal. Perintah owner menggunakan Supabase secara default. Untuk basis data pengembangan saja, hentikan server lokal dan jalankan di PowerShell terpisah dengan $env:KTR_LOCAL_OWNER='1'. 

## Dokumen

- [Hasil dan prosedur pengujian](PENGUJIAN.md)
- [Naskah video](media/naskah.md)
- [Proses render dan atribusi suara](media/README.md)

## Rujukan edukasi

- [PP Nomor 28 Tahun 2024, Pasal 443](https://jdih.maritim.go.id/cfind/source/files/pp/2024/pp-nomor-28-tahun-2024.pdf#page=188)
- [WHO tentang tembakau dan nikotin](https://www.who.int/en/news-room/fact-sheets/detail/tobacco/)
- [Kementerian Kesehatan mengenai paparan asap pada anak](https://keslan.kemkes.go.id/view_artikel/479/sayangi-anak-anda-hati-hati-bahaya-merokok)


## Pembaruan tatanan dan kuis

Jalankan migrasi 007 sebelum memakai formulir baru. Kolom setting berisi kode 1–8 sesuai urutan tetap di src/data.ts. Kolom kind tetap memakai kode 0–4. ID soal disimpan berdasarkan urutan di src/quiz.ts sehingga urutan bank harus dipertahankan. Pengosongan data lama merupakan langkah terpisah satu kali, tidak dijalankan saat aplikasi dimulai. Jangan menjalankan skrip pengosongan pada instalasi lain.

Video horizontal di public/video/1.mp4 sampai 5.mp4 tetap aktif sampai tersedia kelima versi vertikal dan poster di public/video/portrait dengan nama dasar sama. Kedua versi memakai narasi, durasi, dan takarir yang sama. Bila memakai VITE_VIDEO_URL, unggah juga subfolder portrait ke sumber video tersebut. Jalankan node tests/media.mjs --both untuk memeriksa kedua format sebelum membangun ulang aplikasi. Periksa di HP bahwa wajah dan langkah tutorial tetap terbaca saat layar penuh.
