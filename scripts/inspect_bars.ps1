Add-Type -AssemblyName System.Drawing

$files = @(
    @{ Name = "1st page"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-004b3f93-6b43-4e0e-9c8f-1e4108784539.jpg" },
    @{ Name = "2nd page"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-e1e5ec10-93bf-4d83-8aaf-dcddda239ef5.jpg" },
    @{ Name = "3rd page"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-92b6e36b-87be-4ad3-aaad-06d39ffd2642.jpg" },
    @{ Name = "4th page"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-8438dc43-c5f3-45d8-be4e-becc0b0e010a.jpg" },
    @{ Name = "5th page"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-da4a00c6-b5a6-4589-abf9-2c3b349654b6.jpg" },
    @{ Name = "6th page"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-fd9f260a-55c0-42cc-8d17-c2268b790b27.jpg" },
    @{ Name = "7th page"; Path = "C:\Users\DESKTOP\.t3\userdata\attachments\35c26354-0460-40e6-9c25-9a4457bb3d43-80012826-7b81-41f3-a1c3-ae6b9c543016.jpg" }
)

# Check the bottom nav bar start by checking pixel colors on the 2nd page
$img = [System.Drawing.Bitmap]::FromFile($files[1].Path)
Write-Output "Image size: $($img.Width)x$($img.Height)"

# Inspect bottom rows from 1500 to 1599 at x=360 (center) and x=50
for ($y = 1500; $y -lt 1600; $y += 5) {
    $c = $img.GetPixel(360, $y)
    Write-Output "y=$y Color: R=$($c.R), G=$($c.G), B=$($c.B)"
}

# Inspect top rows around status bar at x=100
for ($y = 0; $y -le 100; $y += 5) {
    $c = $img.GetPixel(100, $y)
    Write-Output "top y=$y Color: R=$($c.R), G=$($c.G), B=$($c.B)"
}
$img.Dispose()
