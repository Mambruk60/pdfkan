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
| **Edit** | Gabung PDF · Pisah PDF · Putar PDF · Susun Ulang PDF · Nomor Halaman · Tanda Air · Tanda Tangan |
| **Aman** | Kunci PDF (AES-256) · Buka Kunci PDF · Metadata |
| **Konversi** | PDF ke Gambar (JPG/PNG, 72-300 DPI) · Gambar ke PDF · Ekstrak Gambar · PDF ke Teks |
| **Optimasi** | Kompres PDF (3 strategi) · Hitam Putih · Perbaiki PDF |

Plus: riwayat hasil dengan unduh ulang, pengaturan tema terang/gelap/sistem, batas riwayat dan hapus otomatis, serta UI berbahasa Indonesia.

## Tampilan

| Beranda | Gabung PDF | Pengaturan |
| --- | --- | --- |
| ![Beranda](docs/assets/beranda.png) | ![Gabung](docs/assets/gabung.png) | ![Pengaturan](docs/assets/pengaturan.png) |

## Demo & unduhan

- **APK Android:** [GitHub Releases](https://github.com/Mambruk60/pdfkan/releases) - APK muncul di sana setelah rilis pertama.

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
| Android applicationId | belum ditetapkan (wrapper Capacitor menyusul) |
| Status | pra-rilis |

## Stack

| Lapisan | Pilihan |
| --- | --- |
| UI | React 18 + TypeScript + Vite |
| Gaya | Tailwind CSS dengan token desain berbasis CSS variable |
| Mesin PDF | [@cantoo/pdf-lib](https://github.com/cantoo-scribe/pdf-lib) (MIT) - tulis, edit, enkripsi |
| Render & teks | [pdf.js](https://mozilla.github.io/pdf.js/) |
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
```

## Struktur proyek

```
src/
  components/   Shell navigasi, Dropzone, Toast, primitif UI
  lib/          mesin PDF, riwayat (IndexedDB), pengaturan, router, tanda tangan
  pages/        Beranda, Aktivitas, Pengaturan, Tentang, Welcome, Privasi, Ketentuan
  tools/        satu berkas per alat PDF + registry + kerangka ToolPage
  styles/       token desain + entry Tailwind
e2e/            spec end-to-end Playwright
docs/           landing page GitHub Pages + build web (docs/app)
replica/        dokumen perencanaan: recon, arsitektur, parity, brand, launch
scripts/        pembantu aset merek
public/         manifest PWA, service worker, ikon
```

## Pengujian

- 86 test end-to-end (Playwright + Chrome terpasang) - semua alur alat utama, viewport 390px untuk setiap rute, dan pemindaian aksesibilitas axe di setiap rute.
- Typecheck strict TypeScript dan build produksi bersih.

## Privasi

Aplikasi tidak mengirim dokumen ke mana pun. Kebijakan lengkapnya ada di aplikasi: `#/privacy`, ketentuan di `#/terms`. Riwayat dan pengaturan tersimpan lokal di perangkatmu dan bisa dihapus dari halaman Pengaturan.

## Roadmap

- [x] Shell 17 alat, riwayat lokal, pengaturan
- [x] Kunci/Buka Kunci PDF (AES-256), tanda tangan, ekstrak gambar
- [ ] OCR mendalam untuk hasil pindaian
- [ ] Wrapper Android (Capacitor): buka dari file manager, share sheet
- [ ] Rilis APK pertama

## Kontribusi

Repo ini adalah produk komersial. Ide dan laporan bug bisa dikirim lewat [Issues](https://github.com/Mambruk60/pdfkan/issues); perubahan kode besar sebaiknya didiskusikan dulu.

## Lisensi & kredit

&copy; 2026 pdfkan. Semua hak dilindungi - kode ditampilkan untuk transparansi, bukan lisensi open source.

Dibangun dengan pustaka open source: @cantoo/pdf-lib, pdf.js, fflate, idb, React, Vite, Tailwind CSS, lucide. Terima kasih untuk para maintainer-nya.

<p align="center"><sub>Dibuat dengan hati-hati oleh pdfkan.</sub></p>
