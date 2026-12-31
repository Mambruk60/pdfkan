<p align="center">
  <img src="public/icon-192.png" width="88" height="88" alt="pdfkan logo">
</p>

<h1 align="center">pdfkan</h1>

<p align="center"><strong>Alat PDF privat yang berjalan sepenuhnya di perangkatmu.</strong><br>
Gabung, pisah, kompres, tanda tangan, kunci, konversi, dan pindai PDF - tanpa unggahan, tanpa akun, tanpa pelacakan.</p>

<p align="center">
  <a href="https://github.com/Mambruk60/pdfkan/releases"><img alt="versi" src="https://img.shields.io/badge/versi-0.1.0-117a42"></a>
  <img alt="platform" src="https://img.shields.io/badge/platform-web%20%2B%20android-b9f1cf">
  <img alt="bahasa" src="https://img.shields.io/badge/bahasa-Indonesia-117a42">
  <img alt="tanpa server" src="https://img.shields.io/badge/tanpa%20server-100%25-b9f1cf">
  <a href="https://github.com/Mambruk60/pdfkan/actions"><img alt="build" src="https://img.shields.io/badge/build-vite%20%2B%20tsc-117a42"></a>
</p>

<p align="center">
  <img src="docs/assets/og-image.png" alt="pdfkan - alat PDF yang tidak pernah menghubungi server" width="820">
</p>

---

## Kenapa pdfkan

Kebanyakan alat PDF di internet adalah situs yang meminta kamu mengunggah dokumen rahasia ke server orang lain. pdfkan kebalikannya: seluruh mesin PDF-nya berjalan di browser atau HP-mu.

- **100% lokal** - berkas diproses di memori perangkat, tidak pernah dikirim.
- **Tanpa akun** - tidak ada pendaftaran, login, atau profil.
- **Tanpa pelacak** - tidak ada analitik, iklan, atau skrip pihak ketiga.
- **Riwayat milikmu** - hasil tersimpan lokal dan bisa dihapus kapan saja.

## Fitur

| Kategori | Alat |
| --- | --- |
| **Edit** | Gabung PDF (pratinjau, putar per berkas) · Pisah PDF (per halaman, per N halaman, per ukuran) · Hapus Halaman · Sisipkan PDF · Putar PDF (per halaman atau semua) · Susun Ulang PDF · Potong PDF · Ubah Ukuran PDF · N-Up (2/4/6/9 per lembar) · Booklet PDF · Nomor Halaman · Header & Footer · Tanda Air · Stempel Gambar · Tanda Tangan (seret & atur posisi, latar putih otomatis dihapus) · Isi Formulir PDF · Bandingkan PDF |
| **Aman** | Kunci PDF (AES-256) · Buka Kunci PDF · Batasi PDF (izin cetak/salin/ubah) · Sensor PDF · Bersihkan PDF (metadata, lampiran, skrip, anotasi) · Metadata |
| **Konversi** | PDF ke Gambar (JPG/PNG, 72-300 DPI, pilih halaman) · Gambar ke PDF (A4/Letter/ikuti gambar, margin, urutkan) · Ekstrak Gambar · PDF ke Teks (OCR lokal Inggris/Indonesia, pilih halaman) · OCR Searchable PDF · PDF ke Word (.docx) · Ekstrak Tabel (CSV) · **Pemindai** (potong tepi dokumen, koreksi perspektif, mode kartu ID rasio ISO ID-1, luruskan & perjelas, OCR searchable dengan skor kepercayaan, simpan ke Pustaka dengan pencarian teks penuh) |
| **Optimasi** | Kompres PDF (kualitas tinggi, standar, paling kecil, atau target 200/500/900 KB & kustom) · Hitam Putih · Mode Gelap PDF · Perbaiki PDF |

Plus: **Ruang Kerja** (viewer dengan zoom, thumbnail, cari teks di PDF, dan overlay teks/gambar/sorotan/kotak), **Buat PDF** dari template (surat, sertifikat, kwitansi), **Pustaka** dokumen lokal (folder, tag, favorit, versi, sampah, pencarian teks penuh), **Batch** (ekstrak teks / kompres / mode gelap untuk banyak PDF sekaligus, hasil ZIP), laporan pemeriksaan berkas di Perbaiki PDF, riwayat hasil dengan unduh ulang dan pencarian teks penuh, cetak PDF langsung dari kartu hasil, pengaturan tema terang/gelap/sistem, batas riwayat dan hapus otomatis, UI berbahasa Indonesia, PWA offline (service worker precache seluruh aset), serta layout Android edge-to-edge dengan pengelolaan safe-area/notch/keyboard dan APK rilis bertanda tangan.

## Tampilan

| Beranda | Gabung PDF | Pengaturan |
| --- | --- | --- |
| ![Beranda](docs/assets/beranda.png) | ![Gabung](docs/assets/gabung.png) | ![Pengaturan](docs/assets/pengaturan.png) |

## Demo & unduhan

- **Landing page:** https://mambruk60.github.io/pdfkan/
- **Versi web / PWA:** https://mambruk60.github.io/pdfkan/app/
- **APK Android:** [GitHub Releases](https://github.com/Mambruk60/pdfkan/releases) - rilis v0.1.0, APK bertanda tangan kunci resmi (`pdfkan-release.apk`, unduh langsung dari menu **Unduh** di landing page).
- **GitHub Pages** aktif dari branch `main`, folder `/docs` (build web di `docs/app` disinkronkan dari `dist` setiap rilis).

## Paket & rilis

| Item | Nilai |
| --- | --- |
| Versi saat ini | `0.1.0` |
| Nama paket | `pdfkan` |
| Distribusi web | PWA (installable, offline cache) |
| Distribusi Android | APK lewat GitHub Releases |
| Android applicationId | `app.pdfkan` |
| Signing Android | keystore lokal PKCS12/RSA-4096 (tidak di repo) via `android/keystore.properties`; APK Signature Scheme v2 |
| Rentang Android | minSdk 26 (Android 8+) sampai API 37 |
| Status | v0.1.0 tersedia di GitHub Releases (APK ditandatangani + pembaruan perbaikan layout mobile); landing page & PWA aktif di GitHub Pages |

## Stack

| Lapisan | Pilihan |
| --- | --- |
| UI | React 18 + TypeScript + Vite |
| Gaya | Tailwind CSS dengan token desain berbasis CSS variable |
| Mesin PDF | [@cantoo/pdf-lib](https://github.com/cantoo-scribe/pdf-lib) (MIT) - tulis, edit, enkripsi |
| Render & teks | [pdf.js](https://mozilla.github.io/pdf.js/) |
| OCR lokal | [tesseract.js](https://github.com/naptha/tesseract.js) (model Inggris + Indonesia di `public/tesseract`) |
| Mesin kedua | [PDFium](https://pdfium.googlesource.com/pdfium/) via `@hyzyla/pdfium` (teks & render cadangan) · [qpdf](https://github.com/qpdf/qpdf) via `@mssio/qpdf-wasm` (`--check`, dekripsi, kompres lossless) · OxiPNG + MozJPEG via `@jsquash/*` · [docx](https://docx.js.org) untuk PDF ke Word |
| ZIP | [fflate](https://github.com/101arrowz/fflate) |
| Penyimpanan lokal | IndexedDB via [idb](https://github.com/jakearchibald/idb) |
| Ikon | [lucide](https://lucide.dev) |
| Test | Playwright + axe-core |

## Menjalankan dari sumber

```bash
# butuh Node 20+
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + vite build + generate precache service worker (dist/)
npm run test:e2e   # suite Playwright (memakai Google Chrome yang terpasang)

# APK Android (butuh JDK 17 + Android SDK platform 37)
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug     # debug APK
cd android && ./gradlew assembleRelease   # release APK bertanda tangan (butuh android/keystore.properties lokal)
```

## Struktur proyek

```
src/
  components/   Shell navigasi + drawer, Dropzone, Toast, primitif UI
  hooks/        useViewport (viewport/keyboard CSS vars)
  lib/          mesin PDF, job pipeline, riwayat & Pustaka (IndexedDB), storage/quota guard, scanCrop/scanClean, pengaturan, native bridge
  pages/        Beranda, Aktivitas, Pustaka, Ruang Kerja, Buat PDF, Batch, Pengaturan, Tentang, dll.
  tools/        satu berkas per alat PDF + registry + kerangka ToolPage (termasuk ScanTool/Pemindai)
  workers/      Web Worker (gabung PDF, pemrosesan gambar Pemindai)
  styles/       token desain + entry Tailwind (safe-area & keyboard utilities)
e2e/            spec end-to-end Playwright (termasuk mobile-audit & pwa-offline)
docs/           landing page GitHub Pages (index.html + aset) + build web (docs/app)
replica/        dokumen perencanaan: recon, arsitektur, parity, brand, engine-registry, build-log
scripts/        pembantu aset merek & fixture + generator precache service worker (precache-sw.js)
public/         manifest PWA, ikon, model OCR (tesseract); service worker dihasilkan ke dist/sw.js saat build
android/        wrapper Capacitor: intent PDF (buka dari file manager / share sheet), plugin FileReceiver, Edge-to-edge via SystemBars
```

## Pengujian

- 243 test end-to-end (43 berkas, Playwright + Chrome terpasang) - alur semua alat utama, audit layout mobile 320/360/375/390/412/430px + desktop (drawer buka/tutup, landscape, short screen, safe-area/notch, keyboard), viewport 390px untuk setiap rute, axe aksesibilitas setiap rute, boot offline PWA, serta deployment subpath GitHub Pages (`/pdfkan/app/`: aset relatif, manifest, service worker scope, worker PDF & OCR).
- Typecheck strict TypeScript, build produksi bersih, dan verifikasi `assembleDebug`/`assembleRelease` Gradle.

## Privasi

Aplikasi tidak mengirim dokumen ke mana pun. Kebijakan lengkapnya ada di aplikasi: `#/privacy`, ketentuan di `#/terms`. Riwayat dan pengaturan tersimpan lokal di perangkatmu dan bisa dihapus dari halaman Pengaturan.

## Roadmap

- [x] Shell 35 alat, riwayat lokal, pengaturan
- [x] Kunci/Buka Kunci PDF (AES-256), tanda tangan, ekstrak gambar
- [x] Alat lanjutan: crop, resize, N-up, booklet, header/footer, isi formulir, stempel gambar, sensor, batasi izin, PDF ke Word, mode gelap
- [x] Kompres ke target ukuran, pisah per N halaman / per ukuran, OCR searchable PDF, bandingkan PDF, bersihkan PDF
- [x] OCR mendalam untuk hasil pindaian
- [x] Peningkatan alat: pratinjau & putar di Gabung, tanda tangan bisa diseret & latar putih dipotong otomatis, pilih halaman di PDF ke Gambar/Teks, ukuran halaman & margin di Gambar ke PDF, putar semua halaman
- [x] Cetak PDF dari kartu hasil dan pencarian teks penuh di riwayat
- [x] Pustaka: library dokumen lokal dengan folder, tag, favorit, versi, sampah, dan pencarian teks penuh
- [x] Ruang Kerja: viewer PDF (zoom, thumbnail, cari teks) dan overlay teks/gambar/sorotan/kotak; Buat PDF dari template surat, sertifikat, kwitansi
- [x] Processing lanjutan: Ekstrak Tabel ke CSV, laporan pemeriksaan berkas, OCR Bahasa Indonesia, antrean Batch dengan hasil ZIP
- [x] Infrastruktur: pipeline Validasi → Proses → Verifikasi untuk semua keluaran, Web Worker untuk Gabung PDF, registry operasi + peta mesin di `replica/engine-registry.md`
- [x] Engine presisi: PDFium WASM (mesin teks/render kedua), qpdf WASM (`--check`, dekripsi, kompres lossless), OxiPNG + MozJPEG (`@jsquash`), pembersih pindaian sebelum OCR (deskew + kontras), deteksi tabel bergaris (grid) + ekspor XLSX, PDF ke Word via pustaka `docx` dengan tabel Word asli
- [x] Wrapper Android (Capacitor): buka PDF dari file manager & share sheet (intent VIEW/SEND + plugin FileReceiver), tombol back Android, file handler PWA (`launchQueue`), APK release bertanda tangan lewat Gradle
- [x] Pemindai lengkap (roadmap Option C): potong tepi dokumen, koreksi perspektif/keystone, mode kartu identitas ISO ID-1, luruskan & perjelas, OCR Inggris/Indonesia, lapisan teks tersembunyi PDF searchable (satu pass OCR), skor kepercayaan + peringatan confidence rendah, simpan ke Pustaka dengan pencarian teks penuh, guard kuota IndexedDB, worker pemrosesan gambar
- [x] PWA offline: service worker precache seluruh aset build (termasuk worker PDF & model OCR), indikator Mode offline, test boot ulang offline
- [x] Audit & perbaikan layout mobile: edge-to-edge Android via Capacitor SystemBars (safe-area CSS vars env() fallback), header di bawah status bar/notch, drawer dengan padding safe-area + scroll independen + kunci scroll + tombol back, viewport 100dvh/keyboard-aware, action bar aman di atas navigation bar/keyboard, tanpa overflow 320–430px, copy hero & typo diperbaiki
- [x] Rilis APK v0.1.0 di GitHub Releases (APK release ditandatangani kunci resmi; aset diperbarui dengan perbaikan layout mobile; landing page punya menu Unduh dengan tautan APK langsung + versi web/PWA)
- [x] Landing page & versi web aktif di GitHub Pages (https://mambruk60.github.io/pdfkan/ dan /app/), menu Unduh dapat diakses via klik/keyboard/touch

## Kontribusi

Repo ini adalah produk komersial. Ide dan laporan bug bisa dikirim lewat [Issues](https://github.com/Mambruk60/pdfkan/issues); perubahan kode besar sebaiknya didiskusikan dulu.

## Lisensi & kredit

&copy; 2026 Naonao. Semua hak dilindungi - kode ditampilkan untuk transparansi, bukan lisensi open source.

Dibangun dengan pustaka open source: @cantoo/pdf-lib, pdf.js, fflate, idb, React, Vite, Tailwind CSS, lucide. Terima kasih untuk para maintainer-nya.

<p align="center"><sub>Dibuat dengan hati-hati oleh pdfkan.</sub></p>
