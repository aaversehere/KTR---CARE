# Studio edukasi KTR Care

Versi aktif memakai aset di media/studio. File scenes.txt memuat topik, judul panel, dan kalimat narasi. Tiap baris menghasilkan satu adegan. Enam tangkapan layar tutorial berasal dari pengujian Playwright dengan akun fiktif. Logo STIKep PPNI diberikan oleh pemilik proyek. Dokter, latar klinik, dan ilustrasi panel dibuat dengan ImageGen. Gunakan aset sesuai izin pemilik.

1. Siapkan model Piper seperti di bagian bawah. Pasang piper-tts 1.9.2, onnx, numpy dan onnxruntime di lingkungan Python 3.11 lokal.
2. Jalankan `python media/studio/speech.py` dari akar proyek. Proses ini mengekstrak durasi fonem dari model suara, membuat trek musik dan narasi, serta menyusun takarir di .local/studio.
3. Jalankan `node media/studio/render.mjs` untuk semua materi atau tambahkan nomor materi, misalnya 5. Tambahkan --preview untuk memeriksa poster saja. Gambar mulut mengikuti fonem dan kedipan mengikuti waktu. Tiga pose berganti pada batas adegan. Ekspor 30 fps dari 15 gambar per detik.
4. Tinjau hasil kedua rasio. Salin MP4 dan PNG dari wide ke public/video dan dari portrait ke public/video/portrait. Salin VTT dari .local/studio ke public/video. Nomor file mengikuti urutan modul video. Jika durasi berubah, perbarui juga nilai ekspektasi di tests/media.mjs dan e2e/flow.spec.ts.
5. Jalankan `node tests/media.mjs --both`, `npm run build`, dan `npm run e2e` sebelum rilis.

## Arsip alur produksi Blender terdahulu

Skrip lama menimpa berkas horizontal dan tidak dipakai untuk rilis aktif. Gunakan Windows, Python 3.11 x64, driver OpenGL 3.3 dan font Arial Bold. Instal dependensi aplikasi dengan npm ci. Jalankan perintah berikut dari akar repositori dalam lingkungan virtual Python.

```powershell
python -m pip install -r media/requirements.txt
New-Item -ItemType Directory -Force .local/voice
$base='https://huggingface.co/rhasspy/piper-voices/resolve/main/id/id_ID/news_tts/medium'
curl.exe -fsSL "$base/id_ID-news_tts-medium.onnx" -o .local/voice/id.onnx
curl.exe -fsSL "$base/id_ID-news_tts-medium.onnx.json" -o .local/voice/id.onnx.json
npm.cmd run film
```

Naskah terdiri atas enam paragraf per topik. Pertahankan satu baris kosong di antara paragraf. voice.py menghasilkan audio per paragraf dan memakai ulang WAV di .local/voice. Setelah menyunting naskah, pindahkan WAV lama ke folder arsip sebelum menjalankan ulang. Periksa agar durasi setiap paragraf muat di dalam adegan. Skrip encode.py menerima nomor judul yang akan diekspor, misalnya python media/encode.py 5. Jalankan berurutan karena berkas antara dipakai bersama. Gunakan argumen poster untuk memeriksa tampilan tanpa mengekspor MP4.

Mesh dasar dibuat lewat Python API Blender dan dirender oleh ModernGL. Karakter, ekspresi, pergerakan kamera, paru-paru, lingkungan, dan gerakan tangan ditentukan oleh kode. Tampilan ponsel menggunakan hasil tes aplikasi dengan data fiktif. Untuk memperbarui, jalankan tes browser lokal lalu salin .local/screen0.png hingga screen5.png ke media/screens/0.png hingga 5.png. Jangan gunakan data pribadi atau rahasia pada tangkapan layar.

Animasi diekspor dalam H.264 1920 × 1080 pada 30 fps dengan audio AAC. Musik disintesis dari rangkaian nada asli. Subtitle dibuat berdasarkan durasi audio setiap paragraf, dengan perkiraan waktu frasa menurut panjang teks. Periksa kembali pelafalan dan sinkronisasi sebelum publikasi.

## Atribusi narasi dan penggunaan

Narasi sintetis dibuat secara lokal dengan [Piper news_tts Indonesia](https://huggingface.co/rhasspy/piper-voices/blob/main/id/id_ID/news_tts/medium/MODEL_CARD). Model menggunakan [korpus Indonesian Speech Data for News and TTS, S. Sakti dan kontributor](https://github.com/s-sakti/data_indsp_news_tts) berlisensi [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Naskah KTR Care disintesis menjadi narasi baru dan dicampur dengan musik untuk edukasi nonkomersial. Pertahankan atribusi dan lisensi tersebut saat membagikan atau mengadaptasi narasi. Logo milik pemilik KTR Care. Berkas model dan lingkungan Python tidak disertakan dalam Git.
