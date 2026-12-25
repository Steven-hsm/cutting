$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$root = Split-Path -Parent $PSScriptRoot
$script = Get-Content (Join-Path $PSScriptRoot 'script.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$outDir = Join-Path $root 'public\audio'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.SelectVoice($script.voice)
$synth.Rate = [int]$script.rate
$synth.Volume = 100
foreach ($scene in $script.scenes) {
  for ($i = 0; $i -lt $scene.segments.Count; $i++) {
    $text = $scene.segments[$i]
    $file = Join-Path $outDir ("voice-{0}-{1}.wav" -f $scene.id, ($i + 1))
    $synth.SetOutputToWaveFile($file)
    $synth.Speak($text)
    $synth.SetOutputToNull()
    Write-Host ("generated {0}: {1}" -f (Split-Path $file -Leaf), $text)
  }
}
$synth.Dispose()
