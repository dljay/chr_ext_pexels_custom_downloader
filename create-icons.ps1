# Simple icon creator for Chrome Extension
Add-Type -AssemblyName System.Drawing

$sizes = @(16, 48, 128)

foreach ($size in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $graphics = [System.Drawing.Graphics]::FromImage($bmp)
    
    # Create gradient background
    $startColor = [System.Drawing.Color]::FromArgb(102, 126, 234)
    $endColor = [System.Drawing.Color]::FromArgb(118, 75, 162)
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        [System.Drawing.Point]::new(0, 0), 
        [System.Drawing.Point]::new($size, $size), 
        $startColor, 
        $endColor
    )
    
    $graphics.FillRectangle($brush, 0, 0, $size, $size)
    
    # Save
    $bmp.Save("$PSScriptRoot\icon$size.png")
    Write-Host "Created icon$size.png" -ForegroundColor Green
    
    $graphics.Dispose()
    $bmp.Dispose()
    $brush.Dispose()
}

Write-Host "`nAll icons created successfully!" -ForegroundColor Green

