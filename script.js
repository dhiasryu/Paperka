/* ==========================================================================
   PAPERKA - SCRIPT INTI (dipakai semua halaman)
   Kursor kustom, menu mobile, reveal saat scroll, tema gelap/terang,
   tombol ke atas, toast, dan tombol salin tautan.
   Logika khusus halaman ada di scriptartikel.js dan galeri.js
   ========================================================================== */

(function () {
    'use strict';

    const root = document.documentElement;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Penyimpanan aman: tidak melempar error saat storage diblokir (mode privat, dsb.)
    const store = {
        get(key) {
            try { return localStorage.getItem(key); } catch (e) { return null; }
        },
        set(key, value) {
            try { localStorage.setItem(key, value); } catch (e) { /* abaikan */ }
        }
    };

    // Kunci / buka scroll halaman (dipakai menu mobile dan lightbox)
    function lockScroll() {
        root.classList.add('no-scroll');
        document.body.classList.add('no-scroll');
    }
    function unlockScroll() {
        root.classList.remove('no-scroll');
        document.body.classList.remove('no-scroll');
    }

    // Toast sederhana
    function showToast(message) {
        let toast = document.getElementById('paperka-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'paperka-toast';
            toast.className = 'toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(toast._timeout);
        toast._timeout = setTimeout(() => toast.classList.remove('show'), 2500);
    }

    // API kecil untuk skrip halaman lain
    window.Paperka = { lockScroll, unlockScroll, showToast, store };

    document.addEventListener('DOMContentLoaded', () => {

        // ======================================================================
        // 1. KURSOR KUSTOM (hanya untuk mouse/trackpad, dan bila tidak reduced-motion)
        // ======================================================================
        const cursor = document.querySelector('.custom-cursor');
        const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

        if (cursor && finePointer && !reduceMotion) {
            root.classList.add('has-cursor');

            let x = 0, y = 0, queued = false;
            const interactive = 'a, button, input, summary, [role="button"], .hover-target';

            const paint = () => {
                queued = false;
                // transform = dikomposit GPU, tidak memicu layout seperti left/top
                cursor.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
            };

            document.addEventListener('mousemove', (e) => {
                x = e.clientX;
                y = e.clientY;
                cursor.classList.add('visible');
                if (!queued) {
                    queued = true;
                    requestAnimationFrame(paint);
                }
            }, { passive: true });

            document.addEventListener('mouseleave', () => cursor.classList.remove('visible'));

            // Delegasi event: elemen yang dibuat dinamis (paginasi, album) otomatis ikut
            document.addEventListener('mouseover', (e) => {
                cursor.classList.toggle('expand', !!e.target.closest(interactive));
            }, { passive: true });
        }

        // ======================================================================
        // 2. MENU MOBILE (drawer, overlay, scroll lock, keyboard)
        // ======================================================================
        const menuToggle = document.querySelector('#mobile-menu');
        const navMenu = document.querySelector('.nav-menu');
        const menuOverlay = document.querySelector('#menuOverlay');

        function setMenu(open) {
            if (!menuToggle || !navMenu) return;
            menuToggle.classList.toggle('active', open);
            navMenu.classList.toggle('active', open);
            if (menuOverlay) menuOverlay.classList.toggle('active', open);
            menuToggle.setAttribute('aria-expanded', String(open));
            menuToggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
            open ? lockScroll() : unlockScroll();
        }

        if (menuToggle && navMenu) {
            menuToggle.addEventListener('click', () => setMenu(!navMenu.classList.contains('active')));
            if (menuOverlay) menuOverlay.addEventListener('click', () => setMenu(false));
            navMenu.querySelectorAll('.nav-links').forEach(link => link.addEventListener('click', () => setMenu(false)));

            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && navMenu.classList.contains('active')) {
                    setMenu(false);
                    menuToggle.focus();
                }
            });
        }

        // ======================================================================
        // 3. ANIMASI REVEAL SAAT SCROLL
        // ======================================================================
        const revealEls = document.querySelectorAll('.hidden');
        if ('IntersectionObserver' in window && !reduceMotion) {
            const observer = new IntersectionObserver((entries, obs) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('show');
                        obs.unobserve(entry.target); // cukup sekali
                    }
                });
            }, { threshold: 0.1 });
            revealEls.forEach(el => observer.observe(el));
        } else {
            revealEls.forEach(el => el.classList.add('show'));
        }

        // ======================================================================
        // 4. TEMA GELAP / TERANG
        //    (tema awal sudah dipasang oleh skrip kecil di <head> agar tidak berkedip)
        // ======================================================================
        const themeToggleBtn = document.querySelector('#themeToggle');
        const themeIcon = document.querySelector('.theme-icon');
        const themeText = document.querySelector('.theme-text');
        const themeColorMeta = document.querySelector('meta[name="theme-color"]');

        function syncThemeUI() {
            const dark = root.getAttribute('data-theme') === 'dark';
            if (themeIcon) themeIcon.textContent = dark ? '☀️' : '🌙';
            if (themeText) themeText.textContent = dark ? 'Light' : 'Dark';
            if (themeToggleBtn) {
                themeToggleBtn.setAttribute('aria-label', dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
            }
            if (themeColorMeta) themeColorMeta.setAttribute('content', dark ? '#111312' : '#61816c');
        }

        function applyTheme(theme) {
            if (theme === 'dark') {
                root.setAttribute('data-theme', 'dark');
            } else {
                root.removeAttribute('data-theme');
            }
            store.set('paperka-theme', theme);
            syncThemeUI();
        }

        syncThemeUI();

        if (themeToggleBtn) {
            themeToggleBtn.addEventListener('click', () => {
                const isDark = root.getAttribute('data-theme') === 'dark';

                if (themeIcon && !reduceMotion) {
                    themeIcon.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
                    themeIcon.style.transform = 'rotate(360deg) scale(1.4)';
                    setTimeout(() => { themeIcon.style.transform = 'rotate(0deg) scale(1)'; }, 400);
                }

                applyTheme(isDark ? 'light' : 'dark');
            });
        }

        // ======================================================================
        // 5. TOMBOL KE ATAS
        // ======================================================================
        const backToTopBtn = document.querySelector('#backToTop');

        if (backToTopBtn) {
            let ticking = false;
            window.addEventListener('scroll', () => {
                if (ticking) return;
                ticking = true;
                requestAnimationFrame(() => {
                    backToTopBtn.classList.toggle('show', window.scrollY > 300);
                    ticking = false;
                });
            }, { passive: true });

            backToTopBtn.addEventListener('click', () => {
                window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
            });
        }

        // ======================================================================
        // 6. TOMBOL SALIN TAUTAN  (<button data-copy-url="...">)
        // ======================================================================
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-copy-url]');
            if (!btn) return;

            const url = btn.getAttribute('data-copy-url');
            const done = () => showToast('Link disalin!');
            const fail = () => showToast('Gagal menyalin link');

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(url).then(done).catch(fail);
            } else {
                fail();
            }
        });
    });
})();
