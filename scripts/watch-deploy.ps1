# -*- coding: utf-8 -*-
# src/main/webapp・src/main/java・pom.xml の変更を監視し、自動で deploy.ps1 -NoBrowser を実行して
# ローカル Tomcat および cloudflared 等の一時トンネルへ即時反映する。

param(
    [double]$DebounceSeconds = 1.5,
    [switch]$DeployOnStart
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$deployScript = Join-Path $PSScriptRoot 'deploy.ps1'

if (-not (Test-Path -LiteralPath $deployScript -PathType Leaf)) {
    throw "deploy.ps1 not found: $deployScript"
}
if ([string]::IsNullOrWhiteSpace($env:CATALINA_HOME)) {
    throw 'CATALINA_HOME is not set. Set CATALINA_HOME to your Tomcat directory and retry.'
}

function Test-IgnoredChange {
    param([string]$FullPath)
    if ([string]::IsNullOrWhiteSpace($FullPath)) { return $true }
    if (Test-Path -LiteralPath $FullPath -PathType Container) { return $true }
    $name = [System.IO.Path]::GetFileName($FullPath)
    if ($name -match '(\.tmp|\.swp|\.swo|\.bak|\.orig|~|^\.#|^#.*#$)$') { return $true }
    return $false
}

function Invoke-MachirikuDeploy {
    param([string[]]$ChangedPaths)
    $ts = Get-Date -Format 'HH:mm:ss'
    if ($ChangedPaths -and $ChangedPaths.Count -gt 0) {
        $summary = ($ChangedPaths | Select-Object -Unique | Select-Object -First 5) -join ', '
        if ($ChangedPaths.Count -gt 5) { $summary += " (+$($ChangedPaths.Count - 5))" }
        Write-Host "[$ts] 変更検知: $summary -> デプロイ開始..." -ForegroundColor Cyan
    } else {
        Write-Host "[$ts] 初回デプロイ開始..." -ForegroundColor Cyan
    }

    try {
        & $deployScript -NoBrowser
        $doneTs = Get-Date -Format 'HH:mm:ss'
        Write-Host "[$doneTs] 反映完了（localhost:8080 / 一時トンネルに反映済み）" -ForegroundColor Green
    }
    catch {
        $errTs = Get-Date -Format 'HH:mm:ss'
        Write-Warning "[$errTs] デプロイに失敗しました（次のファイル保存時に再試行します）: $($_.Exception.Message)"
    }
}

$webappDir = Join-Path $projectRoot 'src\main\webapp'
$javaDir = Join-Path $projectRoot 'src\main\java'

$webappWatcher = New-Object System.IO.FileSystemWatcher
$webappWatcher.Path = $webappDir
$webappWatcher.IncludeSubdirectories = $true
$webappWatcher.NotifyFilter = [System.IO.NotifyFilters]'FileName, LastWrite, Size, CreationTime'
$webappWatcher.EnableRaisingEvents = $true

$javaWatcher = New-Object System.IO.FileSystemWatcher
$javaWatcher.Path = $javaDir
$javaWatcher.IncludeSubdirectories = $true
$javaWatcher.NotifyFilter = [System.IO.NotifyFilters]'FileName, LastWrite, Size, CreationTime'
$javaWatcher.EnableRaisingEvents = $true

$pomWatcher = New-Object System.IO.FileSystemWatcher
$pomWatcher.Path = $projectRoot
$pomWatcher.Filter = 'pom.xml'
$pomWatcher.IncludeSubdirectories = $false
$pomWatcher.NotifyFilter = [System.IO.NotifyFilters]'LastWrite, Size'
$pomWatcher.EnableRaisingEvents = $true

$prefix = "MachirikuWatch_$([guid]::NewGuid().ToString('N'))_"
$subs = @()

try {
    foreach ($pair in @(
        @{ W = $webappWatcher; Tag = 'Webapp' },
        @{ W = $javaWatcher; Tag = 'Java' }
    )) {
        foreach ($ev in @('Changed', 'Created', 'Deleted', 'Renamed')) {
            $subs += Register-ObjectEvent -InputObject $pair.W -EventName $ev -SourceIdentifier "$prefix$($pair.Tag)_$ev"
        }
    }
    $subs += Register-ObjectEvent -InputObject $pomWatcher -EventName Changed -SourceIdentifier "${prefix}Pom_Changed"

    Write-Host "自動デプロイ監視を開始しました（Ctrl+C で終了）" -ForegroundColor Green
    Write-Host "  監視対象: src/main/webapp, src/main/java, pom.xml" -ForegroundColor Gray
    Write-Host "  反映先  : $env:CATALINA_HOME (http://localhost:8080/machiriku/ および一時トンネル)" -ForegroundColor Gray

    if ($DeployOnStart) {
        Invoke-MachirikuDeploy -ChangedPaths @()
    }

    $pending = $false
    $lastChangeAt = [datetime]::MinValue
    $changedList = New-Object System.Collections.Generic.List[string]

    while ($true) {
        $queued = @(Get-Event | Where-Object { $_.SourceIdentifier -like "$prefix*" })
        foreach ($ev in $queued) {
            try {
                $fullPath = $ev.SourceEventArgs.FullPath
                if (-not (Test-IgnoredChange -FullPath $fullPath)) {
                    $rel = $fullPath.Replace($projectRoot, '').TrimStart('\', '/')
                    if (-not [string]::IsNullOrWhiteSpace($rel)) {
                        $changedList.Add($rel)
                    }
                    $pending = $true
                    $lastChangeAt = Get-Date
                }
            }
            finally {
                Remove-Event -EventIdentifier $ev.EventIdentifier -ErrorAction SilentlyContinue
            }
        }

        if ($pending -and (((Get-Date) - $lastChangeAt).TotalSeconds -ge $DebounceSeconds)) {
            $batch = $changedList.ToArray()
            $changedList.Clear()
            $pending = $false
            Invoke-MachirikuDeploy -ChangedPaths $batch
        }

        Start-Sleep -Milliseconds 300
    }
}
finally {
    foreach ($s in $subs) {
        Unregister-Event -SubscriptionId $s.Id -ErrorAction SilentlyContinue
        Remove-Job -Id $s.Id -Force -ErrorAction SilentlyContinue
    }
    $webappWatcher.Dispose()
    $javaWatcher.Dispose()
    $pomWatcher.Dispose()
}
