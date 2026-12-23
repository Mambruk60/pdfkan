export function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-6 lg:px-8">
      <header className="pb-6">
        <p className="font-mono text-[10px] uppercase tracking-[.16em] text-accent-strong">Ketentuan layanan</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          Ketentuan<span className="text-accent-strong">.</span>
        </h1>
        <p className="mt-1 text-sm text-muted">Versi 0.1 - Desember 2026</p>
      </header>

      <div className="space-y-6 text-sm leading-relaxed text-muted">
        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Penggunaan</h2>
          <p>
            pdfkan boleh dipakai untuk dokumen milikmu atau yang kamu berhak memprosesnya. Jangan pakai
            untuk memproses berkas milik orang lain tanpa izin, atau untuk melanggar hukum yang berlaku.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Tanpa akun</h2>
          <p>
            Tidak ada akun, langganan, atau data pribadi yang dikirim ke kami. Semua pemrosesan terjadi di
            perangkatmu.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Perangkat lunak "apa adanya"</h2>
          <p>
            Aplikasi ini disediakan apa adanya, tanpa jaminan apa pun. Sejauh diizinkan hukum, operator
            tidak bertanggung jawab atas kerugian yang timbul dari penggunaan aplikasi ini - selalu simpan
            salinan berkas aslimu sebelum memproses.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Kekayaan intelektual</h2>
          <p>
            Nama, logo dan tampilan pdfkan milik operatornya. Pustaka open source yang dipakai (pdf-lib,
            pdf.js, fflate, idb, React, Tailwind, lucide) tetap tunduk pada lisensi masing-masing.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Perubahan</h2>
          <p>
            Ketentuan ini bisa diperbarui sewaktu-waktu. Versi terbaru selalu tampil di halaman ini.
          </p>
        </section>

        <section className="rounded-md border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
          Catatan pra-rilis: identitas operator, alamat kontak dan hukum yang berlaku harus dilengkapi
          sebelum rilis publik. Ini adalah draf yang harus ditinjau penasihat hukum.
        </section>
        <p className="pt-2 font-mono text-[10px] uppercase tracking-wider text-muted">&copy; 2026 Naonao</p>
      </div>
    </div>
  );
}
