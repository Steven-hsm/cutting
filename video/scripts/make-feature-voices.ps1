$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$root = Split-Path -Parent $PSScriptRoot
$featureDir = Join-Path $PSScriptRoot 'features'
$outDir = Join-Path $root 'public\audio'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer

Get-ChildItem -Path $featureDir -Filter '*.json' | Sort-Object Name | ForEach-Object {
  $script = Get-Content $_.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
  $synth.SelectVoice($script.voice)
  $synth.Rate = [int]$script.rate
  $synth.Volume = 100
  foreach ($scene in $script.scenes) {
    for ($i = 0; $i -lt $scene.segments.Count; $i++) {
      $seg = $scene.segments[$i]
      $tts = if ($seg -is [string]) { $seg } elseif ($seg.tts) { $seg.tts } else { $seg.text }
      $file = Join-Path $outDir ("feat-{0}-{1}-{2}.wav" -f $script.slug, $scene.id, ($i + 1))
      $synth.SetOutputToWaveFile($file)
      $synth.Speak($tts)
      $synth.SetOutputToNull()
      Write-Host ("generated {0}: {1}" -f (Split-Path $file -Leaf), $tts)
    }
  }
}

$synth.Dispose()
