Add-Type -AssemblyName System.Drawing

$files = @(
    @{ Name = "1st page"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-004b3f93-6b43-4e0e-9c8f-1e4108784539.jpg" },
    @{ Name = "4th page"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-8438dc43-c5f3-45d8-be4e-becc0b0e010a.jpg" },
    @{ Name = "6th page"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-fd9f260a-55c0-42cc-8d17-c2268b790b27.jpg" }
)

foreach ($f in $files) {
    $img = [System.Drawing.Bitmap]::FromFile($f.Path)
    Write-Output "=== $($f.Name) ==="
    for ($y = 1515; $y -le 1535; $y += 2) {
        $c = $img.GetPixel(360, $y)
        Write-Output "bottom y=$y R=$($c.R) G=$($c.G) B=$($c.B)"
    }
    for ($y = 55; $y -le 75; $y += 2) {
        $c = $img.GetPixel(360, $y)
        Write-Output "top center y=$y R=$($c.R) G=$($c.G) B=$($c.B)"
    }
    $img.Dispose()
}
