import {
  Check,
  FileSearch,
  Gauge,
  Lock,
  ScanText,
  ShieldCheck,
  ShieldQuestion,
  Smartphone,
} from "lucide-react";
import { Button } from "../components/ui";

function SectionTitle({ kicker, children }: { kicker: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <p className="font-mono text-[11px] naikpercase tracking-[.12em] text-accent-strong">{kicker}</p>
      <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">{children}</h2>
    </div>
  );
}

const FITUR = [
  ["Tiga strategi kompresi", "Teks tetap tajam, seimbang, atau paling kecil - dan kamu tidak pernah menerima berkas yang lebih besar dari aslinya."],
  ["Sepenuhnya offline", "Tanpa akun, tanpa unggahan, tanpa iklan, tanpa pelacak. Berkasmu tetap di memori perangkat ini."],
  ["Kerja halaman visual", "Pisah, putar dan susun ulang dengan pratinjau halaman, plus pemilih rentang."],
  ["Tanda tangan sekali, pakai lagi", "Gambar atau unggah tanda tangan, simpan di perangkat, tempatkan di halaman mana pun."],
  ["Gambar masuk dan keluar", "Halaman PDF jadi JPG/PNG (72-300 DPI), gambar jadi PDF, gambar di dalam PDF diekstrak."],
  ["Teks keluar, metadata terjaga", "Ambil lapisan teks, ubah atau bersihkan metadata dokumen."],
  ["Riwayat yang kamu kendalikan", "Unduh ulang hasil, hapus entri, atur batas atau hapus otomatis."],
];

const FAQ = [
  ["Perlu akun?", "Tidak. Tidak ada yang perlu didaftarkan."],
  ["Apakah berkasku diunggah?", "Tidak. Setiap alat berjalan di perangkatmu; menutup tab menghapus berkas kerjanya."],
  ["Bisa impor dari aplikasi PDF lain?", "Bisa - PDF, JPG, PNG atau WebP apa pun yang bisa dibuka sistemmu."],
  ["Bisa dipakai offline?", "Bisa, setelah dipasang sebagai aplikasi (PWA atau APK)."],
  ["Ada langganan?", "Tidak. Pro adalah pembelian sekali saat nanti dirilis."],
  ["Bagaimana dengan OCR hasil pindaian?", "Belum ada - pindai cepat membaca lapisan teks. OCR ada di roadmap."],
];

export function WelcomePage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 lg:px-8">
      <section className="pb-14 pt-10 text-center sm:pt-16">
        <span className="rounded-pill border border-accent-strong/30 bg-accent-subtle px-3 py-1 text-[10px] font-semibold naikpercase tracking-[.16em] text-accent-strong">
          Mesin PDF privat
        </span>
        <h1 className="mx-auto mt-4 max-w-2xl font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
          PDF-mu tidak pernah meninggalkan <span className="text-accent-strong">HP-mu.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-sm text-muted sm:text-base">
          Gabung, pisah, kompres, tanda tangan dan konversi dokumen tepat di tempatnya - tanpa akun,
          tanpa unggahan, tanpa ruang tunggu.
        </p>
        <div className="mt-7 flex justify-center">
          <Button onClick={() => (window.location.hash = "/")}>Buka pdfkan</Button>
        </div>
      </section>

      <section className="border-t border-border py-12">
        <SectionTitle kicker="Masalahnya">Yang biasanya salah.</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            [<ScanText className="h-5 w-5" aria-hidden />, "Ekstraksi teks yang gagal", "Dokumen pindaian kembali kosong atau kacau, dan tidak ada yang memberi tahu kenapa."],
            [<Gauge className="h-5 w-5" aria-hidden />, "Kompresi yang nyaris tak mengecilkan", "Berkas tetap tidak muat batas unggah, dan tombol terkecil tidak terlihat hasilnya."],
            [<ShieldQuestion className="h-5 w-5" aria-hidden />, "Tidak tahu aplikasi mana yang asli", "Ada aplikasi kembar di toko, jadi mempercayai listernya sendiri jadi taruhan."],
          ].map(([icon, title, body]) => (
            <div key={String(title)} className="rounded-lg border border-border bg-surface p-4">
              <span className="grid h-9 w-9 place-items-center rounded-md bg-accent-subtle text-accent-strong">{icon}</span>
              <h3 className="mt-3 text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-border py-12">
        <SectionTitle kicker="Cara kerjanya">Tiga langkah, tanpa memutar.</SectionTitle>
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            ["01", "Pilih alat", "Gabung, pisah, kompres, tanda tangan, konversi, perbaiki."],
            ["02", "Masukkan berkas", "Terbuka lokal - tidak ada yang dikirim ke mana pun."],
            ["03", "Simpan hasil", "Kembali ke perangkatmu, dengan entri riwayat untuk nanti."],
          ].map(([n, title, body]) => (
            <li key={n} className="rounded-lg border border-border bg-surface p-4">
              <span className="font-mono text-[10px] text-accent-strong">{n}</span>
              <h3 className="mt-1 text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-border py-12">
        <SectionTitle kicker="Yang kamu dapat">Perbaikan dulu.</SectionTitle>
        <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {FITUR.map(([title, body]) => (
            <li key={title} className="flex gap-2.5">
              <Check className="mt-0.5 h-4 w-4 flex-none text-accent-strong" aria-hidden />
              <div>
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-xs text-muted">Berikutnya di roadmap: kompresi ke ukuran target, dan OCR untuk hasil pindaian.</p>
      </section>

      <section className="border-t border-border py-12">
        <SectionTitle kicker="Harga">Tanpa langganan, selamanya.</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface p-5">
            <h3 className="text-sm font-semibold">Gratis</h3>
            <p className="text-xs text-muted">untuk semua orang</p>
            <p className="mt-3 font-display text-3xl font-bold">Rp0</p>
            <ul className="mt-4 space-y-2 text-xs text-muted">
              {["Semua alat, tanpa batas proses", "Riwayat 10 berkas", "Satu tanda tangan tersimpan"].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-accent-strong" aria-hidden /> {x}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-accent-strong/50 bg-accent-subtle/40 p-5">
            <h3 className="text-sm font-semibold">Pro</h3>
            <p className="text-xs text-muted">untuk yang hidupnya penuh PDF</p>
            <p className="mt-3 font-display text-3xl font-bold">
              $14 <span className="text-sm font-normal text-muted">sekali</span>
            </p>
            <ul className="mt-4 space-y-2 text-xs text-muted">
              {["Riwayat dan tanda tangan tanpa batas", "Unduh otomatis", "Akses awal alat baru"].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-accent-strong" aria-hidden /> {x}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-t border-border py-12">
        <SectionTitle kicker="FAQ">Pertanyaan yang sebenarnya.</SectionTitle>
        <div className="divide-y divide-border rounded-lg border border-border bg-surface px-4">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-3">
              <summary className="cursor-pointer list-none text-sm font-medium marker:hidden">
                <span className="flex items-center justify-between gap-3">
                  {q}
                  <span className="text-muted transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-surface px-6 py-10 text-center">
        <Lock className="mx-auto mb-3 h-6 w-6 text-accent-strong" aria-hidden />
        <h2 className="font-display text-2xl font-bold tracking-tight">Berhenti menyerahkan dokumenmu ke situs lain.</h2>
        <p className="mt-2 text-sm text-muted">pdfkan sudah ada di perangkatmu.</p>
        <div className="mt-5 flex justify-center">
          <Button onClick={() => (window.location.hash = "/")}>Buka kotak alat</Button>
        </div>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-muted">
          <Smartphone className="h-3.5 w-3.5" aria-hidden /> Bisa offline
          <span aria-hidden>·</span>
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Tanpa unggahan
          <span aria-hidden>·</span>
          <FileSearch className="h-3.5 w-3.5" aria-hidden /> Mesin terbuka
        </p>
      </section>
    </div>
  );
}
