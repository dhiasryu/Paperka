/* ==========================================================================
   GALERI PAPERKA - album per kegiatan + lightbox
   Data ada di galeri-data.js (galleryAlbums).
   Lightbox: tombol sebelumnya/berikutnya, geser (swipe), panah keyboard,
   Esc untuk menutup, fokus terkunci di dalam dialog, dan fokus kembali
   ke foto yang dibuka saat ditutup.
   ========================================================================== */

(function () {
    'use strict';

    const albums = (typeof galleryAlbums !== 'undefined' ? galleryAlbums : [])
        .filter(a => !a.draft && Array.isArray(a.photos) && a.photos.length > 0);

    const $ = (sel) => document.querySelector(sel);
    const listEl = $('#album-list');
    const viewEl = $('#album-view');
    const gridEl = $('#photo-grid');
    const titleEl = $('#album-title');
    const descEl = $('#album-desc');
    const backBtn = $('#album-back');

    const lb = $('#lightbox');
    const lbStage = $('#lb-stage');
    const lbImg = $('#lb-img');
    const lbCap = $('#lb-caption');
    const lbCount = $('#lb-counter');
    const btnPrev = $('#lb-prev');
    const btnNext = $('#lb-next');
    const btnClose = $('#lb-close');

    if (!listEl || !viewEl || !lb) return;

    const esc = (s) => String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

    const single = albums.length === 1;   // satu album saja: langsung dibuka
    let currentAlbum = null;
    let index = 0;
    let lastTrigger = null;

    // ----------------------------------------------------------------------
    // Daftar album
    // ----------------------------------------------------------------------
    function renderList() {
        if (albums.length === 0) {
            listEl.innerHTML = '<p class="gallery-empty">Album foto akan segera hadir.</p>';
            return;
        }
        listEl.innerHTML = albums.map(a => {
            const cover = a.photos[0];
            const pos = cover.position ? ` style="object-position:${esc(cover.position)}"` : '';
            const meta = [a.photos.length + ' foto', a.date].filter(Boolean).join(' · ');
            return `
            <a class="album-card hover-target" href="#${encodeURIComponent(a.slug)}" data-slug="${esc(a.slug)}">
                <div class="album-cover">
                    <img src="${esc(cover.thumb || cover.src)}" alt="" width="640" height="480" loading="lazy" decoding="async"${pos}>
                </div>
                <div class="album-info">
                    <h2>${esc(a.title)}</h2>
                    ${a.description ? `<p>${esc(a.description)}</p>` : ''}
                    <span class="album-meta">${esc(meta)}</span>
                </div>
            </a>`;
        }).join('');
    }

    // ----------------------------------------------------------------------
    // Isi album
    // ----------------------------------------------------------------------
    function showAlbum(album, moveFocus) {
        currentAlbum = album;
        titleEl.textContent = album.title;
        descEl.textContent = [album.description, album.date].filter(Boolean).join(' · ');
        descEl.hidden = !descEl.textContent;
        backBtn.hidden = single;

        gridEl.innerHTML = album.photos.map((p, i) => {
            const pos = p.position ? ` style="object-position:${esc(p.position)}"` : '';
            const label = p.caption ? `Buka foto: ${p.caption}` : `Buka foto ${i + 1}`;
            return `
            <button type="button" class="photo-item hover-target" data-index="${i}" aria-label="${esc(label)}">
                <img src="${esc(p.thumb || p.src)}" alt="${esc(p.alt || p.caption || '')}" width="640" height="480" loading="lazy" decoding="async"${pos}>
                ${p.caption ? `<span class="photo-caption">${esc(p.caption)}</span>` : ''}
            </button>`;
        }).join('');

        listEl.hidden = true;
        viewEl.hidden = false;
        document.title = `${album.title} - Galeri Kegiatan Paperka`;

        if (moveFocus) {
            window.scrollTo({ top: 0 });
            titleEl.focus({ preventScroll: true });
        }
    }

    function showList(restoreSlug) {
        currentAlbum = null;
        viewEl.hidden = true;
        listEl.hidden = false;
        document.title = 'Galeri Kegiatan Paperka Kandangan';

        if (restoreSlug) {
            const card = listEl.querySelector(`[data-slug="${CSS.escape(restoreSlug)}"]`);
            if (card) card.focus({ preventScroll: false });
        }
    }

    function route(moveFocus) {
        const slug = decodeURIComponent(location.hash.slice(1));
        const album = albums.find(a => a.slug === slug) || (single ? albums[0] : null);
        if (album) {
            showAlbum(album, moveFocus);
        } else {
            showList(moveFocus ? (currentAlbum && currentAlbum.slug) : null);
        }
    }

    backBtn.addEventListener('click', () => {
        const slug = currentAlbum && currentAlbum.slug;
        history.pushState(null, '', location.pathname);
        currentAlbum = null;
        showList(slug);
        window.scrollTo({ top: 0 });
    });

    window.addEventListener('hashchange', () => route(true));
    window.addEventListener('popstate', () => route(true));

    // ----------------------------------------------------------------------
    // Lightbox
    // ----------------------------------------------------------------------
    function photos() { return currentAlbum ? currentAlbum.photos : []; }

    function preload(i) {
        const list = photos();
        if (!list.length) return;
        const p = list[(i + list.length) % list.length];
        const img = new Image();
        img.src = p.src;
    }

    function render() {
        const list = photos();
        const p = list[index];
        if (!p) return;

        lbImg.classList.add('is-loading');
        lbImg.style.transform = '';
        lbImg.onload = lbImg.onerror = () => lbImg.classList.remove('is-loading');
        lbImg.src = p.src;
        lbImg.alt = p.alt || p.caption || '';
        lbCap.textContent = p.caption || '';
        lbCount.textContent = `${index + 1} / ${list.length}`;

        const multi = list.length > 1;
        btnPrev.hidden = !multi;
        btnNext.hidden = !multi;
        lbCount.hidden = !multi;

        if (multi) {
            preload(index + 1);
            preload(index - 1);
        }
    }

    function go(step) {
        const n = photos().length;
        if (n < 2) return;
        index = (index + step + n) % n;
        render();
    }

    function openLightbox(i, trigger) {
        index = i;
        lastTrigger = trigger || null;
        render();
        lb.classList.add('active');
        if (window.Paperka) window.Paperka.lockScroll();
        btnClose.focus();
    }

    function closeLightbox() {
        lb.classList.remove('active');
        if (window.Paperka) window.Paperka.unlockScroll();
        if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus();
    }

    const isOpen = () => lb.classList.contains('active');

    gridEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.photo-item');
        if (!btn) return;
        openLightbox(parseInt(btn.dataset.index, 10) || 0, btn);
    });

    btnClose.addEventListener('click', closeLightbox);
    btnPrev.addEventListener('click', () => go(-1));
    btnNext.addEventListener('click', () => go(1));

    lb.addEventListener('click', (e) => {
        if (e.target === lb) closeLightbox();   // klik area gelap di luar foto
    });

    document.addEventListener('keydown', (e) => {
        if (!isOpen()) return;

        if (e.key === 'Escape') {
            e.preventDefault();
            closeLightbox();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            go(-1);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            go(1);
        } else if (e.key === 'Tab') {
            // Kunci fokus di dalam dialog
            const focusables = [btnClose, btnPrev, btnNext].filter(b => !b.hidden);
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            } else if (!focusables.includes(document.activeElement)) {
                e.preventDefault();
                first.focus();
            }
        }
    });

    // ----------------------------------------------------------------------
    // Geser (swipe) dengan pointer events: jari di HP, mouse di desktop
    // ----------------------------------------------------------------------
    let startX = 0, startY = 0, dx = 0, dragging = false, decided = false;
    const THRESHOLD = 60;   // px minimal untuk dianggap geser

    lbStage.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (photos().length < 2) return;
        dragging = true;
        decided = false;
        startX = e.clientX;
        startY = e.clientY;
        dx = 0;
    });

    lbStage.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const mx = e.clientX - startX;
        const my = e.clientY - startY;

        if (!decided && (Math.abs(mx) > 8 || Math.abs(my) > 8)) {
            decided = true;
            if (Math.abs(my) > Math.abs(mx)) {   // gerakan vertikal: bukan geser foto
                dragging = false;
                return;
            }
            lbImg.classList.add('is-dragging');
            try { lbStage.setPointerCapture(e.pointerId); } catch (err) { /* abaikan */ }
        }

        if (dragging && decided) {
            dx = mx;
            lbImg.style.transform = `translate3d(${dx * 0.85}px, 0, 0)`;
        }
    });

    function endDrag() {
        if (!dragging && !lbImg.classList.contains('is-dragging')) return;
        const moved = dx;
        dragging = false;
        decided = false;
        dx = 0;
        lbImg.classList.remove('is-dragging');
        lbImg.style.transform = '';
        if (Math.abs(moved) > THRESHOLD) go(moved < 0 ? 1 : -1);
    }

    lbStage.addEventListener('pointerup', endDrag);
    lbStage.addEventListener('pointercancel', endDrag);

    // ----------------------------------------------------------------------
    // Mulai
    // ----------------------------------------------------------------------
    renderList();
    route(false);
})();
