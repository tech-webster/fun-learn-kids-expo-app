Add-Type -AssemblyName System.Drawing

$outputDir = "F:\my own\funlearnkids\store-assets\screenshots-clean"
if (-not (Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
}

$files = @(
    @{ Order = 1; Name = "01_welcome_intro.png"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-004b3f93-6b43-4e0e-9c8f-1e4108784539.jpg" },
    @{ Order = 2; Name = "02_adventure_levels.png"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-e1e5ec10-93bf-4d83-8aaf-dcddda239ef5.jpg" },
    @{ Order = 3; Name = "03_level1_learn_letters.png"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-92b6e36b-87be-4ad3-aaad-06d39ffd2642.jpg" },
    @{ Order = 4; Name = "04_level1_bubble_pop.png"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-8438dc43-c5f3-45d8-be4e-becc0b0e010a.jpg" },
    @{ Order = 5; Name = "05_grown_ups_math_gate.png"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-da4a00c6-b5a6-4589-abf9-2c3b349654b6.jpg" },
    @{ Order = 6; Name = "06_more_settings.png"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-fd9f260a-55c0-42cc-8d17-c2268b790b27.jpg" },
    @{ Order = 7; Name = "07_settings_modal.png"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-80012826-7b81-41f3-a1c3-ae6b9c543016.jpg" }
)

$cropTop = 68
$cropBottom = 1524
$targetHeight = $cropBottom - $cropTop # 1456
$targetWidth = 720

foreach ($f in $files) {
    $srcImg = [System.Drawing.Bitmap]::FromFile($f.Path)
    $rect = New-Object System.Drawing.Rectangle(0, $cropTop, $targetWidth, $targetHeight)
    $cropped = $srcImg.Clone($rect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    
    $outPath = Join-Path $outputDir $f.Name
    $cropped.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    
    $cropped.Dispose()
    $srcImg.Dispose()
    Write-Output "Saved: $outPath ($targetWidth x $targetHeight)"
}
