#!/usr/bin/env node
/* ==========================================================================
   GENERATOR KONTEN PAPERKA  (tanpa dependensi, cukup Node.js)

   Dijalankan dari folder utama repo:
       node tools/build.js

   Sumber konten (diedit lewat CMS, bukan oleh tangan):
       content/artikel/<slug>.json    satu berkas per artikel
       content/galeri/<slug>.json     satu berkas per album

   Yang dihasilkan:
     1. /artikel/<slug>/index.html   satu halaman per artikel (URL sendiri,
                                      bisa diindeks Google, gambar bagikan sendiri)
     2. kartu artikel di /artikel/index.html (di antara penanda ARTICLES:START/END)
     3. /galeri-data.js              daftar album untuk halaman galeri
     4. /sitemap.xml                 semua halaman + artikel terbit

   Artikel/album dengan  "draft": true  dilewati. Folder artikel hasil generator
   yang sudah tidak terbit akan dihapus otomatis (hanya yang diberi penanda).
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://paperka.my.id';
const GENERATED_MARK = '<!-- Dihasilkan otomatis oleh tools/build.js - jangan diedit manual; ubah artikel lewat CMS (content/artikel) -->';
const GENERATED_MARK_PREFIX = '<!-- Dihasilkan otomatis oleh tools/';

const CATEGORY_LABELS = {
    kegiatan: 'Kegiatan',
    opini: 'Gagasan',
    desa: 'Potensi Desa'
};

// Tautan lama berbentuk /artikel#artikel-N tetap diarahkan ke artikel yang sama
const LEGACY_IDS = {
    'peran-paperka-membangun-masyarakat-padukuhan-kandangan': 1,
    'kenapa-prabowo-adalah-monokotil': 2,
    'firefly-my-wife': 3,
    'bencana-hujan-waifuuuu': 4
};

const DEFAULT_CARD_IMAGE = '/asset/icon-512.webp';
const DEFAULT_OG_IMAGE = '/asset/og-image.jpg';
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// ---------------------------------------------------------------- utilitas
const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// JSON untuk <script type="application/ld+json"> (aman terhadap "</script>")
const jsonLd = (obj) => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');

const stripTags = (html) => String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const absUrl = (p) => (/^https?:\/\//.test(p) ? p : SITE + (p.startsWith('/') ? p : '/' + p)).replace(/ /g, '%20');

const errors = [];
function problem(msg) {
    errors.push(msg);
    // Format anotasi GitHub Actions: muncul langsung di halaman hasil workflow
    console.error(process.env.GITHUB_ACTIONS ? '::error::' + msg : '[MASALAH] ' + msg);
}

function write(file, content) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, 'utf8');
}

function fileExists(publicPath) {
    return !/^https?:\/\//.test(publicPath) && fs.existsSync(path.join(ROOT, publicPath.replace(/^\//, '')));
}

// "2026-08-26" -> { iso: "2026-08-26", long: "26 Agustus 2026", monthYear: "Agustus 2026" }
function parseDate(value) {
    const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const check = new Date(Date.UTC(y, mo - 1, d));
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null;
    return {
        iso: `${m[1]}-${m[2]}-${m[3]}`,
        long: `${d} ${MONTHS[mo - 1]} ${y}`,
        monthYear: `${MONTHS[mo - 1]} ${y}`
    };
}

function slugFromFile(file) {
    return path.basename(file, '.json')
        .toLowerCase()
        .normalize('NFKD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function readContentDir(subdir) {
    const dir = path.join(ROOT, 'content', subdir);
    if (!fs.existsSync(dir)) return [];
    const items = [];
    const seen = new Set();
    fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().forEach((file) => {
        const rel = `content/${subdir}/${file}`;
        let data;
        try {
            data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        } catch (e) {
            problem(`${rel}: bukan JSON yang valid (${e.message})`);
            return;
        }
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
            problem(`${rel}: isi berkas harus berupa satu objek JSON`);
            return;
        }
        const slug = slugFromFile(file);
        if (!slug) {
            problem(`${rel}: nama berkas tidak bisa dijadikan alamat halaman`);
            return;
        }
        if (seen.has(slug)) {
            problem(`${rel}: alamat "${slug}" bentrok dengan berkas lain`);
            return;
        }
        seen.add(slug);
        items.push({ rel, slug, data });
    });
    return items;
}

// ---------------------------------------------------------------- Markdown -> HTML (subset yang dihasilkan editor CMS)
const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const isBlockStart = (line) =>
    /^#{1,6}\s/.test(line) || /^\s*>/.test(line) || LIST_RE.test(line) ||
    /^\s*([-*_])(\s*\1){2,}\s*$/.test(line) || /^\s*```/.test(line);

function safeUrl(url) {
    const u = String(url).trim();
    if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return /^(https?:|mailto:|tel:)/i.test(u);
    return !/\s/.test(u);
}

function inline(src) {
    const stash = [];
    const hold = (html) => '\u0000' + (stash.push(html) - 1) + '\u0000';
    let s = String(src).replace(/\u0000/g, '');

    s = s.replace(/`([^`]+)`/g, (_, c) => hold(`<code>${esc(c)}</code>`));
    s = s.replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, (_, c) => hold(esc(c)));
    s = s.replace(/(?: {2,}|\\)\n/g, () => hold('<br>\n'));

    s = s.replace(/!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/g, (_, alt, url) =>
        safeUrl(url)
            ? hold(`<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" decoding="async">`)
            : esc(alt));

    s = s.replace(/\[([^\]]+)\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/g, (_, text, url) => {
        if (!safeUrl(url)) return esc(text);
        const external = /^https?:\/\//i.test(url) && !url.toLowerCase().startsWith(SITE);
        const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
        return hold(`<a href="${esc(url)}"${attrs}>${inline(text)}</a>`);
    });

    s = esc(s);
    s = s.replace(/\*\*\*(?=\S)(.+?)(?<=\S)\*\*\*/g, '<strong><em>$1</em></strong>');
    s = s.replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*(?=\S)(.+?)(?<=\S)\*/g, '<em>$1</em>');
    s = s.replace(/(^|[\s(])__(?=\S)(.+?)(?<=\S)__(?=[\s).,;:!?]|$)/g, '$1<strong>$2</strong>');
    s = s.replace(/(^|[\s(])_(?=\S)(.+?)(?<=\S)_(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
    s = s.replace(/~~(?=\S)(.+?)(?<=\S)~~/g, '<del>$1</del>');

    return s.replace(/\u0000(\d+)\u0000/g, (_, n) => stash[Number(n)]);
}

function parseList(lines, i, indent) {
    const first = lines[i].match(LIST_RE);
    const ordered = /\d/.test(first[2]);
    const items = [];

    while (i < lines.length) {
        const m = lines[i].match(LIST_RE);
        if (!m) break;
        const ind = m[1].length;
        if (ind < indent) break;
        if (ind > indent) {
            if (!items.length) break;
            const nested = parseList(lines, i, ind);
            items[items.length - 1].children += nested.html;
            i = nested.next;
            continue;
        }
        if (/\d/.test(m[2]) !== ordered) break;

        const item = { text: m[3], children: '' };
        items.push(item);
        i++;
        while (i < lines.length && lines[i].trim() && !LIST_RE.test(lines[i]) && /^\s+/.test(lines[i])) {
            item.text += ' ' + lines[i].trim();
            i++;
        }
        let j = i;
        while (j < lines.length && !lines[j].trim()) j++;
        if (j > i && j < lines.length && LIST_RE.test(lines[j])) i = j;
    }

    const tag = ordered ? 'ol' : 'ul';
    const html = `<${tag}>` + items.map((it) => `<li>${inline(it.text)}${it.children}</li>`).join('') + `</${tag}>`;
    return { html, next: i };
}

function renderMarkdown(src) {
    const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];
        if (!line.trim()) { i++; continue; }

        if (/^\s*```/.test(line)) {
            const code = [];
            i++;
            while (i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i++]);
            i++;
            out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
            continue;
        }

        let m = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
        if (m) {
            // <h1> hanya untuk judul artikel; judul di dalam isi mulai dari <h2>
            const level = Math.max(2, m[1].length);
            out.push(`<h${level}>${inline(m[2])}</h${level}>`);
            i++;
            continue;
        }

        if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push('<hr>'); i++; continue; }

        if (/^\s*>/.test(line)) {
            const quote = [];
            while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ''));
            out.push(`<blockquote>${renderMarkdown(quote.join('\n'))}</blockquote>`);
            continue;
        }

        if (LIST_RE.test(line)) {
            const r = parseList(lines, i, line.match(LIST_RE)[1].length);
            out.push(r.html);
            i = r.next;
            continue;
        }

        const para = [];
        while (i < lines.length && lines[i].trim() && !(para.length && isBlockStart(lines[i]))) para.push(lines[i++]);
        out.push(`<p>${inline(para.join('\n'))}</p>`);
    }

    return out.join('\n');
}

// ---------------------------------------------------------------- artikel: baca & validasi
const published = [];
let draftCount = 0;

readContentDir('artikel').forEach(({ rel, slug, data }) => {
    if (data.draft === true) { draftCount++; return; }

    const date = parseDate(data.date);
    const title = String(data.title || '').trim();
    const bodyMd = String(data.content || '').trim();
    let ok = true;
    const need = (cond, msg) => { if (!cond) { problem(`${rel}: ${msg}`); ok = false; } };

    need(title, 'judul belum diisi');
    need(bodyMd, 'isi artikel belum diisi (atau centang "draft" jika belum siap)');
    need(date, `tanggal "${data.date}" tidak valid (harus berformat TTTT-BB-HH)`);
    need(CATEGORY_LABELS[data.category], `kategori "${data.category}" tidak dikenal (pilihan: ${Object.keys(CATEGORY_LABELS).join(', ')})`);
    if (!ok) return;

    const html = renderMarkdown(bodyMd);
    const words = stripTags(html).split(/\s+/).filter(Boolean).length;
    const firstPara = stripTags((html.match(/<p>[\s\S]*?<\/p>/) || [''])[0]);
    let excerpt = String(data.excerpt || '').trim() || firstPara;
    if (excerpt.length > 180) excerpt = excerpt.slice(0, 177).replace(/\s+\S*$/, '') + '...';

    const image = String(data.image || '').trim();

    published.push({
        id: LEGACY_IDS[slug] || slug,
        slug,
        title,
        category: data.category,
        date: date.long,
        dateISO: date.iso,
        readTime: `${Math.max(1, Math.round(words / 200))} min baca`,
        author: String(data.author || '').trim() || 'Paperka Kandangan',
        image: image || DEFAULT_CARD_IMAGE,
        cover: image || '',
        excerpt,
        description: String(data.description || '').trim(),
        html
    });
});

published.sort((x, y) => y.dateISO.localeCompare(x.dateISO) || x.slug.localeCompare(y.slug));

// ---------------------------------------------------------------- galeri: baca & validasi
const thumbFor = (src) => {
    const name = path.basename(src).replace(/\.[^.]+$/, '') + '.webp';
    const candidate = '/asset/thumbs/' + name;
    return src.startsWith('/asset/uploads/') && fileExists(candidate) ? candidate : src;
};

const albums = [];
readContentDir('galeri').forEach(({ rel, slug, data }) => {
    if (data.draft === true) return;

    const title = String(data.title || '').trim();
    const date = data.date ? parseDate(data.date) : null;
    const rawPhotos = Array.isArray(data.photos) ? data.photos : [];
    let ok = true;
    const need = (cond, msg) => { if (!cond) { problem(`${rel}: ${msg}`); ok = false; } };

    need(title, 'judul album belum diisi');
    need(rawPhotos.length > 0, 'album belum punya foto (atau centang "draft" jika belum siap)');
    need(!data.date || date, `tanggal "${data.date}" tidak valid`);
    if (!ok) return;

    const photos = rawPhotos
        .map((p) => (typeof p === 'string' ? { src: p } : p))
        .filter((p) => p && typeof p.src === 'string' && p.src.trim())
        .map((p, n) => {
            const photo = {
                src: p.src.trim(),
                thumb: p.thumb || thumbFor(p.src.trim()),
                alt: p.alt || (n === 0 && data.alt) || `${title}, foto ${n + 1}`
            };
            if (p.caption) photo.caption = p.caption;
            if (p.position || (n === 0 && data.position)) photo.position = p.position || data.position;
            return photo;
        });

    albums.push({
        slug,
        title,
        description: String(data.description || '').trim(),
        date: date ? date.monthYear : '',
        dateISO: date ? date.iso : '',
        photos
    });
});

albums.sort((x, y) => y.dateISO.localeCompare(x.dateISO) || x.slug.localeCompare(y.slug));

// Hentikan di sini bila ada berkas yang salah; situs lama tetap utuh (tidak ada yang ditulis)
if (errors.length) {
    console.error(`\n[GAGAL] ${errors.length} masalah pada konten. Tidak ada berkas yang diubah.\n`);
    process.exit(1);
}

// ---------------------------------------------------------------- potongan tata letak (diambil dari halaman daftar)
const listingPath = path.join(ROOT, 'artikel', 'index.html');
const listingHtml = fs.readFileSync(listingPath, 'utf8');

function slice(html, startToken, endToken, label) {
    const a = html.indexOf(startToken);
    const b = html.indexOf(endToken, a);
    if (a === -1 || b === -1) {
        console.error(`\n[GAGAL] artikel/index.html: bagian "${label}" tidak ditemukan, generator tidak bisa mengambil tata letak\n`);
        process.exit(1);
    }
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
    const others = published.filter((a) => a.slug !== article.slug);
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
    const ogImage = absUrl(a.cover || DEFAULT_OG_IMAGE);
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
                dateModified: a.dateISO,
                inLanguage: 'id',
                articleSection: label,
                author: { '@type': 'Person', name: a.author },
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
        ? `\n            <img class="article-cover" src="${esc(a.cover)}" alt="${esc(a.title)}" width="800" height="420" decoding="async" fetchpriority="high">`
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
                    <span>✍️ ${esc(a.author)}</span>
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
                ${a.html}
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
            <article class="article-card" data-id="${esc(a.id)}" data-category="${esc(a.category)}">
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
    if (a === -1 || b === -1 || b < a) {
        console.error('\n[GAGAL] artikel/index.html: penanda <!-- ARTICLES:START --> / <!-- ARTICLES:END --> tidak ditemukan\n');
        process.exit(1);
    }

    const cards = published.map(cardHtml).join('\n');
    const next = listingHtml.slice(0, a + START.length) + '\n' + cards + '\n            ' + listingHtml.slice(b);
    if (next !== listingHtml) fs.writeFileSync(listingPath, next, 'utf8');
}

// ---------------------------------------------------------------- galeri-data.js
function buildGalleryData() {
    const list = albums.map(({ dateISO, ...album }) => album);
    const body = JSON.stringify(list, null, 4).replace(/<\//g, '<\\/');
    write(path.join(ROOT, 'galeri-data.js'),
`/* ==========================================================================
   DATA GALERI PAPERKA - DIHASILKAN OTOMATIS oleh tools/build.js
   Jangan diedit manual. Tambah/ubah album lewat CMS (content/galeri/*.json).
   ========================================================================== */

const galleryAlbums = ${body};
`);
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
        lastmod: a.dateISO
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
        if (fs.existsSync(idx) && fs.readFileSync(idx, 'utf8').includes(GENERATED_MARK_PREFIX)) {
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
buildGalleryData();
buildSitemap();

console.log(`\nSelesai: ${published.length} artikel terbit (${draftCount} draft dilewati), ${albums.length} album tampil. Daftar artikel, galeri-data.js, dan sitemap.xml diperbarui.`);
