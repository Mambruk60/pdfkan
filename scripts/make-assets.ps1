# Generates pdfkan brand assets from the token colours (no original assets involved).
# Output: public/icon-1024.png, icon-512.png, icon-192.png, apple-touch-icon.png, og-image.png
Add-Type -AssemblyName System.Drawing

$greenDark = [System.Drawing.Color]::FromArgb(17, 122, 66)     # accent-strong
$greenSoft = [System.Drawing.Color]::FromArgb(185, 241, 207)   # accent
$ink = [System.Drawing.Color]::FromArgb(16, 22, 19)            # text
$muted = [System.Drawing.Color]::FromArgb(85, 97, 89)          # text-muted
$paper = [System.Drawing.Color]::FromArgb(245, 248, 246)       # surface

function New-RoundedPath([System.Drawing.RectangleF]$r, [float]$radius) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $radius * 2
    $p.AddArc($r.X, $r.Y, $d, $d, 180, 90)
    $p.AddArc($r.Right - $d, $r.Y, $d, $d, 270, 90)
    $p.AddArc($r.Right - $d, $r.Bottom - $d, $d, $d, 0, 90)
    $p.AddArc($r.X, $r.Bottom - $d, $d, $d, 90, 90)
    $p.CloseFigure()
    return $p
}

function Draw-Mark($g, [float]$x, [float]$y, [float]$size, [float]$stroke) {
    $fold = $size * 0.32
    $pts = @(
        (New-Object System.Drawing.PointF($x, $y)),
        (New-Object System.Drawing.PointF(($x + $size - $fold), $y)),
        (New-Object System.Drawing.PointF(($x + $size), ($y + $fold))),
        (New-Object System.Drawing.PointF(($x + $size), ($y + $size * 1.3))),
        (New-Object System.Drawing.PointF($x, ($y + $size * 1.3)))
    )
    $pen = New-Object System.Drawing.Pen($greenDark, $stroke)
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $g.DrawPolygon($pen, $pts)
    $g.DrawLine($pen, ($x + $size - $fold), $y, ($x + $size - $fold), ($y + $fold))
    $g.DrawLine($pen, ($x + $size - $fold), ($y + $fold), ($x + $size), ($y + $fold))
    $linePen = New-Object System.Drawing.Pen($muted, ($stroke * 0.8))
    $linePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $linePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($linePen, ($x + $size * 0.2), ($y + $size * 0.75), ($x + $size * 0.8), ($y + $size * 0.75))
    $g.DrawLine($linePen, ($x + $size * 0.2), ($y + $size * 1.0), ($x + $size * 0.6), ($y + $size * 1.0))
    $pen.Dispose(); $linePen.Dispose()
}

function New-Icon([int]$px, [string]$path) {
    $bmp = New-Object System.Drawing.Bitmap($px, $px)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias
    $g.Clear($paper)
    $markSize = $px * 0.42
    Draw-Mark $g (($px - $markSize) / 2) (($px - $markSize * 1.3) / 2 - $px * 0.03) $markSize ($px * 0.032)
    $g.Dispose()
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Output "wrote $path"
}

function New-OgImage([string]$path) {
    $bmp = New-Object System.Drawing.Bitmap(1200, 630)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $g.Clear([System.Drawing.Color]::White)
    # soft green field bottom right
    $blob = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(70, $greenSoft))
    $g.FillEllipse($blob, 830, 330, 520, 520)
    # left accent bar
    $bar = New-Object System.Drawing.SolidBrush($greenDark)
    $g.FillRectangle($bar, 0, 0, 18, 630)
    # mark + wordmark
    Draw-Mark $g 80 70 54 5
    $fBrand = New-Object System.Drawing.Font("Segoe UI", 34, [System.Drawing.FontStyle]::Bold)
    $g.DrawString("pdfkan", $fBrand, (New-Object System.Drawing.SolidBrush($ink)), 160, 76)
    $g.FillEllipse((New-Object System.Drawing.SolidBrush($greenDark)), 300, 128, 12, 12)
    # headline
    $fHead = New-Object System.Drawing.Font("Segoe UI", 46, [System.Drawing.FontStyle]::Bold)
    $g.DrawString("Alat PDF yang tidak", $fHead, (New-Object System.Drawing.SolidBrush($ink)), 80, 220)
    $g.DrawString("pernah menghubungi server.", $fHead, (New-Object System.Drawing.SolidBrush($ink)), 80, 290)
    # sub
    $fSub = New-Object System.Drawing.Font("Segoe UI", 22, [System.Drawing.FontStyle]::Regular)
    $g.DrawString("Gabung, pisah, kompres, tanda tangan - semuanya di perangkatmu.", $fSub, (New-Object System.Drawing.SolidBrush($muted)), 80, 390)
    # chips
    $fChip = New-Object System.Drawing.Font("Segoe UI", 18, [System.Drawing.FontStyle]::Bold)
    $chipPen = New-Object System.Drawing.Pen($greenDark, 2)
    $x = 80
    foreach ($chip in @("17 ALAT", "GRATIS", "OFFLINE", "TANPA AKUN")) {
        $w = $g.MeasureString($chip, $fChip).Width + 28
        $rect = New-Object System.Drawing.RectangleF($x, 500, $w, 44)
        $p = New-RoundedPath $rect 22
        $g.DrawPath($chipPen, $p)
        $g.DrawString($chip, $fChip, (New-Object System.Drawing.SolidBrush($greenDark)), ($x + 14), 509)
        $x += $w + 14
    }
    $g.Dispose()
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Output "wrote $path"
}

New-Icon 1024 "public\icon-1024.png"
New-Icon 512 "public\icon-512.png"
New-Icon 192 "public\icon-192.png"
New-Icon 180 "public\apple-touch-icon.png"
New-OgImage "public\og-image.png"
