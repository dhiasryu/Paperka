/* ==========================================================================
   DATA ARTIKEL PAPERKA  (sumber tunggal)
   --------------------------------------------------------------------------
   Setiap artikel di sini dijadikan halaman sendiri: /artikel/<slug>/
   oleh generator  tools/build-articles.js

   Cara menambah artikel baru:
   1. Salin salah satu blok artikel di bawah, ubah id (angka unik), slug
      (huruf kecil + tanda hubung, unik), judul, tanggal, isi, dst.
   2. Jalankan:   node tools/build-articles.js
      (menghasilkan halaman artikel, daftar artikel, dan sitemap.xml)
   3. Commit semua berkas yang berubah, lalu push.

   Keterangan field:
     id        angka unik
     slug      bagian URL, mis. "peran-paperka" -> /artikel/peran-paperka/
     title     judul artikel
     category  "kegiatan" | "opini" | "desa"
     date      tanggal yang tampil (teks), dateISO format YYYY-MM-DD (untuk Google)
     readTime  teks lama baca
     author    nama penulis
     image     gambar kartu di daftar artikel
     cover     (opsional) gambar besar di atas isi artikel
     excerpt   ringkasan singkat yang tampil di kartu daftar artikel
     description (opsional) deskripsi untuk Google; kalau kosong dipakai excerpt
     content   isi artikel (HTML). Gunakan <h2> untuk subjudul, <p> untuk paragraf.
     draft     true = tidak diterbitkan (tidak muncul di situs maupun sitemap)
   ========================================================================== */

const CATEGORY_LABELS = {
    kegiatan: 'Kegiatan',
    opini: 'Gagasan',
    desa: 'Potensi Desa'
};

const articlesData = [
    {
        id: 1,
        slug: 'peran-paperka-membangun-masyarakat-padukuhan-kandangan',
        title: "Peran Paperka dalam Membangun Masyarakat di Padukuhan Kandangan",
        category: "opini",
        date: "26 Agustus 2026",
        dateISO: "2026-08-26",
        readTime: "10 min baca",
        author: "Raka",
        image: "/asset/icon-512.webp",
        description: "Peran Karang Taruna Paperka dalam menggerakkan pembangunan sosial, ekonomi, dan budaya di Padukuhan Kandangan lewat pemberdayaan pemuda dan gotong royong.",
        excerpt: "Paperka (Karang Taruna) merupakan pilar penting dalam menggerakkan roda pembangunan sosial, ekonomi, dan budaya di Padukuhan Kandangan...",
        content: `
            <p>Paperka (Karang Taruna) merupakan organisasi kepemudaan yang tumbuh dari, oleh, dan untuk masyarakat, khususnya generasi muda di tingkat desa maupun padukuhan. Di Padukuhan Kandangan, keberadaan Paperka menjadi salah satu pilar penting dalam menggerakkan roda pembangunan sosial, ekonomi, dan budaya di tingkat akar rumput. Organisasi ini tidak sekadar menjadi wadah berkumpulnya para pemuda, tetapi juga menjelma menjadi motor penggerak berbagai program yang menyentuh langsung kebutuhan masyarakat.</p>

            <h2>Paperka sebagai Wadah Pemberdayaan Pemuda</h2>
            <p>Salah satu peran utama Paperka di Padukuhan Kandangan adalah sebagai wadah pemberdayaan generasi muda. Melalui berbagai kegiatan seperti pelatihan keterampilan, diskusi kepemudaan, dan program kewirausahaan, para pemuda diajak untuk mengembangkan potensi diri sekaligus berkontribusi bagi lingkungan sekitar. Hal ini penting mengingat pemuda merupakan aset masa depan yang akan meneruskan estafet kepemimpinan dan pembangunan di padukuhan.</p>
            <p>Dengan adanya wadah ini, energi dan kreativitas pemuda dapat diarahkan pada kegiatan yang produktif, sehingga mengurangi potensi keterlibatan dalam perilaku negatif seperti tawuran, penyalahgunaan waktu luang, atau pengangguran tanpa arah.</p>

            <h2>Motor Penggerak Kegiatan Sosial dan Gotong Royong</h2>
            <p>Paperka juga berperan aktif dalam menghidupkan kembali semangat gotong royong yang menjadi ciri khas masyarakat pedesaan. Kegiatan seperti kerja bakti membersihkan lingkungan, perbaikan fasilitas umum, hingga bantuan bagi warga yang membutuhkan menjadi agenda rutin yang digerakkan oleh para anggota Paperka.</p>
            <p>Selain itu, dalam momen-momen tertentu seperti peringatan hari besar nasional maupun keagamaan, Paperka kerap menjadi panitia pelaksana yang mengorganisir warga untuk terlibat bersama, mempererat tali silaturahmi antarwarga, dan menjaga kekompakan masyarakat.</p>

            <h2>Keaktifan Anggota sebagai Kunci Keberhasilan Organisasi</h2>
            <p>Tidak dapat dipungkiri, keberhasilan Paperka di Padukuhan Kandangan dalam menjalankan berbagai programnya sangat bergantung pada keaktifan para anggotanya. Semangat kebersamaan yang ditunjukkan melalui kehadiran rutin dalam rapat, kesediaan mengambil peran dalam setiap kegiatan, hingga inisiatif untuk terus belajar dan berkembang menjadi fondasi yang menentukan hidup atau matinya sebuah organisasi kepemudaan di tingkat padukuhan.</p>

            <blockquote>“Idealisme adalah kemewahan terakhir yang hanya dimiliki oleh seorang pemuda.” — Tan Malaka</blockquote>

            <p>Kutipan ini menjadi pengingat penting bagi setiap anggota agar tidak mudah kehilangan semangat dan idealismenya di tengah kesibukan pribadi, sebab justru pada usia mudalah seseorang memiliki keleluasaan untuk berjuang dan berkontribusi tanpa banyak beban.</p>

            <h2>Penutup</h2>
            <p>Keberadaan Paperka di Padukuhan Kandangan membuktikan bahwa organisasi kepemudaan mampu menjadi jembatan antara potensi generasi muda dengan kebutuhan pembangunan masyarakat secara menyeluruh.</p>

            <p><em><strong>Artikel ini ditulis oleh: Raka</strong></em></p>
        `
    },

    /* ----------------------------------------------------------------------
       DRAFT: tiga artikel berikut masih berisi contoh/placeholder, jadi
       disembunyikan dari situs. Isi dulu konten aslinya, lalu hapus
       baris  draft: true  agar diterbitkan.
       ---------------------------------------------------------------------- */
    {
        id: 2,
        draft: true,
        slug: 'kenapa-prabowo-adalah-monokotil',
        title: "Kenapa Prabowo adalah monokotil",
        category: "desa",
        date: "20 Agustus 2026",
        dateISO: "2026-08-20",
        readTime: "3 min baca",
        author: "Paperka",
        image: "/asset/icon-512.webp",
        excerpt: "Prabowo Disebut Monokotil karena ....",
        content: `<p>None.</p>`
    },
    {
        id: 3,
        draft: true,
        slug: 'firefly-my-wife',
        title: "Firefly my wife",
        category: "opini",
        date: "15 Agustus 2026",
        dateISO: "2026-08-15",
        readTime: "5 min baca",
        author: "Paperka",
        image: "/asset/icon-512.webp",
        excerpt: "Firefly sangatlah cantik dan juga dia sangat baik dan lembut ,selain itu dia juga kuat.....",
        content: `<p>None</p>`
    },
    {
        id: 4,
        draft: true,
        slug: 'bencana-hujan-waifuuuu',
        title: "Bencana Hujan Waifuuuu !!!!!",
        category: "kegiatan",
        date: "10 Agustus 2026",
        dateISO: "2026-08-10",
        readTime: "3 min baca",
        author: "Paperka",
        image: "/asset/icon-512.webp",
        excerpt: "Bencana yang sangat dinantikan oleh seorang wibu ....",
        content: `<p>None</p>`
    }
];

// Agar berkas ini bisa dibaca oleh generator Node.js tanpa mengganggu pemakaian di browser
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { articlesData, CATEGORY_LABELS };
}
