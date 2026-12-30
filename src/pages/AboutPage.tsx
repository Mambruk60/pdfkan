import { Button } from "../components/ui";

const KREDIT = [
  ["pdf-lib (@cantoo)", "Membaca, mengedit, dan menulis berkas PDF secara lokal, termasuk enkripsi."],
  ["pdf.js", "Merender halaman, membaca teks, dan mencari di dalam PDF."],
  ["tesseract.js", "OCR lokal dengan model bahasa Inggris dan Indonesia."],
  ["fflate", "Mengemas berkas hasil ekspor di browser."],
  ["idb", "Menyimpan riwayat dan Pustaka di IndexedDB."],
  ["React + Vite", "Antarmuka dan proses build-nya."],
  ["Tailwind CSS", "Sistem gaya di balik token desain."],
  ["lucide", "Ikon open source."],
];

export function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-6 lg:px-8">
      <header className="pb-8">
        <span className="rounded-pill border border-accent-strong/30 bg-accent-subtle px-3 py-1 text-[10px] font-semibold uppercase tracking-[.16em] text-accent-strong">
          Mesin PDF privat
        </span>
        <h1 className="mt-4 font-display text-3xl font-bold leading-[1.05] tracking-tight">
          Alat PDF yang tidak pernah menghubungi server<span className="text-accent-strong">.</span>
        </h1>
        <p className="mt-3 max-w-md text-sm text-muted">
          Gabung, pisah, kompres, tanda tangan dan kunci dokumen langsung di sini. Gratis, tanpa akun,
          tanpa iklan - berkasmu tidak pernah meninggalkan tab ini.
        </p>
        <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-muted">v0.1.0 · bisa offline · open source</p>
        <div className="mt-6 flex gap-2">
          <Button onClick={() => (window.location.hash = "/")}>Lihat alat</Button>
          <Button variant="secondary" onClick={() => (window.location.hash = "/thanks")}>
            Pendukung
          </Button>
        </div>
      </header>

      <section className="mb-8">
        <h2 className="mb-3 font-display text-xl font-semibold">Cara kerjanya</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            ["01", "Pilih alat", "Tentukan apa yang mau dilakukan. Tanpa akun, tanpa instal, tanpa ruang tunggu."],
            ["02", "Masukkan berkas", "Terbuka langsung di browser. Tidak ada yang diunggah."],
            ["03", "Simpan hasilnya", "Diproses saat itu juga, kembali ke perangkatmu."],
          ].map(([n, title, body]) => (
            <li key={n} className="rounded-lg border border-border bg-surface p-4">
              <span className="font-mono text-[10px] text-accent-strong">{n}</span>
              <h3 className="mt-1 text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 font-display text-xl font-semibold">Privat sejak dirancang</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {[
            ["Berjalan di perangkatmu", "Setiap alat dieksekusi lokal. Tidak ada yang diunggah ke mana pun."],
            ["Berkas ada di memori", "Dokumen tinggal di memori sementara. Menutup tab menghapusnya."],
            ["Riwayat tetap lokal", "Hasil disimpan di penyimpanan browser ini supaya bisa diunduh ulang."],
            ["Tanpa pelacak", "Tanpa analitik, tanpa iklan, tanpa skrip pihak ketiga."],
          ].map(([title, body]) => (
            <li key={title} className="rounded-lg border border-border bg-surface p-4">
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 font-display text-xl font-semibold">Satu jalur untuk setiap operasi</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            ["01", "Validasi", "Berkas masukan diperiksa dulu sebelum diproses - header, isi, dan ukurannya."],
            ["02", "Proses lokal", "Mesin pdf-lib, pdf.js, dan Tesseract bekerja di perangkat; penggabungan besar berjalan di Web Worker."],
            ["03", "Verifikasi hasil", "Setiap keluaran dibaca ulang untuk memastikan struktur dan isinya utuh sebelum disimpan."],
          ].map(([n, title, body]) => (
            <li key={n} className="rounded-lg border border-border bg-surface p-4">
              <span className="font-mono text-[10px] text-accent-strong">{n}</span>
              <h3 className="mt-1 text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">Dibangun dengan open source</h2>
        <p className="mb-3 text-sm text-muted">pdfkan berdiri di atas pustaka gratis ini. Terima kasih untuk para maintainer-nya.</p>
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface px-4">
          {KREDIT.map(([name, what]) => (
            <li key={name} className="flex items-baseline justify-between gap-4 py-3">
              <span className="text-sm font-semibold">{name}</span>
              <span className="text-right text-xs text-muted">{what}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-8 text-center font-mono text-[10px] uppercase tracking-wider text-muted">&copy; 2026 Naonao</p>
    </div>
  );
}
