# Panduan Pengurus: Menambah Artikel dan Foto Galeri Paperka

Panduan ini untuk pengurus yang mengisi konten situs **paperka.my.id** tanpa perlu paham pemrograman atau Git. Semua dikerjakan lewat browser di **Pages CMS**.

## 1. Masuk ke CMS

1. Pengelola situs mengundang Anda lewat email (menu **Collaborators** di Pages CMS).
2. Buka email undangan, klik tautannya, lalu masuk dengan email yang sama.
3. Setelah masuk, pilih proyek **Paperka**. Di menu kiri ada tiga bagian: **Artikel**, **Album Galeri**, dan **Foto**.

Anda tidak memerlukan akun GitHub.

## 2. Menulis artikel baru

1. Buka **Artikel**, lalu klik **Add an entry** (tombol tambah).
2. Isi kolom berikut:
   - **Judul** dan **Tanggal terbit**
   - **Kategori**: Kegiatan, Gagasan, atau Potensi Desa
   - **Penulis**: nama yang tampil di artikel
   - **Foto sampul** (opsional): klik, lalu unggah atau pilih foto. Foto landscape paling bagus.
   - **Ringkasan singkat**: 1–2 kalimat yang tampil di daftar artikel dan di Google
   - **Isi artikel**: tulis seperti di aplikasi dokumen. Gunakan tombol **Heading** untuk subjudul. Foto bisa disisipkan lewat tombol gambar.
3. Biarkan **Simpan sebagai draft** menyala jika artikel belum selesai. Draft tidak tampil di situs.
4. Jika sudah siap terbit, **matikan** "Simpan sebagai draft", lalu klik **Save**.

Artikel muncul di situs sekitar **1–3 menit** setelah disimpan.

## 3. Membuat album galeri

1. Buka **Album Galeri**, lalu klik **Add an entry**.
2. Isi **Nama album**, **Tanggal kegiatan**, dan **Keterangan singkat**.
3. Pada **Foto**, klik tombol tambah, lalu unggah foto dari ponsel atau komputer. Anda bisa memilih banyak foto sekaligus.
4. **Foto pertama menjadi sampul album.** Urutan foto bisa diubah dengan menyeretnya.
5. Matikan "Simpan sebagai draft", lalu klik **Save**.

## 4. Mengubah atau menyembunyikan konten

- **Mengubah:** buka artikel atau album dari daftar, ubah isinya, lalu **Save**. Alamat (URL) halaman tidak berubah walau judul diganti.
- **Menyembunyikan sementara:** aktifkan lagi "Simpan sebagai draft", lalu **Save**. Halaman akan hilang dari situs.
- **Menghapus:** gunakan tombol hapus pada entri. Hubungi pengelola jika ragu.

## 5. Tentang foto

- Foto otomatis **dikecilkan dan diubah ke format WebP** supaya situs tetap cepat. Anda tidak perlu mengecilkannya sendiri.
- Foto dari kamera ponsel (JPG) boleh langsung diunggah.
- Unggahlah hanya foto yang pemilik dan orang di dalamnya setuju untuk dipublikasikan. Untuk foto anak-anak, minta izin orang tuanya.

## 6. Jika ada masalah

| Masalah | Yang bisa dicoba |
|---|---|
| Konten belum muncul | Tunggu 3 menit, lalu muat ulang halaman dengan **Ctrl + F5** (di ponsel: tutup tab lalu buka lagi). |
| Tombol Save tidak bisa ditekan | Ada kolom wajib yang kosong. Periksa judul, tanggal, kategori, dan isi. |
| Konten tetap tidak muncul setelah 10 menit | Kabari pengelola. Kemungkinan ada kolom yang salah, dan pengelola bisa melihat penyebabnya. |
| Tidak bisa masuk | Pastikan memakai email yang diundang, atau minta undangan ulang. |

---

## Catatan untuk pengelola

- **Mengundang pengurus:** Pages CMS → proyek Paperka → **Collaborators** → masukkan email. Pengurus hanya bisa mengedit konten dan foto yang dibuka di `.pages.yml`. Mereka tidak bisa mengubah kode situs.
- **Cara kerja otomatis:** setiap simpanan dari CMS memicu workflow **Bangun konten situs** (tab **Actions** di GitHub). Workflow mengecilkan foto, membuat halaman artikel, `galeri-data.js`, dan `sitemap.xml`, lalu menyimpannya ke branch `main`.
- **Jika workflow gagal:** buka tab **Actions**, klik proses yang bertanda merah. Pesan galat menyebut berkas dan kolom yang bermasalah (misalnya tanggal tidak valid). Perbaiki berkasnya di `content/`, atau minta pengurus memperbaikinya di CMS. Situs lama tetap utuh selama build gagal.
- **Menjalankan manual:** tab **Actions** → **Bangun konten situs** → **Run workflow**.
- **Menjalankan di komputer sendiri:** `python3 tools/optimize-images.py` lalu `node tools/build.js` (perlu Pillow untuk skrip Python).
- **Berkas hasil otomatis** (jangan diedit tangan): `artikel/<slug>/index.html`, daftar kartu di `artikel/index.html`, `galeri-data.js`, `sitemap.xml`, dan `asset/thumbs/`.
- **Isi konten** ada di `content/artikel/*.json` dan `content/galeri/*.json`. Nama berkas menjadi alamat halaman.
