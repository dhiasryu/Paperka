/* ==========================================================================
   DATA GALERI PAPERKA
   --------------------------------------------------------------------------
   Cara menambah album baru:
   1. Upload foto ke folder  /galeri/foto/  (disarankan format .webp atau .jpg,
      sisi terpanjang sekitar 1600 px agar loading tetap ringan).
   2. Salin salah satu blok album di bawah, lalu ubah isinya.
        - slug       : huruf kecil dan tanda hubung, dipakai di URL (/galeri#slug)
        - title      : nama kegiatan/album
        - description: keterangan singkat (boleh kosong)
        - date       : teks tanggal yang tampil, mis. "17 Agustus 2026" (boleh kosong)
        - photos     : daftar foto. Isi  src  (foto besar untuk lightbox),
                       thumb (versi kecil untuk kartu; kalau kosong dipakai src),
                       alt (deskripsi untuk pembaca layar) dan caption (opsional).
        - position   : (opsional) fokus potong foto di kartu, mis. "center 60%"
   3. Album dengan  draft: true  tidak ditampilkan di situs (aman untuk contoh).
   ========================================================================== */

const galleryAlbums = [
    {
        slug: 'pesta-rakyat-kandangan',
        title: 'Pesta Rakyat Kandangan',
        description: 'Kebersamaan pemuda Paperka dalam perayaan Pesta Rakyat Kandangan.',
        date: 'Agustus 2026',
        photos: [
            {
                src: '/asset/bg.webp',
                thumb: '/asset/bg.webp',
                alt: 'Pemuda Paperka berfoto bersama di panggung Pesta Rakyat Kandangan',
                caption: 'Pesta Rakyat Kandangan',
                position: 'center 62%'
            }
        ]
    },

    /* ----------------------------------------------------------------------
       CONTOH ALBUM (draft, tidak tampil). Foto di bawah adalah foto stok
       Unsplash sebagai pengisi sementara. Ganti dengan dokumentasi asli,
       lalu hapus baris  draft: true  agar album tampil.
       ---------------------------------------------------------------------- */
    {
        draft: true,
        slug: 'kegiatan-lingkungan',
        title: 'Kegiatan Lingkungan',
        description: 'Kerja bakti dan penghijauan bersama warga.',
        date: '',
        photos: [
            {
                src: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&fm=webp&q=80',
                thumb: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?ixlib=rb-4.0.3&auto=format&fit=crop&w=640&fm=webp&q=80',
                alt: 'Kerja bakti',
                caption: 'Kerja Bakti Alam'
            },
            {
                src: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&fm=webp&q=80',
                thumb: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?ixlib=rb-4.0.3&auto=format&fit=crop&w=640&fm=webp&q=80',
                alt: 'Program penghijauan',
                caption: 'Program Penghijauan'
            }
        ]
    },
    {
        draft: true,
        slug: 'pertemuan-dan-perayaan',
        title: 'Pertemuan & Perayaan',
        description: 'Diskusi pemuda dan festival desa.',
        date: '',
        photos: [
            {
                src: 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&fm=webp&q=80',
                thumb: 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?ixlib=rb-4.0.3&auto=format&fit=crop&w=640&fm=webp&q=80',
                alt: 'Diskusi pemuda',
                caption: 'Diskusi Pemuda'
            },
            {
                src: 'https://images.unsplash.com/photo-1606092195730-5d7b9af1efc5?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&fm=webp&q=80',
                thumb: 'https://images.unsplash.com/photo-1606092195730-5d7b9af1efc5?ixlib=rb-4.0.3&auto=format&fit=crop&w=640&fm=webp&q=80',
                alt: 'Festival desa',
                caption: 'Festival Desa'
            }
        ]
    }
];
