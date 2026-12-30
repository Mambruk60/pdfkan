<p align="center">
  <img src="public/icon-192.png" width="88" height="88" alt="pdfkan logo">
</p>

<h1 align="center">pdfkan</h1>

<p align="center"><strong>Alat PDF privat yang berjalan sepenuhnya di perangkatmu.</strong><br>
Gabung, pisah, kompres, tanda tangan, kunci dan konversi PDF - tanpa unggahan, tanpa akun, tanpa pelacakan.</p>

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
| **Konversi** | PDF ke Gambar (JPG/PNG, 72-300 DPI, pilih halaman) · Gambar ke PDF (A4/Letter/ikuti gambar, margin, urutkan) · Ekstrak Gambar · PDF ke Teks (OCR lokal Inggris/Indonesia, pilih halaman) · OCR Searchable PDF · PDF ke Word (.docx) · Ekstrak Tabel (CSV) · Pemindai (potong tepi dokumen, luruskan & perjelas, OCR, simpan ke Pustaka) |
| **Optimasi** | Kompres PDF (kualitas tinggi, standar, paling kecil, atau target 200/500/900 KB & kustom) · Hitam Putih · Mode Gelap PDF · Perbaiki PDF |

Plus: **Ruang Kerja** (viewer dengan zoom, thumbnail, cari teks di PDF, dan overlay teks/gambar/sorotan/kotak), **Buat PDF** dari template (surat, sertifikat, kwitansi), **Pustaka** dokumen lokal (folder, tag, favorit, versi, sampah, pencarian teks penuh), **Batch** (ekstrak teks / kompres / mode gelap untuk banyak PDF sekaligus, hasil ZIP), laporan pemeriksaan berkas di Perbaiki PDF, riwayat hasil dengan unduh ulang dan pencarian teks penuh, cetak PDF langsung dari kartu hasil, pengaturan tema terang/gelap/sistem, batas riwayat dan hapus otomatis, serta UI berbahasa Indonesia.

## Tampilan

| Beranda | Gabung PDF | Pengaturan |
| --- | --- | --- |
| ![Beranda](docs/assets/beranda.png) | ![Gabung](docs/assets/gabung.png) | ![Pengaturan](docs/assets/pengaturan.png) |

## Demo & unduhan

- **APK Android:** [GitHub Releases](https://github.com/Mambruk60/pdfkan/releases) - rilis pertama v0.1.0 (APK ditandatangani) tersedia di sana.

### Landing page & versi web (GitHub Pages)

Landing page dan versi web sudah ada di repo ini (folder `docs/`), tetapi **GitHub Pages belum diaktifkan**, jadi tautan di bawah baru hidup setelah itu:

1. Buka **Settings ? Pages** di repo ini.
2. Source: **Deploy from a branch**, branch **`main`**, folder **`/docs`**, lalu **Save**.
3. Tunggu sekitar satu menit.

- Landing page: https://mambruk60.github.io/pdfkan/
- Versi web: https://mambruk60.github.io/pdfkan/app/

Setelah aktif, tautan yang sama bisa dipasang di kolom **About ? Website** repo.

## Paket & rilis

| Item | Nilai |
| --- | --- |
| Versi saat ini | `0.1.0` |
| Nama paket | `pdfkan` |
| Distribusi web | PWA (installable, offline cache) |
| Distribusi Android | APK lewat GitHub Releases |
| Android applicationId | `app.pdfkan` |
| Status | rilis pertama v0.1.0 tersedia di GitHub Releases (APK ditandatangani) |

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
npm run build      # typecheck + build produksi (dist/)
npm run test:e2e   # suite Playwright (memakai Google Chrome yang terpasang)

# APK Android (butuh JDK 17 + Android SDK platform 37)
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug   # android/app/build/outputs/apk/debug/app-debug.apk
```

## Struktur proyek

```
src/
  components/   Shell navigasi, Dropzone, Toast, primitif UI
  lib/          mesin PDF, job pipeline, riwayat & Pustaka (IndexedDB), pengaturan, native bridge
  pages/        Beranda, Aktivitas, Pustaka, Ruang Kerja, Buat PDF, Batch, Pengaturan, Tentang, dll.
  tools/        satu berkas per alat PDF + registry + kerangka ToolPage
  workers/      Web Worker (gabung PDF)
  styles/       token desain + entry Tailwind
e2e/            spec end-to-end Playwright
docs/           landing page GitHub Pages + build web (docs/app)
replica/        dokumen perencanaan: recon, arsitektur, parity, brand, engine-registry, build-log
scripts/        pembantu aset merek & fixture
public/         manifest PWA, service worker, ikon, model OCR (tesseract)
android/        wrapper Capacitor: intent PDF (buka dari file manager / share sheet), plugin FileReceiver
```

## Pengujian

- 200 test end-to-end (Playwright + Chrome terpasang) - semua alur alat utama, viewport 390px untuk setiap rute, dan pemindaian aksesibilitas axe di setiap rute.
- Typecheck strict TypeScript dan build produksi bersih.

## Privasi

Aplikasi tidak mengirim dokumen ke mana pun. Kebijakan lengkapnya ada di aplikasi: `#/privacy`, ketentuan di `#/terms`. Riwayat dan pengaturan tersimpan lokal di perangkatmu dan bisa dihapus dari halaman Pengaturan.

## Roadmap

- [x] Shell 34 alat, riwayat lokal, pengaturan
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
- [x] Wrapper Android (Capacitor): buka PDF dari file manager & share sheet (intent VIEW/SEND + plugin FileReceiver), tombol back Android, file handler PWA (`launchQueue`), APK debug ter-build lewat Gradle
- [x] Pemindai: alur capture → arsip (potong tepi dokumen, luruskan & perjelas, OCR Inggris/Indonesia, simpan ke Pustaka dengan pencarian teks penuh) - roadmap Option C tahap 1
- [x] Rilis APK pertama v0.1.0 di GitHub Releases (APK release ditandatangani kunci resmi; landing page dilengkapi menu Unduh)

## Kontribusi

Repo ini adalah produk komersial. Ide dan laporan bug bisa dikirim lewat [Issues](https://github.com/Mambruk60/pdfkan/issues); perubahan kode besar sebaiknya didiskusikan dulu.

## Lisensi & kredit

&copy; 2026 Naonao. Semua hak dilindungi - kode ditampilkan untuk transparansi, bukan lisensi open source.

Dibangun dengan pustaka open source: @cantoo/pdf-lib, pdf.js, fflate, idb, React, Vite, Tailwind CSS, lucide. Terima kasih untuk para maintainer-nya.

<p align="center"><sub>Dibuat dengan hati-hati oleh pdfkan.</sub></p>
