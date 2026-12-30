export function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-6 lg:px-8">
      <header className="pb-6">
        <p className="font-mono text-[10px] uppercase tracking-[.16em] text-accent-strong">Kebijakan privasi</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          Privasi<span className="text-accent-strong">.</span>
        </h1>
        <p className="mt-1 text-sm text-muted">Versi 0.1 - Desember 2026</p>
      </header>

      <div className="space-y-6 text-sm leading-relaxed text-muted">
        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Singkatnya</h2>
          <p>
            pdfkan memproses dokumen sepenuhnya di perangkatmu. Kami tidak punya server yang menerima
            berkasmu, tidak ada akun, dan tidak ada pelacakan.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Data yang diproses</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Berkas PDF dan gambar yang kamu pilih diproses di memori perangkat ini saja dan tidak dikirim ke mana pun.</li>
            <li>Menutup tab atau aplikasi menghapus berkas dari memori kerja.</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Yang disimpan di perangkatmu</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Riwayat hasil (beserta salinan hasil untuk unduh ulang) di penyimpanan lokal browser.</li>
            <li>Pustaka dokumen yang kamu simpan sendiri, termasuk folder, tag, dan versi lama.</li>
            <li>Pengaturan seperti tema, batas riwayat dan penulis default.</li>
            <li>Tanda tangan yang kamu simpan sendiri.</li>
          </ul>
          <p className="mt-2">
            Semuanya bisa dihapus kapan saja lewat Pengaturan &rarr; Hapus semua data, atau dengan menghapus
            data aplikasi dari sistem.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Yang tidak kami lakukan</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Tidak ada akun atau pendaftaran.</li>
            <li>Tidak ada cookie, analitik, pelacak, atau iklan di aplikasi.</li>
            <li>Tidak ada pemroses pihak ketiga untuk dokumen - semua mesin berjalan lokal.</li>
            <li>Tidak ada penjualan atau pembagian data ke pihak lain.</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Penyimpanan dan retensi</h2>
          <p>
            Data lokal tersimpan sampai kamu hapus, atau 24 jam untuk entri lama bila opsi hapus otomatis
            diaktifkan. Versi ini belum memproses pembayaran; bila fitur berbayar hadir nanti, pemroses
            (misalnya penyedia pembayaran dan email) akan dicantumkan di halaman ini sebelum dirilis.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Hakmu</h2>
          <p>
            Karena tidak ada data pribadi yang dikirim ke kami, hak akses, koreksi dan penghapusan
            dijalankan langsung di perangkatmu: hapus riwayat atau seluruh data dari Pengaturan, atau
            uninstall aplikasinya.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-display text-lg font-semibold text-text">Perubahan</h2>
          <p>
            Kebijakan ini bisa diperbarui saat fitur baru dirilis. Versi terbaru selalu tampil di halaman
            ini dengan tanggalnya.
          </p>
        </section>
        <p className="pt-2 font-mono text-[10px] uppercase tracking-wider text-muted">&copy; 2026 Naonao</p>
      </div>
    </div>
  );
}
