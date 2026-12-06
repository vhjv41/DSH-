param(
  [Parameter(Mandatory=$true)][string]$Payload
)

$ErrorActionPreference = 'Stop'
$job = Get-Content -LiteralPath $Payload -Raw -Encoding UTF8 | ConvertFrom-Json
$text = [string]$job.text
if ([string]::IsNullOrWhiteSpace($text)) { exit 0 }

Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer

# 选中文女声:优先 Huihui(慧慧),否则第一个 zh-CN,再否则第一个
$voices = $synth.GetInstalledVoices()
$target = $null
foreach ($v in $voices) {
  if ($v.VoiceInfo.Name -match 'Huihui|Yaoyao|Kangkang' -and $v.VoiceInfo.Culture -match 'zh') { $target = $v; break }
}
if (-not $target) {
  foreach ($v in $voices) { if ($v.VoiceInfo.Culture -match 'zh') { $target = $v; break } }
}
if (-not $target -and $voices.Count -gt 0) { $target = $voices[0] }
if ($target) { $synth.SelectVoice($target.VoiceInfo.Name) }

# 情绪 -> 语速/音量微调(系统 SAPI 只支持 rate/volume,pitch 忽略)
$emotion = [string]$job.emotion
$rate = 0
$volume = 90
switch ($emotion) {
  'calm'       { $rate = -1; $volume = 85 }
  'tender'     { $rate = -2; $volume = 85 }
  'eager'      { $rate = 2;  $volume = 95 }
  'needy'      { $rate = -1; $volume = 90 }
  'overwhelmed'{ $rate = 1;  $volume = 100 }
  'climaxEdge' { $rate = 3;  $volume = 100 }
  default      { $rate = 0;  $volume = 90 }
}
# 若插件 params 里给了 speed(0.8~1.32),叠加到 rate
$speed = 0
if ($job.params -and $job.params.speed) {
  $speed = [double]$job.params.speed
  if ($speed -gt 1.0) { $rate += [int](($speed - 1.0) * 10) }
  elseif ($speed -lt 1.0) { $rate -= [int]((1.0 - $speed) * 10) }
}
$synth.Rate = [Math]::Max(-10, [Math]::Min(10, $rate))
$synth.Volume = [Math]::Max(0, [Math]::Min(100, $volume))

# 朗读(同步,念完进程退出)
$synth.Speak($text)
$synth.Dispose()
