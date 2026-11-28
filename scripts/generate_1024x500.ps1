Add-Type -AssemblyName System.Drawing

$srcPath = "F:\my own\funlearnkids\store-assets\feature_graphic_concept.jpg"
$outPath = "F:\my own\funlearnkids\store-assets\feature_graphic_1024x500.png"

$srcImg = [System.Drawing.Bitmap]::FromFile($srcPath)

# Target dimensions
$targetWidth = 1024
$targetHeight = 500

$bmp = New-Object System.Drawing.Bitmap($targetWidth, $targetHeight)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

$g.DrawImage($srcImg, 0, 0, $targetWidth, $targetHeight)
$bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)

$g.Dispose()
$bmp.Dispose()
$srcImg.Dispose()

Write-Output "Successfully generated: $outPath ($targetWidth x $targetHeight)"
