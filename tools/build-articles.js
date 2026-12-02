#!/usr/bin/env node
/* ==========================================================================
   GENERATOR ARTIKEL PAPERKA  (tanpa dependensi, cukup Node.js)

   Dijalankan dari folder utama repo:
       node tools/build-articles.js

   Yang dihasilkan dari articles-data.js:
     1. /artikel/<slug>/index.html   satu halaman per artikel (bisa dibuka lewat
                                      URL sendiri, bisa diindeks Google, punya
                                      judul/deskripsi/gambar bagikan sendiri)
     2. kartu artikel di /artikel/index.html (di antara penanda ARTICLES:START/END)
     3. /sitemap.xml                 berisi semua halaman + artikel terbit

   Artikel dengan  draft: true  dilewati. Folder artikel hasil generator yang
   sudah tidak diterbitkan akan dihapus otomatis (hanya yang diberi penanda).
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://paperka.my.id';
const GENERATED_MARK = '<!-- Dihasilkan otomatis oleh tools/build-articles.js - jangan diedit manual, ubah articles-data.js lalu jalankan ulang generator -->';

const { articlesData, CATEGORY_LABELS } = require(path.join(ROOT, 'articles-data.js'));

// ---------------------------------------------------------------- utilitas
const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// JSON untuk <script type="application/ld+json"> (aman terhadap "</script>")
const jsonLd = (obj) => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');

const stripTags = (html) => String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const absUrl = (p) => (/^https?:\/\//.test(p) ? p : SITE + (p.startsWith('/') ? p : '/' + p));

function fail(msg) {
    console.error('\n[GAGAL] ' + msg + '\n');
    process.exit(1);
}

function write(file, content) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, 'utf8');
}

// ---------------------------------------------------------------- validasi data
const seenIds = new Set();
const seenSlugs = new Set();

articlesData.forEach((a) => {
    const where = `artikel id=${a.id}`;
    if (!Number.isInteger(a.id)) fail(`${where}: id harus angka`);
    if (seenIds.has(a.id)) fail(`${where}: id dipakai dua kali`);
    seenIds.add(a.id);

    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug || '')) {
        fail(`${where}: slug "${a.slug}" tidak valid (pakai huruf kecil, angka, dan tanda hubung)`);
    }
    if (seenSlugs.has(a.slug)) fail(`${where}: slug "${a.slug}" dipakai dua kali`);
    seenSlugs.add(a.slug);

    if (a.draft) return;

    ['title', 'category', 'date', 'dateISO', 'readTime', 'excerpt', 'content', 'image'].forEach((k) => {
        if (!a[k]) fail(`${where} (${a.slug}): field "${k}" wajib diisi`);
    });
    if (!CATEGORY_LABELS[a.category]) {
        fail(`${where}: kategori "${a.category}" tidak dikenal (pilihan: ${Object.keys(CATEGORY_LABELS).join(', ')})`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.dateISO) || Number.isNaN(Date.parse(a.dateISO))) {
        fail(`${where}: dateISO "${a.dateISO}" harus berformat YYYY-MM-DD`);
    }
});

const published = articlesData
    .filter((a) => !a.draft)
    .sort((x, y) => (y.dateISO.localeCompare(x.dateISO)) || (y.id - x.id));

// ---------------------------------------------------------------- potongan tata letak (diambil dari halaman daftar)
const listingPath = path.join(ROOT, 'artikel', 'index.html');
const listingHtml = fs.readFileSync(listingPath, 'utf8');

function slice(html, startToken, endToken, label) {
    const a = html.indexOf(startToken);
    const b = html.indexOf(endToken, a);
    if (a === -1 || b === -1) fail(`artikel/index.html: bagian "${label}" tidak ditemukan, generator tidak bisa mengambil tata letak`);
    return html.slice(a, b + endToken.length);
}

const topPart = slice(listingHtml, '<a class="skip-link"', '<div class="menu-overlay" id="menuOverlay"></div>', 'navigasi');
const bottomPart = slice(listingHtml, '<footer class="site-footer">', '</footer>', 'footer')
    + '\n\n    <!-- Tombol Back to Top -->\n    <button id="backToTop" class="back-to-top hover-target" type="button" aria-label="Ke atas">↑</button>';

const HEAD_SCRIPT = `<script>
        // Tandai JS aktif, alihkan github.io ke domain utama, dan pasang tema sebelum render (anti-kedip)
        (function () {
            var d = document.documentElement;
            d.classList.add('js');
            if (location.hostname !== 'paperka.my.id' && location.hostname.endsWith('github.io')) {
                location.replace('https://paperka.my.id' + location.pathname + location.search + location.hash);
            }
            try {
                var t = localStorage.getItem('paperka-theme');
                if (!t && window.matchMedia('(prefers-color-scheme: dark)').matches) t = 'dark';
                if (t === 'dark') d.setAttribute('data-theme', 'dark');
            } catch (e) {}
        })();
    </script>`;

const articleUrl = (a) => `${SITE}/artikel/${a.slug}/`;
const articlePath = (a) => `/artikel/${a.slug}/`;

// ---------------------------------------------------------------- artikel terkait
function relatedFor(article) {
    const others = published.filter((a) => a.id !== article.id);
    const same = others.filter((a) => a.category === article.category);
    const rest = others.filter((a) => a.category !== article.category);
    return same.concat(rest).slice(0, 3);
}

function relatedHtml(article) {
    const list = relatedFor(article);
    if (!list.length) return '';
    const cards = list.map((a) => `
                    <a class="related-card hover-target" href="${articlePath(a)}">
                        <img src="${esc(a.image)}" alt="" width="180" height="100" loading="lazy" decoding="async">
                        <div class="related-card-body">
                            <span class="related-card-category">${esc(CATEGORY_LABELS[a.category])}</span>
                            <h3>${esc(a.title)}</h3>
                        </div>
                    </a>`).join('');
    return `
            <aside class="related-articles" aria-labelledby="judul-terkait">
                <h2 class="related-title" id="judul-terkait">Artikel Terkait</h2>
                <div class="related-grid">${cards}
                </div>
            </aside>`;
}

// ---------------------------------------------------------------- halaman satu artikel
function articlePage(a) {
    const url = articleUrl(a);
    const label = CATEGORY_LABELS[a.category];
    const description = (a.description || stripTags(a.excerpt)).slice(0, 200);
    const ogImage = absUrl(a.cover || a.ogImage || '/asset/og-image.jpg');
    const author = a.author || 'Paperka Kandangan';
    const shareText = `Ayo baca "${a.title}" di ${url}`;

    const ld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Article',
                '@id': url + '#artikel',
                headline: a.title,
                description,
                image: [ogImage],
                datePublished: a.dateISO,
                dateModified: a.dateModifiedISO || a.dateISO,
                inLanguage: 'id',
                articleSection: label,
                author: { '@type': 'Person', name: author },
                publisher: {
                    '@type': 'Organization',
                    name: 'Paperka Kandangan',
                    logo: { '@type': 'ImageObject', url: SITE + '/asset/icon-512.png' }
                },
                mainEntityOfPage: { '@type': 'WebPage', '@id': url }
            },
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Beranda', item: SITE + '/' },
                    { '@type': 'ListItem', position: 2, name: 'Kabar & Gagasan', item: SITE + '/artikel' },
                    { '@type': 'ListItem', position: 3, name: a.title, item: url }
                ]
            }
        ]
    };

    const cover = a.cover
        ? `\n            <img class="article-cover" src="${esc(a.cover)}" alt="${esc(a.coverAlt || a.title)}" width="800" height="420" decoding="async" fetchpriority="high">`
        : '';

    return `<!DOCTYPE html>
<html lang="id">
<head>
    ${GENERATED_MARK}
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    ${HEAD_SCRIPT}

    <title>${esc(a.title)} | Paperka Kandangan</title>
    <meta name="description" content="${esc(description)}">
    <meta name="robots" content="index, follow, max-image-preview:large">
    <link rel="canonical" href="${url}">
    <meta name="theme-color" content="#61816c">

    <!-- Ikon -->
    <link rel="icon" href="/favicon.ico" sizes="48x48">
    <link rel="icon" type="image/png" href="/asset/icon-192.png" sizes="192x192">
    <link rel="apple-touch-icon" href="/asset/icon-180.png">
    <link rel="manifest" href="/site.webmanifest">

    <!-- Open Graph & Twitter -->
    <meta property="og:site_name" content="Paperka Kandangan">
    <meta property="og:locale" content="id_ID">
    <meta property="og:type" content="article">
    <meta property="og:url" content="${url}">
    <meta property="og:title" content="${esc(a.title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:image" content="${esc(ogImage)}">
    <meta property="article:published_time" content="${a.dateISO}">
    <meta property="article:section" content="${esc(label)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(a.title)}">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="${esc(ogImage)}">

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="/style.css">
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;800;900&display=swap" rel="stylesheet">

    <script type="application/ld+json">
${jsonLd(ld)}
    </script>
</head>
<body>
    ${topPart}

    <main class="article-page" id="konten">
        <article>
            <nav class="breadcrumb" aria-label="Breadcrumb">
                <ol>
                    <li><a href="/">Beranda</a></li>
                    <li><a href="/artikel">Kabar &amp; Gagasan</a></li>
                    <li aria-current="page">${esc(a.title)}</li>
                </ol>
            </nav>

            <header>
                <span class="article-chip">${esc(label)}</span>
                <h1>${esc(a.title)}</h1>
                <div class="article-meta">
                    <time datetime="${a.dateISO}">📅 ${esc(a.date)}</time>
                    <span>⏱️ ${esc(a.readTime)}</span>
                    <span>✍️ ${esc(author)}</span>
                </div>
            </header>${cover}

            <div class="share-bar">
                <span class="share-label">Bagikan:</span>
                <a class="social-btn share-wa hover-target" target="_blank" rel="noopener noreferrer"
                   href="https://wa.me/?text=${encodeURIComponent(shareText)}">
                    <span class="social-icon"><img src="/asset/wa.png" alt="" width="20" height="20"></span>
                    <span>WhatsApp</span>
                </a>
                <button type="button" class="share-btn share-copy hover-target" data-copy-url="${url}">
                    🔗 Salin Link
                </button>
            </div>

            <div class="article-body">
                ${a.content.trim()}
            </div>
        </article>
${relatedHtml(a)}

        <a class="article-back hover-target" href="/artikel">&larr; Kembali ke semua artikel</a>
    </main>

    ${bottomPart}

    <script src="/script.js" defer></script>
</body>
</html>
`;
}

// ---------------------------------------------------------------- kartu pada halaman daftar
function cardHtml(a) {
    return `
            <article class="article-card" data-id="${a.id}" data-category="${esc(a.category)}">
                <div class="card-image">
                    <img src="${esc(a.image)}" alt="" width="512" height="512" loading="lazy" decoding="async">
                    <span class="category-tag">${esc(CATEGORY_LABELS[a.category])}</span>
                </div>
                <div class="card-body">
                    <div class="article-meta">
                        <time class="date" datetime="${a.dateISO}">📅 ${esc(a.date)}</time>
                        <span class="read-time">⏱️ ${esc(a.readTime)}</span>
                    </div>
                    <h2><a class="card-link" href="${articlePath(a)}">${esc(a.title)}</a></h2>
                    <p class="excerpt">${esc(a.excerpt)}</p>
                    <span class="btn-read-more" aria-hidden="true">Baca Artikel &rarr;</span>
                </div>
            </article>`;
}

function updateListing() {
    const START = '<!-- ARTICLES:START -->';
    const END = '<!-- ARTICLES:END -->';
    const a = listingHtml.indexOf(START);
    const b = listingHtml.indexOf(END);
    if (a === -1 || b === -1 || b < a) fail('artikel/index.html: penanda <!-- ARTICLES:START --> / <!-- ARTICLES:END --> tidak ditemukan');

    const cards = published.map(cardHtml).join('\n');
    const next = listingHtml.slice(0, a + START.length) + '\n' + cards + '\n            ' + listingHtml.slice(b);
    if (next !== listingHtml) fs.writeFileSync(listingPath, next, 'utf8');
}

// ---------------------------------------------------------------- sitemap
function buildSitemap() {
    const latest = published.length ? published[0].dateISO : null;
    const urls = [
        { loc: SITE + '/', priority: '1.0' },
        { loc: SITE + '/galeri', priority: '0.8' },
        { loc: SITE + '/artikel', priority: '0.8', lastmod: latest }
    ].concat(published.map((a) => ({
        loc: articleUrl(a),
        priority: '0.7',
        lastmod: a.dateModifiedISO || a.dateISO
    })));

    const body = urls.map((u) => `  <url>
    <loc>${esc(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
    <priority>${u.priority}</priority>
  </url>`).join('\n');

    write(path.join(ROOT, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);
}

// ---------------------------------------------------------------- bersihkan folder hasil generator yang sudah tidak terbit
function cleanStale() {
    const dir = path.join(ROOT, 'artikel');
    const keep = new Set(published.map((a) => a.slug));
    fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
        if (!entry.isDirectory() || keep.has(entry.name)) return;
        const idx = path.join(dir, entry.name, 'index.html');
        if (fs.existsSync(idx) && fs.readFileSync(idx, 'utf8').includes(GENERATED_MARK)) {
            fs.rmSync(path.join(dir, entry.name), { recursive: true, force: true });
            console.log('  dihapus (tidak terbit lagi): artikel/' + entry.name + '/');
        }
    });
}

// ---------------------------------------------------------------- jalankan
cleanStale();
published.forEach((a) => {
    write(path.join(ROOT, 'artikel', a.slug, 'index.html'), articlePage(a));
    console.log('  dibuat: artikel/' + a.slug + '/index.html');
});
updateListing();
buildSitemap();

const drafts = articlesData.filter((a) => a.draft).length;
console.log(`\nSelesai: ${published.length} artikel terbit, ${drafts} draft dilewati. Daftar artikel dan sitemap.xml diperbarui.`);
