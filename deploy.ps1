$root    = Split-Path -Parent $MyInvocation.MyCommand.Path
$front   = Join-Path $root "frontend"
$apiPath = Join-Path $root "backend\src\SmartTransportDispatch.API"
$www     = Join-Path $apiPath "wwwroot"
$out     = Join-Path $root "Deploy"

Write-Host "[1/4] Compilando frontend..." -ForegroundColor Yellow
Set-Location $front
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR: npm run build fallo" -ForegroundColor Red; exit 1 }

Write-Host "[2/4] Copiando a wwwroot..." -ForegroundColor Yellow
if (Test-Path $www) { Remove-Item $www -Recurse -Force }
New-Item -ItemType Directory -Path $www | Out-Null
Copy-Item -Recurse (Join-Path $front "dist\*") $www

Write-Host "[3/4] Publicando backend self-contained..." -ForegroundColor Yellow
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
Set-Location $apiPath
dotnet publish -c Release -r win-x64 --self-contained true -o $out /p:EnvironmentName=Production
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR: dotnet publish fallo" -ForegroundColor Red; exit 1 }

Set-Location $root
Write-Host "[4/4] Listo. Carpeta: $out" -ForegroundColor Green
Write-Host "En el servidor corre: .\SmartTransportDispatch.API.exe" -ForegroundColor Cyan
