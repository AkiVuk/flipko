# Pravi public/og.png (1200x630) - slika koja se vidi kad neko podeli link na mrezama.
# Pokretanje (Windows PowerShell), iz foldera apps/landing:
#   powershell -ExecutionPolicy Bypass -File scripts/og.ps1 -Name "Flipko"
# Kad promenis ime brenda u src/lib/site.ts, pokreni ponovo sa novim imenom.
param(
  [string]$Name = "Flipko",
  [string]$Out = (Join-Path $PSScriptRoot "..\public\og.png")
)

Add-Type -AssemblyName System.Drawing

$W = 1200; $H = 630
$ink   = [System.Drawing.ColorTranslator]::FromHtml("#121212")
$paper = [System.Drawing.ColorTranslator]::FromHtml("#F4F3EF")
$lime  = [System.Drawing.ColorTranslator]::FromHtml("#C6F432")
$line  = [System.Drawing.ColorTranslator]::FromHtml("#CFCAC0")
$soft  = [System.Drawing.ColorTranslator]::FromHtml("#CFCFCF")
$muted = [System.Drawing.ColorTranslator]::FromHtml("#555555")

$bmp = New-Object System.Drawing.Bitmap $W, $H
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = "AntiAlias"
$g.TextRenderingHint = "AntiAliasGridFit"
$g.Clear($paper)

function New-Round([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

# Tackasta pozadina (kao .dots na sajtu)
$dot = New-Object System.Drawing.SolidBrush $line
for ($x = 11; $x -lt $W; $x += 22) { for ($y = 11; $y -lt $H; $y += 22) { $g.FillEllipse($dot, $x - 1.4, $y - 1.4, 2.8, 2.8) } }

$inkBrush  = New-Object System.Drawing.SolidBrush $ink
$limeBrush = New-Object System.Drawing.SolidBrush $lime
$whiteBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
$inkPen = New-Object System.Drawing.Pen $ink, 3

$family = "Segoe UI"
$fLogo  = New-Object System.Drawing.Font $family, 34, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$fHead  = New-Object System.Drawing.Font $family, 76, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$fSmall = New-Object System.Drawing.Font $family, 22, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
$fSmallB = New-Object System.Drawing.Font $family, 22, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$fPrice = New-Object System.Drawing.Font $family, 54, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)

# Logo: limeta kvadrat sa etiketom + ime
$logo = New-Round 70 62 56 56 14
$g.FillPath($limeBrush, $logo); $g.DrawPath($inkPen, $logo)
$tagPen = New-Object System.Drawing.Pen $ink, 3.6
$tagPen.LineJoin = "Round"
$tag = New-Object System.Drawing.Drawing2D.GraphicsPath
$tag.AddPolygon([System.Drawing.PointF[]]@(
  (New-Object System.Drawing.PointF 83, 75), (New-Object System.Drawing.PointF 99, 75),
  (New-Object System.Drawing.PointF 114, 90), (New-Object System.Drawing.PointF 100, 104),
  (New-Object System.Drawing.PointF 83, 91)))
$g.DrawPath($tagPen, $tag)
$g.FillEllipse($inkBrush, 89, 81, 5, 5)
$g.DrawString($Name, $fLogo, $inkBrush, 138, 66)

# Naslov
$g.DrawString("Slikaj.", $fHead, $inkBrush, 62, 160)
$g.DrawString("Saznaj koliko", $fHead, $inkBrush, 62, 250)
$g.DrawString("vredi.", $fHead, $inkBrush, 62, 340)
$sz = $g.MeasureString("Prodaj.", $fHead)
$hl = New-Round 64 440 ($sz.Width + 14) 96 20
$g.FillPath($limeBrush, $hl)
$g.DrawString("Prodaj.", $fHead, $inkBrush, 70, 437)

# Kartica sa procenom, "tvrda" senka
$cx = 770; $cy = 190; $cw = 360; $ch = 250
$shadow = New-Round ($cx + 14) ($cy + 14) $cw $ch 28
$g.FillPath($limeBrush, $shadow)
$card = New-Round $cx $cy $cw $ch 28
$g.FillPath($inkBrush, $card)
$softBrush = New-Object System.Drawing.SolidBrush $soft
$g.DrawString("VINTAGE TEKSAS JAKNA", $fSmallB, $softBrush, ($cx + 30), ($cy + 30))
$g.DrawString("Okvirna cena - Srbija", $fSmall, $softBrush, ($cx + 30), ($cy + 70))
$g.DrawString("2.500-3.800", $fPrice, $limeBrush, ($cx + 24), ($cy + 105))
$g.DrawString("RSD", $fSmallB, $whiteBrush, ($cx + 30), ($cy + 185))

# Drzave
$mutedBrush = New-Object System.Drawing.SolidBrush $muted
$right = New-Object System.Drawing.StringFormat
$right.Alignment = "Far"
$g.DrawString("Srbija - Hrvatska - BiH - Crna Gora - Slovenija", $fSmall, $mutedBrush, ($cx + $cw + 14), 500, $right)

$full = [System.IO.Path]::GetFullPath($Out)
$bmp.Save($full, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Output "Sacuvano: $full"
