Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\DESKTOP\.t3\userdata\providers\antigravity\ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32\antigravity-acp\brain\a03edcdb-3083-485e-ace4-74d0d67a1c27\funlearn_game_logo_1795500073639.jpg"
$outDir = "F:\my own\funlearnkids\store-assets"
if (-not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

$srcImg = [System.Drawing.Bitmap]::FromFile($srcPath)

# 1. 1024x1024 master logo
$bmp1024 = New-Object System.Drawing.Bitmap(1024, 1024)
$g1024 = [System.Drawing.Graphics]::FromImage($bmp1024)
$g1024.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g1024.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g1024.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g1024.DrawImage($srcImg, 0, 0, 1024, 1024)
$bmp1024.Save((Join-Path $outDir "game_logo_1024x1024.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$g1024.Dispose()
$bmp1024.Dispose()

# 2. 512x512 Google Play Store Icon standard
$bmp512 = New-Object System.Drawing.Bitmap(512, 512)
$g512 = [System.Drawing.Graphics]::FromImage($bmp512)
$g512.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g512.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g512.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g512.DrawImage($srcImg, 0, 0, 512, 512)
$bmp512.Save((Join-Path $outDir "game_logo_512x512.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$g512.Dispose()
$bmp512.Dispose()

# 3. 192x192 in-app / web icon
$bmp192 = New-Object System.Drawing.Bitmap(192, 192)
$g192 = [System.Drawing.Graphics]::FromImage($bmp192)
$g192.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g192.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g192.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g192.DrawImage($srcImg, 0, 0, 192, 192)
$bmp192.Save((Join-Path $outDir "game_logo_192x192.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$g192.Dispose()
$bmp192.Dispose()

$srcImg.Dispose()
Write-Output "Successfully generated logo formats in $outDir"
