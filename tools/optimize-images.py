#!/usr/bin/env python3
"""
Pengecil foto otomatis untuk Paperka (butuh Pillow).

Dijalankan dari folder utama repo:   python3 tools/optimize-images.py

Untuk setiap foto di asset/uploads/ (hasil unggahan lewat CMS):
  1. JPG/JPEG/PNG diubah menjadi WebP (kualitas 80), sisi terpanjang maks 1920 px,
     orientasi EXIF diperbaiki, lalu berkas aslinya dihapus.
  2. WebP yang terlalu besar (lebih dari 1920 px) dikecilkan.
  3. Dibuatkan thumbnail 720 px di asset/thumbs/<nama>.webp (dipakai kartu galeri).
  4. Rujukan ke foto lama (.jpg/.png) di content/**/*.json diganti ke .webp.

Aman dijalankan berulang kali: foto yang sudah beres tidak disentuh.
"""

import json
import os
import re
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
UPLOADS = ROOT / "asset" / "uploads"
THUMBS = ROOT / "asset" / "thumbs"
CONTENT = ROOT / "content"

MAX_SIDE = 1920
THUMB_SIDE = 720
QUALITY = 80
THUMB_QUALITY = 72
CONVERT_EXT = {".jpg", ".jpeg", ".png"}
IMAGE_EXT = CONVERT_EXT | {".webp"}

Image.MAX_IMAGE_PIXELS = 120_000_000  # tolak gambar "bom dekompresi"


def log(msg):
    print(msg, flush=True)


def fit(img, side):
    w, h = img.size
    longest = max(w, h)
    if longest <= side:
        return img
    scale = side / longest
    return img.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)


def save_webp(img, dest, quality):
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGBA" if "transparency" in img.info or img.mode in ("LA", "PA") else "RGB")
    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest, "WEBP", quality=quality, method=6)


def unique_target(path):
    if not path.exists():
        return path
    n = 2
    while True:
        candidate = path.with_name(f"{path.stem}-{n}{path.suffix}")
        if not candidate.exists():
            return candidate
        n += 1


def main():
    if not UPLOADS.exists():
        log("Folder asset/uploads belum ada, tidak ada yang diproses.")
        return 0

    renames = {}  # "/asset/uploads/foto.jpg" -> "/asset/uploads/foto.webp"
    converted = resized = thumbs = 0
    failed = []

    for src in sorted(p for p in UPLOADS.rglob("*") if p.is_file() and p.suffix.lower() in IMAGE_EXT):
        rel = "/" + src.relative_to(ROOT).as_posix()
        try:
            with Image.open(src) as opened:
                img = ImageOps.exif_transpose(opened)
                img.load()

            if src.suffix.lower() in CONVERT_EXT:
                dest = unique_target(src.with_suffix(".webp"))
                save_webp(fit(img, MAX_SIDE), dest, QUALITY)
                src.unlink()
                renames[rel] = "/" + dest.relative_to(ROOT).as_posix()
                converted += 1
                log(f"  WebP: {rel} -> {renames[rel]} ({dest.stat().st_size // 1024} KB)")
                final, final_img = dest, fit(img, MAX_SIDE)
            else:
                final, final_img = src, img
                if max(img.size) > MAX_SIDE:
                    final_img = fit(img, MAX_SIDE)
                    save_webp(final_img, src, QUALITY)
                    resized += 1
                    log(f"  dikecilkan: {rel} ({src.stat().st_size // 1024} KB)")

            thumb = THUMBS / (final.stem + ".webp")
            if not thumb.exists() or thumb.stat().st_mtime < final.stat().st_mtime:
                save_webp(fit(final_img, THUMB_SIDE), thumb, THUMB_QUALITY)
                thumbs += 1
        except Exception as exc:  # satu foto rusak tidak boleh menghentikan yang lain
            failed.append(rel)
            print(f"::warning::Foto {rel} tidak bisa diproses: {exc}" if os.environ.get("GITHUB_ACTIONS")
                  else f"  [LEWATI] {rel}: {exc}", file=sys.stderr)

    # Rujukan yang menunjuk ke foto lama (termasuk yang disimpan CMS setelah foto dikonversi)
    ref_re = re.compile(r"/asset/uploads/[^\"\\]+?\.(?:jpe?g|png)", re.IGNORECASE)
    changed_files = 0

    def fix(match):
        old = match.group(0)
        if old in renames:
            return renames[old]
        if not (ROOT / old.lstrip("/")).exists():
            alt = re.sub(r"\.(?:jpe?g|png)$", ".webp", old, flags=re.IGNORECASE)
            if (ROOT / alt.lstrip("/")).exists():
                return alt
        return old

    if CONTENT.exists():
        for jf in sorted(CONTENT.rglob("*.json")):
            text = jf.read_text(encoding="utf-8")
            new = ref_re.sub(fix, text)
            if new != text:
                json.loads(new)  # pastikan hasilnya tetap JSON valid
                jf.write_text(new, encoding="utf-8")
                changed_files += 1
                log(f"  rujukan diperbarui: {jf.relative_to(ROOT).as_posix()}")

    log(f"\nSelesai: {converted} dikonversi, {resized} dikecilkan, {thumbs} thumbnail dibuat, "
        f"{changed_files} berkas konten diperbarui, {len(failed)} dilewati.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
