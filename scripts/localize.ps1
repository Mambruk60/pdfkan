# One-off localization pass: English UI strings -> Indonesian.
# Applies exact (ordinal) replacements across src/.
$map = [ordered]@{
  # dropzone + hints
  "Tap to browse or drag and drop here" = "Ketuk untuk memilih atau lepas di sini"
  "Tap to browse or drop them here" = "Ketuk untuk memilih atau lepas di sini"
  "Tap to open the document you want to sign" = "Ketuk untuk membuka dokumen yang mau ditandatangani"
  "Tap to start editing metadata" = "Ketuk untuk mulai mengubah metadata"
  "Tap to start watermarking" = "Ketuk untuk mulai memberi tanda air"
  "Tap to start desaturating" = "Ketuk untuk mulai menghitamputihkan"
  "Tap to browse local files" = "Ketuk untuk memilih berkas lokal"
  "Tap to start compression" = "Ketuk untuk mulai kompresi"
  "Tap to start splitting" = "Ketuk untuk mulai memisah"
  "Tap to start rotating" = "Ketuk untuk mulai memutar"
  "Tap to start reordering" = "Ketuk untuk mulai menyusun"
  "Tap to start numbering" = "Ketuk untuk mulai memberi nomor"
  "Tap to start converting" = "Ketuk untuk mulai mengonversi"
  "Tap to search for images" = "Ketuk untuk mencari gambar"
  "Tap to browse files" = "Ketuk untuk memilih berkas"
  # tool headings
  "Select Corrupted PDF" = "Pilih PDF yang Rusak"
  "Select Locked PDF" = "Pilih PDF Terkunci"
  "Select PDF Files" = "Pilih Berkas PDF"
  "Select PDF File" = "Pilih Berkas PDF"
  "Select Images" = "Pilih Gambar"
  "Select PDF" = "Pilih PDF"
  # fields
  "Output filename" = "Nama berkas keluaran"
  "Output name" = "Nama keluaran"
  "Filename" = "Nama berkas"
  "Range selection" = "Rentang halaman"
  "Split mode" = "Mode pemisahan"
  "One document" = "Satu dokumen"
  "Separate files" = "Berkas terpisah"
  "Quality (DPI)" = "Kualitas (DPI)"
  "Image format" = "Format gambar"
  "Save as" = "Simpan sebagai"
  "Single ZIP" = "Satu ZIP"
  "Compression strategy" = "Strategi kompresi"
  "Strategy details" = "Detail strategi"
  "High quality" = "Kualitas tinggi"
  "New password" = "Kata sandi baru"
  "Confirm password" = "Konfirmasi kata sandi"
  "Document password" = "Kata sandi dokumen"
  "Watermark text" = "Teks tanda air"
  "Signature source" = "Sumber tanda tangan"
  "Extraction mode" = "Mode ekstraksi"
  "Fast scan" = "Pindai cepat"
  "Deep OCR" = "OCR mendalam"
  # actions
  "Merge PDFs" = "Gabung PDF"
  "Convert to images" = "Konversi ke gambar"
  "Extract images" = "Ekstrak gambar"
  "Extract text" = "Ekstrak teks"
  "Unlock PDF" = "Buka kunci PDF"
  "Encrypt & save" = "Enkripsi & simpan"
  "Sign & save" = "Tandatangani & simpan"
  "Save rotated PDF" = "Simpan PDF yang diputar"
  "Save new order" = "Simpan urutan baru"
  "Add watermark" = "Tambah tanda air"
  "Add page numbers" = "Tambah nomor halaman"
  "Compress PDF" = "Kompres PDF"
  "Repair PDF" = "Perbaiki PDF"
  "Apply" = "Terapkan"
  "Select all" = "Pilih semua"
  "Clear all" = "Bersihkan semua"
  "Clear" = "Bersihkan"
  "Add More" = "Tambah"
  "Generate PDF" = "Buat PDF"
  # tool names (quoted literals only, never identifiers)
  '"Merge PDF"' = '"Gabung PDF"'
  '"Split PDF"' = '"Pisah PDF"'
  '"Rotate PDF"' = '"Putar PDF"'
  '"Rearrange PDF"' = '"Susun Ulang PDF"'
  '"Page Numbers"' = '"Nomor Halaman"'
  '"PDF to Grayscale"' = '"PDF ke Hitam Putih"'
  '"PDF to Image"' = '"PDF ke Gambar"'
  '"Image to PDF"' = '"Gambar ke PDF"'
  '"Extract Images"' = '"Ekstrak Gambar"'
  '"PDF to Text"' = '"PDF ke Teks"'
  '"Metadata Editor"' = '"Editor Metadata"'
  '"Protect PDF"' = '"Kunci PDF"'
  '"Unlock PDF"' = '"Buka Kunci PDF"'
  '"Watermark"' = '"Tanda Air"'
  '"Signature"' = '"Tanda Tangan"'
  '"Grayscale"' = '"Hitam Putih"'
  # registry descriptions
  "Combine several documents into one file." = "Satukan beberapa dokumen jadi satu berkas."
  "Pull out the pages you need." = "Ambil halaman yang kamu butuhkan."
  "Shrink a file without breaking it." = "Perkecil berkas tanpa merusaknya."
  "Lock a document with a password." = "Kunci dokumen dengan kata sandi."
  "Remove a password from your own file." = "Hapus kata sandi dari berkasmu sendiri."
  "Turn pages the right way up." = "Balik halaman ke posisi yang benar."
  "Put pages in a new order." = "Taruh halaman dalam urutan baru."
  "Stamp page numbers on every page." = "Beri nomor di setiap halaman."
  "Lay text over every page." = "Tempel teks di seluruh halaman."
  "See and edit what the file says about you." = "Lihat dan ubah data pribadi di berkas."
  "Sign a document on your device." = "Tandatangani dokumen di perangkatmu."
  "Make every page black and white." = "Ubah semua halaman jadi hitam putih."
  "Export pages as pictures." = "Ekspor halaman sebagai gambar."
  "Turn pictures into one PDF." = "Jadikan kumpulan gambar satu PDF."
  "Pull out the images inside a PDF." = "Ambil gambar yang ada di dalam PDF."
  "Get the text out of a document." = "Ambil teks dari dokumen."
  "Rebuild a broken file." = "Bangun ulang berkas yang rusak."
  # tool page descriptions
  "Combine several documents into one file, in the order you choose." = "Gabungkan beberapa dokumen jadi satu berkas, urutannya kamu tentukan."
  "Pick pages visually or by range, then extract them. Everything stays on your device." = "Pilih halaman secara visual atau lewat rentang, lalu ekstrak. Semuanya tetap di perangkatmu."
  "Rebuild the file to drop dead weight. If nothing shrinks, you keep the original." = "Bangun ulang berkas untuk membuang bagian yang tak perlu. Kalau tidak mengecil, berkas asli yang disimpan."
  "Lock the document with a password. AES-256, done on your device." = "Kunci dokumen dengan kata sandi. AES-256, dikerjakan di perangkatmu."
  "Remove a password you know from your own file. Everything happens locally." = "Hapus kata sandi yang kamu tahu dari berkasmu sendiri. Semuanya berjalan lokal."
  "Tap a page to turn it 90 degrees. The file is fixed when you save." = "Ketuk halaman untuk memutar 90 derajat. Berkas diubah saat kamu menyimpan."
  "Put the pages in a new order. Tap the arrows to move a page." = "Susun halaman dalam urutan baru. Ketuk panah untuk memindahkan halaman."
  "Stamp clean, centered numbers on every page." = "Bubuhkan nomor rapi di tengah setiap halaman."
  "Lay a diagonal text stamp over every page." = "Tempel teks diagonal di seluruh halaman."
  "See and change what the file says about you - or wipe it clean." = "Lihat dan ubah data pribadi di berkas - atau bersihkan semuanya."
  "Draw or upload a signature, tap where it goes, and save the signed PDF." = "Gambar atau unggah tanda tangan, ketuk tempatnya, lalu simpan PDF yang sudah ditandatangani."
  "Turn every page black and white to save ink. Pages become images, so text stops being selectable." = "Ubah setiap halaman jadi hitam putih untuk hemat tinta. Halaman menjadi gambar, jadi teks tidak bisa dipilih lagi."
  "Export every page as a picture. Pick the quality and where it goes." = "Ekspor setiap halaman sebagai gambar. Pilih kualitas dan tujuannya."
  "Turn photos and screenshots into one tidy document." = "Jadikan foto dan tangkapan layar satu dokumen rapi."
  "Find the original pictures embedded in a PDF and save them as PNG files." = "Temukan gambar asli di dalam PDF dan simpan sebagai PNG."
  "Pull the text layer out of a document. Fast scan reads what is already there." = "Ambil lapisan teks dari dokumen. Pindai cepat membaca yang sudah ada."
  "Rebuild a file's internal structure from scratch. Many broken files come back readable." = "Bangun ulang struktur internal berkas dari nol. Banyak berkas rusak jadi bisa dibaca lagi."
  # errors + status
  "Choose a PDF first" = "Pilih PDF dulu"
  "Add at least one PDF first" = "Tambahkan minimal satu PDF dulu"
  "Add at least one image first" = "Tambahkan minimal satu gambar dulu"
  "Select at least one page" = "Pilih minimal satu halaman"
  "Type the watermark text first" = "Tulis dulu teks tanda airnya"
  "The two passwords do not match" = "Kedua kata sandi tidak cocok"
  "Type the document's password" = "Tulis kata sandi dokumennya"
  "No embedded images found in this PDF" = "Tidak ada gambar di dalam PDF ini"
  "No text layer found - this PDF is probably scanned images" = "Tidak ada lapisan teks - PDF ini mungkin hasil pindaian gambar"
  "That range is not valid. Use pages like 1, 3-5." = "Rentang tidak valid. Gunakan format seperti 1, 3-5."
  "Not a readable PDF: " = "Bukan PDF yang bisa dibaca: "
  "Something went wrong while processing" = "Terjadi kesalahan saat memproses"
  'Could not open ${file.name}: wrong password?' = 'Gagal membuka ${file.name}: kata sandi salah?'
  '${file.name} is already locked - use Unlock first' = '${file.name} sudah terkunci - pakai Buka Kunci dulu'
  '${out.name} is ready' = '${out.name} siap'
  # segmented captions
  "Merge selected pages" = "Gabung halaman terpilih"
  "One PDF per page (ZIP)" = "Satu PDF per halaman (ZIP)"
  "Text layer" = "Lapisan teks"
  "Not ready yet" = "Belum siap"
  "Text stays sharp" = "Teks tetap tajam"
  "Balanced" = "Seimbang"
  "Max save" = "Hemat maks"
  "Best quality" = "Kualitas terbaik"
  "Draft" = "Draf"
  "Print" = "Cetak"
  "Standard" = "Standar"
  "Smallest" = "Paling kecil"
}

$changed = 0
Get-ChildItem "src" -Recurse -Include *.ts, *.tsx | ForEach-Object {
  $c = Get-Content $_.FullName -Raw
  $orig = $c
  foreach ($k in $map.Keys) { $c = $c.Replace($k, $map[$k]) }
  if ($c -ne $orig) {
    Set-Content $_.FullName $c -NoNewline
    $changed++
    Write-Output "localized $($_.Name)"
  }
}
Write-Output "$changed files changed"
