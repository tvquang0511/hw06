$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $root "eshop-sut\backend"

Write-Host "Resetting database.sqlite to clean state..."
& git -C (Join-Path $root "eshop-sut") checkout -- backend/database.sqlite

Write-Host "Starting EShop backend server..."
$serverProc = Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory $backendDir -PassThru
Start-Sleep -Seconds 3

try {
    Write-Host "Running main Newman test suite..."
    & newman run (Join-Path $root "postman\eshop_hw06.postman_collection.json") `
        -e (Join-Path $root "postman\eshop_local.postman_environment.json") `
        -r "cli,htmlextra,json" `
        --reporter-htmlextra-export (Join-Path $root "postman\reports\newman_report.html") `
        --reporter-htmlextra-title "HW06 API Testing Report - Tran Vu Quang (23120346)" `
        --reporter-json-export (Join-Path $root "postman\reports\newman_results.json") `
        --suppress-exit-code

    Write-Host "`nRunning data-driven Newman test suite..."
    & newman run (Join-Path $root "postman\eshop_hw06_datadriven.postman_collection.json") `
        -e (Join-Path $root "postman\eshop_local.postman_environment.json") `
        -d (Join-Path $root "postman\data\login_domain_data.json") `
        -r "cli,htmlextra" `
        --reporter-htmlextra-export (Join-Path $root "postman\reports\newman_datadriven_report.html") `
        --reporter-htmlextra-title "HW06 Data-Driven Login Report - Tran Vu Quang (23120346)" `
        --suppress-exit-code
} finally {
    Write-Host "Stopping EShop backend server (PID: $($serverProc.Id))..."
    Stop-Process -Id $serverProc.Id -Force -ErrorAction SilentlyContinue
}
