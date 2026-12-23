# Second localization pass: leftovers the first map could not match exactly.
$map = [ordered]@{
  "Select corrupted PDF" = "Pilih PDF yang rusak"
  "Select locked PDF" = "Pilih PDF terkunci"
  "Select images" = "Pilih gambar"
  "Passwords do not match" = "Kata sandi tidak cocok"
  "Tap to choose the file to lock" = "Ketuk untuk memilih berkas yang akan dikunci"
  "Encrypt &amp; save" = "Enkripsi &amp; simpan"
  "Draw, upload, or pick a signature first" = "Gambar, unggah, atau pilih tanda tangan dulu"
  "Tap the page preview to place your signature" = "Ketuk pratinjau halaman untuk menempatkan tanda tangan"
  "Previous page" = "Halaman sebelumnya"
  "Next page" = "Halaman berikutnya"
  '"Draw"' = '"Gambar"'
  '"Upload"' = '"Unggah"'
  'Saved (${saved.length})' = 'Tersimpan (${saved.length})'
  "Upload signature image" = "Unggah gambar tanda tangan"
  "Nothing saved yet. Draw one and it is kept for next time." = "Belum ada yang tersimpan. Gambar satu, nanti disimpan untuk lain kali."
  "Use saved signature" = "Pakai tanda tangan tersimpan"
  "Current signature preview" = "Pratinjau tanda tangan aktif"
  "Current signature" = "Tanda tangan aktif"
  "Remember this signature for next time" = "Ingat tanda tangan ini untuk lain kali"
  "Remove placement on page " = "Hapus penempatan di halaman "
  "Delete saved signature" = "Hapus tanda tangan tersimpan"
  "PAGE {pageNumber} OF {pageCount}" = "HALAMAN {pageNumber} DARI {pageCount}"
  "Extracting images" = "Mengekstrak gambar"
  "Extracted image " = "Gambar hasil ekstrak "
  "Download image " = "Unduh gambar "
  "e.g. 1, 3-5" = "mis. 1, 3-5"
  'Extract ${selected.size} page${selected.size > 1 ? "s" : ""}' = 'Ekstrak ${selected.size} halaman'
  "Extract pages" = "Ekstrak halaman"
  "Rotate page " = "Putar halaman "
  ", currently " = ", sekarang "
  " degrees" = " derajat"
  "Move page " = "Pindahkan halaman "
  " earlier" = " ke depan"
  " later" = " ke belakang"
  "Move " = "Pindahkan "
  " up" = " naik"
  " down" = " turun"
  "Page 1 of N" = "Halaman 1 dari N"
  "Opacity - " = "Opasitas - "
  "SELECT MODE AND TAP EXTRACT" = "PILIH MODE LALU KETUK EKSTRAK"
  "Extracted text" = "Teks hasil ekstrak"
  "Copy" = "Salin"
  "OCR needs the offline engine build. Fast scan works on any PDF that already has a text layer." = "OCR butuh build mesin offline. Pindai cepat berfungsi untuk PDF yang sudah punya lapisan teks."
  "No text layer found" = "Lapisan teks tidak ditemukan"
  "Loading page previews" = "Memuat pratinjau halaman"
  "Loading tools" = "Memuat alat"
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
