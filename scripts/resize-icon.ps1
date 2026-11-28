Add-Type -AssemblyName System.Drawing

$sourcePath = "C:\Users\DESKTOP\.t3\userdata\attachments\061d0a98-c669-4f84-af78-3f5a98ebcc7f-c22568ab-7081-4b90-b251-72c61d7ac8be.png"
$outputPath = "F:\my own\funlearnkids\assets\images\playstore-icon-512.png"
$desktopOutput = "$env:USERPROFILE\Desktop\funlearnkids-icon-512.png"

$orig = [System.Drawing.Image]::FromFile($sourcePath)
$destBmp = New-Object System.Drawing.Bitmap(512, 512, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graph = [System.Drawing.Graphics]::FromImage($destBmp)

$graph.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$graph.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$graph.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$graph.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

$graph.DrawImage($orig, 0, 0, 512, 512)

$destBmp.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
$destBmp.Save($desktopOutput, [System.Drawing.Imaging.ImageFormat]::Png)

$graph.Dispose()
$destBmp.Dispose()
$orig.Dispose()

$file = Get-Item $outputPath
Write-Output "SUCCESS: $($file.FullName) Size: $($file.Length) bytes ($([math]::Round($file.Length/1KB, 2)) KB)"
