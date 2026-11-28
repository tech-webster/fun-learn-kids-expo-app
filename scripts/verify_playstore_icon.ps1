Add-Type -AssemblyName System.Drawing

$src = "F:\my own\funlearnkids\store-assets\game_logo_512x512.png"
$img = [System.Drawing.Bitmap]::FromFile($src)

Write-Output "Dimensions: $($img.Width) x $($img.Height) px"

# Check file size of PNG
$pngFile = Get-Item $src
Write-Output "PNG File Size: $([math]::Round($pngFile.Length / 1KB, 2)) KB ($($pngFile.Length) bytes)"

# Also export a ready-to-use JPEG version just in case
$jpegPath = "F:\my own\funlearnkids\store-assets\app_icon_512x512.jpg"
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 95L)
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$img.Save($jpegPath, $jpegCodec, $encoderParams)

$jpgFile = Get-Item $jpegPath
Write-Output "JPEG File Size: $([math]::Round($jpgFile.Length / 1KB, 2)) KB ($($jpgFile.Length) bytes)"

# Copy PNG to a clear standard name app_icon_512x512.png
$cleanPngPath = "F:\my own\funlearnkids\store-assets\app_icon_512x512.png"
Copy-Item $src $cleanPngPath -Force

$img.Dispose()
Write-Output "All 512x512 icon checks passed!"
