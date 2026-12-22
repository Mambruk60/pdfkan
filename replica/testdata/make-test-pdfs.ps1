param(
    [string]$OutDir = (Join-Path $PSScriptRoot "")
)

# Builds a minimal valid multi-page PDF with correct xref offsets.
function New-TestPdf {
    param([string]$Path, [string[]]$PageTexts)
    $enc = [System.Text.Encoding]::ASCII
    $sb = New-Object System.Text.StringBuilder

    $nPages = $PageTexts.Count
    # object numbering:
    # 1 catalog, 2 pages, 3 font
    # then for page i: page obj = 4 + 2*i, content obj = 5 + 2*i
    $kids = (0..($nPages - 1) | ForEach-Object { "$(4 + 2 * $_) 0 R" }) -join ' '

    $objs = @{}
    $objs[1] = "<< /Type /Catalog /Pages 2 0 R >>"
    $objs[2] = "<< /Type /Pages /Kids [$kids] /Count $nPages >>"
    $objs[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"
    for ($i = 0; $i -lt $nPages; $i++) {
        $pageObj = 4 + 2 * $i
        $contentObj = 5 + 2 * $i
        $text = $PageTexts[$i] -replace '([\\()])', '\$1'
        $stream = "BT /F1 24 Tf 72 720 Td (Page $($i + 1): $text) Tj ET"
        $objs[$pageObj] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents $contentObj 0 R /Resources << /Font << /F1 3 0 R >> >> >>"
        $objs[$contentObj] = "<< /Length $($stream.Length) >>`nstream`n$stream`nendstream"
    }

    [void]$sb.Append("%PDF-1.4`n")
    $maxObj = ($objs.Keys | Measure-Object -Maximum).Maximum
    $offsets = @{}
    for ($i = 1; $i -le $maxObj; $i++) {
        $offsets[$i] = $enc.GetByteCount($sb.ToString())
        [void]$sb.Append("$i 0 obj`n$($objs[$i])`nendobj`n")
    }
    $xrefOffset = $enc.GetByteCount($sb.ToString())
    [void]$sb.Append("xref`n0 $($maxObj + 1)`n")
    [void]$sb.Append("0000000000 65535 f `n")
    for ($i = 1; $i -le $maxObj; $i++) {
        [void]$sb.Append(("{0:D10} 00000 n `n" -f $offsets[$i]))
    }
    [void]$sb.Append("trailer`n<< /Size $($maxObj + 1) /Root 1 0 R >>`nstartxref`n$xrefOffset`n%%EOF")

    [System.IO.File]::WriteAllText($Path, $sb.ToString(), $enc)
}

New-TestPdf -Path (Join-Path $OutDir "sample-2p.pdf") -PageTexts @("Alpha document", "Alpha second page")
New-TestPdf -Path (Join-Path $OutDir "sample-3p.pdf") -PageTexts @("Bravo one", "Bravo two", "Bravo three")
Get-ChildItem $OutDir -Filter *.pdf | Select-Object Name, Length
