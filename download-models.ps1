# Downloads the small speech model into the "models" folder next to this file. Writes nowhere else.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$model = 'onnx-community/whisper-base'
$files = 'config.json','generation_config.json','preprocessor_config.json','tokenizer.json','tokenizer_config.json','onnx/encoder_model_quantized.onnx','onnx/decoder_model_merged_quantized.onnx'
$dest = Join-Path $PSScriptRoot "models\$model"
New-Item -ItemType Directory -Force -Path (Join-Path $dest 'onnx') | Out-Null
$i = 0
foreach ($f in $files) {
  $i++
  $out = Join-Path $dest $f
  if (Test-Path -LiteralPath $out) { Write-Host "[$i/7] already there: $f"; continue }
  Write-Host "[$i/7] downloading: $f ..."
  try {
    Invoke-WebRequest -UseBasicParsing -Uri "https://huggingface.co/$model/resolve/main/$f" -OutFile "$out.part"
    Move-Item -LiteralPath "$out.part" -Destination $out
  } catch {
    Write-Host "Download failed. Check your internet and run this again."
    Write-Host $_.Exception.Message
    Read-Host "Press Enter to close"
    exit 1
  }
}
Write-Host "DONE. Automatic subtitles now work offline."
Read-Host "Press Enter to close"
