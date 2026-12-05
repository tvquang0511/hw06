$root = Split-Path -Parent $PSScriptRoot
& git -C (Join-Path $root "eshop-sut") checkout -- backend/database.sqlite
$p = Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory (Join-Path $root "eshop-sut\backend") -PassThru
Start-Sleep -Seconds 3
try {
    & newman run (Join-Path $root "postman\eshop_hw06_ci.postman_collection.json") -e (Join-Path $root "postman\eshop_local.postman_environment.json") -r "cli,htmlextra" --reporter-htmlextra-export (Join-Path $root "postman\reports\ci_report_local.html") --silent
    Write-Host "NEWMAN_EXIT=$LASTEXITCODE"
} finally { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
