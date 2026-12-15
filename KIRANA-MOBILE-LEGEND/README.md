# KIRANA MOBILE LEGEND (`v1.0.0`)

Aplikasi web ensiklopedia, strategi, kalkulator build, kamus istilah MLBB, dan game edukasi offline-first (`PWA` + `IndexedDB`).

- **Pembuat:** KIRANA CANTIK
- **Versi:** `1.0.0`
- **Pembaruan Terakhir:** `2026-12-16`

## Struktur Folder
- `index.html` — Antarmuka utama & navigasi rute
- `sw.js` — Service Worker untuk caching aset offline
- `assets/css/style.css` — Gaya antarmuka, tema gelap/terang, dan skala font
- `assets/data/*.json` — Data awal fondasi, hero, item/build/emblem/spell/map, tier list/counter/strategi, informasi game/kamus, dan bank soal kuis
- `assets/js/app.js` — Router & pengatur inisialisasi aplikasi
- `assets/js/modules/*.js` — Modul database IndexedDB, perlengkapan/kalkulator build, strategi/tier list, informasi game/kamus, fitur personal/kuis, akun/preferensi/backup, dan admin panel

## Cara Menjalankan & Posting ke GitHub
1. Jalankan server statis lokal (misalnya `npx serve` atau `python3 -m http.server 8080`) di folder `KIRANA-MOBILE-LEGEND`.
2. Inisialisasi repositori Git & dorong ke GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: KIRANA MOBILE LEGEND v1.0.0"
   git branch -M main
   git remote add origin <URL_REPO_GITHUB_KAMU>
   git push -u origin main
   ```
