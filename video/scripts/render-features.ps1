param(
  [string[]]$Slugs = @('screenshot', 'record', 'collect', 'panel', 'ocr', 'settings')
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $root 'out\features'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:ELECTRON_RUN_AS_NODE = $null

Push-Location $root
try {
  foreach ($slug in $Slugs) {
    $file = Join-Path $outDir "$slug.mp4"
    $start = Get-Date
    Write-Host "[render] $slug -> $file"
    & npx remotion render src/index.ts "Feature-$slug" $file `
      --codec=h264 --crf=21 --pixel-format=yuv420p --concurrency=1 `
      --browser-executable=$chrome --bundle-cache=true --log=error
    if ($LASTEXITCODE -ne 0) { throw "render failed for $slug (exit $LASTEXITCODE)" }
    $secs = [math]::Round(((Get-Date) - $start).TotalSeconds, 1)
    Write-Host "[render] $slug done in ${secs}s"
  }
} finally {
  Pop-Location
}
Write-Host '[render] ALL DONE'
