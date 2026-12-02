/* ==========================================================================
   HALAMAN DAFTAR ARTIKEL - filter kategori, pencarian, dan paginasi
   Kartu artikel dibuat statis oleh tools/build-articles.js (bisa dibaca Google),
   skrip ini hanya menyaring dan membagi halaman kartu yang sudah ada.
   Isi artikel ada di halaman sendiri: /artikel/<slug>/
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    'use strict';

    const itemsPerPage = 6;
    let currentPage = 1;
    let currentCategory = 'all';
    let searchQuery = '';

    const articleCards = Array.from(document.querySelectorAll('.article-card'));
    const paginationContainer = document.getElementById('pagination');
    const statusEl = document.getElementById('article-status');
    const emptyEl = document.getElementById('no-results');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ----------------------------------------------------------------------
    // Tautan lama berbentuk /artikel#artikel-1 diarahkan ke halaman artikel baru
    // ----------------------------------------------------------------------
    const legacy = window.location.hash.match(/^#artikel-(\d+)$/);
    if (legacy) {
        const target = articleCards.find(card => card.getAttribute('data-id') === legacy[1]);
        const link = target && target.querySelector('a.card-link');
        if (link) {
            window.location.replace(link.getAttribute('href'));
            return;
        }
    }

    function getFilteredCards() {
        return articleCards.filter(card => {
            const cardCategory = card.getAttribute('data-category');
            const titleText = (card.querySelector('h2, h3')?.textContent || '').toLowerCase();
            const excerptText = (card.querySelector('.excerpt')?.textContent || '').toLowerCase();

            const matchesCategory = (currentCategory === 'all' || cardCategory === currentCategory);
            const matchesSearch = titleText.includes(searchQuery) || excerptText.includes(searchQuery);

            return matchesCategory && matchesSearch;
        });
    }

    function renderArticles() {
        // Urutan kartu sudah terurut terbaru -> terlama oleh generator
        const filteredCards = getFilteredCards();
        const totalPages = Math.ceil(filteredCards.length / itemsPerPage) || 1;

        if (currentPage > totalPages) currentPage = totalPages;

        const startIndex = (currentPage - 1) * itemsPerPage;
        const visibleCards = filteredCards.slice(startIndex, startIndex + itemsPerPage);

        // Kartu pertama pada tampilan awal (tanpa filter/pencarian) tampil sebagai artikel utama
        const useFeatured = currentCategory === 'all' && !searchQuery && currentPage === 1;

        articleCards.forEach(card => {
            card.hidden = true;
            card.classList.remove('featured', 'fade-in');
        });

        visibleCards.forEach((card, i) => {
            card.hidden = false;
            card.classList.toggle('featured', useFeatured && i === 0);

            if (!reduceMotion) {
                void card.offsetWidth; // reflow agar animasi fade-in terpicu ulang
                card.classList.add('fade-in');
            }
        });

        if (emptyEl) emptyEl.hidden = filteredCards.length > 0;
        if (statusEl) {
            statusEl.textContent = filteredCards.length
                ? `${filteredCards.length} artikel ditampilkan`
                : 'Tidak ada artikel yang cocok';
        }

        renderPaginationControls(totalPages);
    }

    function makePageButton(label, ariaLabel, onClick, opts = {}) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'page-btn hover-target' + (opts.active ? ' active' : '');
        btn.textContent = label;
        btn.setAttribute('aria-label', ariaLabel);
        if (opts.active) btn.setAttribute('aria-current', 'page');
        if (opts.disabled) btn.disabled = true;
        btn.addEventListener('click', onClick);
        return btn;
    }

    function renderPaginationControls(totalPages) {
        if (!paginationContainer) return;
        paginationContainer.innerHTML = '';

        if (totalPages <= 1) return;

        paginationContainer.appendChild(makePageButton('← Prev', 'Halaman sebelumnya', () => {
            if (currentPage > 1) {
                currentPage--;
                scrollToArticles(renderArticles);
            }
        }, { disabled: currentPage === 1 }));

        for (let i = 1; i <= totalPages; i++) {
            paginationContainer.appendChild(makePageButton(String(i), `Halaman ${i}`, () => {
                currentPage = i;
                scrollToArticles(renderArticles);
            }, { active: i === currentPage }));
        }

        paginationContainer.appendChild(makePageButton('Next →', 'Halaman berikutnya', () => {
            if (currentPage < totalPages) {
                currentPage++;
                scrollToArticles(renderArticles);
            }
        }, { disabled: currentPage === totalPages }));
    }

    function scrollToArticles(onComplete) {
        const target = document.querySelector('.article-hero');
        if (!target || reduceMotion) {
            if (onComplete) onComplete();
            return;
        }

        // 1. Lepaskan fokus dari tombol paginasi yang baru diklik agar tidak memicu reset scroll browser
        if (document.activeElement) {
            document.activeElement.blur();
        }

        // 2. Hitung posisi tujuan (dikurangi tinggi navbar agar header tidak tertutup menu)
        const navbar = document.querySelector('.navbar');
        const navbarHeight = navbar ? navbar.offsetHeight : 0;
        const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - navbarHeight;

        const startPosition = window.pageYOffset;
        const distance = targetPosition - startPosition;
        const duration = 500; // ms
        let startTime = null;

        // 3. Animasi gulir dengan easing ease-out
        function animationStep(currentTime) {
            if (!startTime) startTime = currentTime;
            const progress = Math.min((currentTime - startTime) / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 3);

            window.scrollTo(0, startPosition + (distance * ease));

            if (progress < 1) {
                requestAnimationFrame(animationStep);
            } else if (onComplete) {
                onComplete();
            }
        }

        requestAnimationFrame(animationStep);
    }

    // ----------------------------------------------------------------------
    // Filter kategori & pencarian
    // ----------------------------------------------------------------------
    const searchInput = document.getElementById('search-input');
    const filterBtns = document.querySelectorAll('.filter-btn');

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-pressed', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');
            currentCategory = btn.getAttribute('data-category');
            currentPage = 1;
            renderArticles();
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.toLowerCase().trim();
            currentPage = 1;
            renderArticles();
        });
    }

    renderArticles();
});
