$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue).Source
if (-not $node) {
  foreach ($candidate in @(
    (Join-Path $env:LOCALAPPDATA 'deepseek-harness\bin\node.exe'),
    (Join-Path ${env:ProgramFiles} 'nodejs\node.exe')
  )) { if (Test-Path -LiteralPath $candidate) { $node = $candidate; break } }
}
if (-not $node) { Write-Error 'node.exe not found; install Node.js or add it to PATH'; exit 1 }
$script = Join-Path $PSScriptRoot 'server.mjs'

$old = (Get-NetTCPConnection -LocalPort 41889 -State Listen -ErrorAction SilentlyContinue).OwningProcess
if ($old) { Stop-Process -Id $old -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 800 }

$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = $node
$psi.Arguments = '"' + $script + '"'
$psi.WorkingDirectory = $PSScriptRoot
$psi.UseShellExecute = $false
$psi.CreateNoWindow = $true
[void][System.Diagnostics.Process]::Start($psi)
Start-Sleep -Seconds 2
$now = Get-NetTCPConnection -LocalPort 41889 -State Listen -ErrorAction SilentlyContinue
if ($now) { "OK 41889 listening pid $($now.OwningProcess)" } else { "FAIL 41889 not listening" }
