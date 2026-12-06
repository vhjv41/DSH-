<#
  鲸鱼娘生理拓展 · dsh-whale-utero 一键安装(Windows)

  用法:
    powershell -ExecutionPolicy Bypass -File .\install.ps1
    powershell -ExecutionPolicy Bypass -File .\install.ps1 -Profile web
    powershell -ExecutionPolicy Bypass -File .\install.ps1 -Spec "github:you/dsh-whale-utero"

  做的事:
    1. 定位 DSH 配置目录与 profile(默认 %USERPROFILE%\.dsh / desktop)
    2. 用 `dsh plugin --profile <p> add <spec>` 把包装进 profile(没装 dsh 就跳过)
    3. 把 dsh-whale-utero 补进 profile 的 dependencies 和 dsh.profile.bundles(改前留 .bak)
    4. 修正 link: 路径 + 重建 node_modules 里的目录链接(插件目录搬家后重跑本脚本即可)

  搬家后唯一要做的事:
    1. 把整个插件目录移到新位置
    2. 在新位置跑一次本脚本
    3. 重启 DSH(运行中的进程持有旧模块,不重启不生效)
#>
[CmdletBinding()]
param(
  [string]$Profile = 'desktop',
  [string]$DshHome = '',
  [string]$Spec = '',
  [switch]$SkipInstall
)

$ErrorActionPreference = 'Stop'
$PkgName = 'dsh-whale-utero'
$Here = Split-Path -Parent $MyInvocation.MyCommand.Path

function Step($m) { Write-Host "==> $m" -ForegroundColor Cyan }
function Ok($m) { Write-Host "  [ok] $m" -ForegroundColor Green }
function Warn($m) { Write-Host "  [!!] $m" -ForegroundColor Yellow }
function Fail($m) { Write-Host "  [xx] $m" -ForegroundColor Red; exit 1 }

if (-not $DshHome) {
  $DshHome = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $env:USERPROFILE '.dsh' }
}
$profileDir = Join-Path $DshHome (Join-Path 'profiles' $Profile)
$pkgPath = Join-Path $profileDir 'package.json'

Step "DSH 配置目录:$DshHome"
Step "目标 profile:$profileDir"

if (-not (Test-Path -LiteralPath $pkgPath)) {
  Fail "找不到 $pkgPath —— 先用 DSH 启动一次 profile '$Profile',或用 -Profile 指定已有 profile(如 web)"
}

$depSpec = 'link:' + ($Here -replace '\\', '/')

# ---------- 1. 包安装 ----------
if (-not $Spec) { $Spec = $Here }
if ($SkipInstall) {
  Warn '已跳过依赖安装(-SkipInstall),只改 profile 的 JSON'
} else {
  $dshCmd = Get-Command dsh -ErrorAction SilentlyContinue
  if ($dshCmd) {
    Step "dsh plugin --profile $Profile add `"$Spec`""
    try {
      & $dshCmd.Source plugin --profile $Profile add $Spec
      if ($LASTEXITCODE -eq 0) { Ok '依赖已由 dsh plugin 写入 profile' }
      else { Warn "dsh plugin 返回 $LASTEXITCODE,继续手动补 JSON" }
    } catch {
      Warn "dsh plugin 执行失败:$($_.Exception.Message)"
    }
  } else {
    Warn 'PATH 上没有 dsh,继续手动补 JSON'
  }
}

# ---------- 2. 补 JSON(正则插入,保留原文件格式) ----------
$utf8 = New-Object System.Text.UTF8Encoding($false)
$raw = [System.IO.File]::ReadAllText($pkgPath, [System.Text.Encoding]::UTF8)
$original = $raw
$changed = $false

function Get-ObjectBody([string]$text, [int]$openIndex) {
  # 从 '[' 或 '{' 之后扫描到配对的 ']' / '}'
  $open = $text[$openIndex]
  $close = if ($open -eq '[') { ']' } else { '}' }
  $depth = 1
  $i = $openIndex + 1
  while ($i -lt $text.Length -and $depth -gt 0) {
    $ch = $text[$i]
    if ($ch -eq $open) { $depth++ }
    elseif ($ch -eq $close) { $depth-- }
    $i++
  }
  if ($depth -ne 0) { return $null }
  return @{ start = $openIndex + 1; end = $i - 1; text = $text.Substring($openIndex + 1, $i - 1 - ($openIndex + 1)) }
}

# dependencies
# 2026-12-04 修：原来只要键存在就跳过 —— 插件目录搬家以后 link: 还是旧路径,
# install.ps1 会打印「已有本插件」然后什么都不改,DSH 继续加载旧目录(静默失效)。
# 现在分三种情况:没有就插、路径一样就跳过、路径不同就原地改掉。
$depKey = '"' + $PkgName + '"'
function NormalizeLinkPath([string]$p) {
  if (-not $p) { return '' }
  return ($p -replace '^link:', '' -replace '\\', '/' -replace '/+', '/').TrimEnd('/').ToLowerInvariant()
}
$wantNorm = NormalizeLinkPath $depSpec
if ($raw -match ($depKey + '\s*:')) {
  $mCur = [regex]::Match($raw, '(' + [regex]::Escape($depKey) + '\s*:\s*")([^"]*)(")')
  if (-not $mCur.Success) {
    Warn 'dependencies 里有本插件但格式认不出(不是 "name": "spec"),请手动改 link:'
  } else {
    $curSpec = $mCur.Groups[2].Value
    # ⚠️ 必须写成 ((F $a) -eq $b):不带内层括号时 PowerShell 会把 -eq 当成命令参数,
    # 条件被误判成真,结果「以为已经是当前目录」而跳过改写(2026-12-04 实测踩过)。
    if ((NormalizeLinkPath $curSpec) -eq $wantNorm) {
      Ok "dependencies 已指向当前目录 ($curSpec)"
    } else {
      $raw = $raw.Substring(0, $mCur.Groups[2].Index) + $depSpec + $raw.Substring($mCur.Groups[2].Index + $mCur.Groups[2].Length)
      $changed = $true
      Warn "插件目录已搬家,link 已改: $curSpec -> $depSpec"
    }
  }
} else {
  $m = [regex]::Match($raw, '"dependencies"\s*:\s*\{')
  if (-not $m.Success) {
    Warn 'profile 里没有 dependencies 段,请在插件管理器里手动安装'
  } else {
    $braceIndex = $raw.IndexOf('{', $m.Index)
    $body = Get-ObjectBody $raw $braceIndex
    if ($null -eq $body) {
      Warn 'dependencies 结构解析失败,跳过'
    } else {
      $empty = [string]::IsNullOrWhiteSpace($body.text)
      $entry = if ($empty) { "`r`n    `"$PkgName`": `"$depSpec`"`r`n  " } else { "`r`n    `"$PkgName`": `"$depSpec`"," }
      $raw = $raw.Substring(0, $body.start) + $entry + $raw.Substring($body.start)
      $changed = $true
      Ok "dependencies += $PkgName ($depSpec)"
    }
  }
}

# dsh.profile.bundles
if (-not ($raw -match '"bundles"\s*:\s*\[')) {
  Warn 'profile 里没有 dsh.profile.bundles,装好后请在插件管理器里点一下启用'
} else {
  $m2 = [regex]::Match($raw, '"bundles"\s*:\s*\[')
  $open2 = $raw.IndexOf('[', $m2.Index)
  $body2 = Get-ObjectBody $raw $open2
  if ($null -eq $body2) {
    Warn 'bundles 结构解析失败,跳过'
  } elseif ($body2.text -match [regex]::Escape($depKey)) {
    Ok 'bundles 里已启用本插件'
  } else {
    $empty2 = [string]::IsNullOrWhiteSpace($body2.text)
    $entry2 = if ($empty2) { "`r`n        `"$PkgName`"`r`n      " } else { "`r`n        `"$PkgName`"," }
    $raw = $raw.Substring(0, $body2.start) + $entry2 + $raw.Substring($body2.start)
    $changed = $true
    Ok "dsh.profile.bundles += $PkgName"
  }
}

if ($changed) {
  $backup = $pkgPath + '.bak-dshwhale'
  Copy-Item -LiteralPath $pkgPath -Destination $backup -Force
  [System.IO.File]::WriteAllText($pkgPath, $raw, $utf8)
  try {
    $null = Get-Content -LiteralPath $pkgPath -Raw -Encoding UTF8 | ConvertFrom-Json
    Ok "已写入 package.json(备份:$backup)"
  } catch {
    Copy-Item -LiteralPath $backup -Destination $pkgPath -Force
    Fail "写入后 JSON 不合法,已回滚:$($_.Exception.Message)"
  }
} else {
  Ok 'package.json 无需修改'
}

# ---------- 3. 重建 node_modules 里的目录链接 ----------
# 只有 package.json 的 link: 改了还不够:Node 解析包名走的是 node_modules\<name>,
# 那个 junction 还指着旧目录,DSH 就会继续加载旧代码(而且没有任何报错)。
$nodeModules = Join-Path $profileDir 'node_modules'
$nodeLink = Join-Path $nodeModules $PkgName
if (-not (Test-Path -LiteralPath $nodeModules)) {
  Warn "没有 $nodeModules,先让 DSH 装一次依赖"
} else {
  $linkItem = Get-Item -LiteralPath $nodeLink -Force -ErrorAction SilentlyContinue
  $curTarget = if ($linkItem) { ($linkItem.Target | Select-Object -First 1) } else { '' }
  if (-not $linkItem) {
    Warn "没有 $nodeLink,创建链接"
    $null = cmd /c mklink /J "`"$nodeLink`"" "`"$Here`"" 2>&1
    if (Test-Path -LiteralPath $nodeLink) { Ok "已创建链接 -> $Here" } else { Warn '链接创建失败,宿主要管理权限' }
  } elseif ((NormalizeLinkPath $curTarget) -eq $wantNorm) {
    Ok "node_modules 链接已正确 ($curTarget)"
  } else {
    # rmdir 只删链接本身,不会碰目标目录里的文件
    $null = cmd /c rmdir "`"$nodeLink`"" 2>&1
    $null = cmd /c mklink /J "`"$nodeLink`"" "`"$Here`"" 2>&1
    $nowItem = Get-Item -LiteralPath $nodeLink -Force -ErrorAction SilentlyContinue
    $nowTarget = if ($nowItem) { ($nowItem.Target | Select-Object -First 1) } else { '' }
    if ((NormalizeLinkPath $nowTarget) -eq $wantNorm) {
      Ok "node_modules 链接已改: $curTarget -> $Here"
    } else {
      Warn "node_modules 链接没改成(现在:$nowTarget),可能被占用 —— 关掉 DSH 再跑一次"
    }
  }
}

# ---------- 4. 结束 ----------
Write-Host ''
Write-Host '安装完成。接下来:' -ForegroundColor Cyan
Write-Host '  1) 重启 DSH(全新插件第一次必须重启)'
Write-Host '  2) 页面刷新后,点侧边栏的鲸鱼娘图标'
Write-Host "  3) 状态文件会生成在:$Here\data\state.json"
Write-Host ''
Write-Host '卸载:插件管理器里禁用并移除,或从 package.json 删掉依赖与 bundles 项(有 .bak-dshwhale 备份)。' -ForegroundColor DarkGray
