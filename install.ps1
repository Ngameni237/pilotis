# Installation de Pilotis (Windows 10/11).
$ErrorActionPreference = 'Stop'
$Source = Split-Path -Parent $PSScriptRoot
$Target = Join-Path $env:LOCALAPPDATA 'Pilotis'
function Test-NodeOk {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { return $false }
  $p = ((& node -v) -replace '^v', '').Split('.') | ForEach-Object { [int]$_ }
  return ($p[0] -gt 22) -or ($p[0] -eq 22 -and $p[1] -ge 13)
}
Write-Host '==> Vérification de Node.js'
if (-not (Test-NodeOk)) {
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { throw 'Installez Node.js LTS depuis https://nodejs.org puis relancez.' }
  winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements --silent
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
  if (-not (Test-NodeOk)) { throw "Node.js n'a pas pu être installé. Installez-le depuis https://nodejs.org puis relancez." }
}
Write-Host "==> Copie dans $Target"
New-Item -ItemType Directory -Force -Path (Join-Path $Target 'data') | Out-Null
$app = Join-Path $Target 'app'
if (Test-Path $app) { Remove-Item -Recurse -Force $app }
New-Item -ItemType Directory -Force -Path $app | Out-Null
foreach ($item in 'server', 'modules', 'public', 'package.json') { Copy-Item -Recurse -Force (Join-Path $Source $item) $app }

$launcher = Join-Path $Target 'Lancer.bat'
$demo = Join-Path $Target 'Demonstration.bat'
$common = @'
@echo off
title Pilotis
cd /d "%~dp0app"
set PORT=3000
set HOST=127.0.0.1
set DATA_DIR=%~dp0data
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
echo Pilotis : ne fermez pas cette fenetre tant que vous utilisez l'application.
'@
Set-Content -Path $launcher -Encoding ASCII -Value ($common + "set MODE=production`r`nnode --disable-warning=ExperimentalWarning server\index.js`r`npause")
Set-Content -Path $demo -Encoding ASCII -Value ($common + "set MODE=demo`r`nset DB_FILE=%~dp0data\demo.db`r`nnode --disable-warning=ExperimentalWarning server\index.js`r`npause")

$shell = New-Object -ComObject WScript.Shell
foreach ($folder in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))) {
  $lnk = $shell.CreateShortcut((Join-Path $folder 'Pilotis.lnk'))
  $lnk.TargetPath = $launcher; $lnk.WorkingDirectory = $Target
  $lnk.IconLocation = "$env:SystemRoot\System32\shell32.dll,13"; $lnk.Save()
}
Write-Host '==> Démarrage'
Start-Process -FilePath $launcher -WorkingDirectory $Target
Write-Host 'Installation terminée. Pilotis s''ouvre dans votre navigateur.' -ForegroundColor Green
