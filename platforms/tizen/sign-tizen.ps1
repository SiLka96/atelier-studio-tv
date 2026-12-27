param(
    [Parameter(Mandatory = $false)]
    [string]$ProfileName = "AtelierSamsungProfile",

    [Parameter(Mandatory = $false)]
    [string]$WidgetPath = "releases\AtelierStudio-2.1.0.wgt",

    [Parameter(Mandatory = $false)]
    [string]$OutputDir = "releases"
)

$ErrorActionPreference = "Stop"

Write-Host "=== Atelier Studio Pro v2.1.0 — Tizen Widget Signer ===" -ForegroundColor Cyan

# Locate tizen CLI
$tizenCmd = Get-Command tizen -ErrorAction SilentlyContinue
if (-not $tizenCmd) {
    $candidates = @(
        "C:\tizen-studio\tools\ide\bin\tizen.bat",
        "$env:USERPROFILE\tizen-studio\tools\ide\bin\tizen.bat"
    )
    foreach ($c in $candidates) {
        if (Test-Path $c) {
            $tizenCmd = $c
            break
        }
    }
}

if (-not $tizenCmd) {
    Write-Warning "Tizen Studio CLI ('tizen') not found in PATH or standard directories."
    Write-Host ""
    Write-Host "Setup steps:" -ForegroundColor Yellow
    Write-Host "  1. Install Tizen Studio + TV Extension (Samsung Certificate Extension)."
    Write-Host "  2. Open Tizen Studio -> Tools -> Certificate Manager."
    Write-Host "  3. Create a Samsung Certificate Profile (Author + Distributor certificates)."
    Write-Host "     Name it '$ProfileName' (or pass -ProfileName <YourProfile>)."
    Write-Host "  4. Re-run this script:"
    Write-Host "     .\platforms\tizen\sign-tizen.ps1 -ProfileName $ProfileName"
    exit 1
}

if (-not (Test-Path $WidgetPath)) {
    Write-Error "Widget file not found: $WidgetPath. Run 'python scripts/build-all-releases.py' first."
    exit 1
}

if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$tizenExe = if ($tizenCmd -is [string]) { $tizenCmd } else { $tizenCmd.Source }
Write-Host "Using Tizen CLI : $tizenExe"
Write-Host "Signing profile : $ProfileName"
Write-Host "Input widget    : $WidgetPath"
Write-Host "Output directory: $OutputDir"

& $tizenExe package -t wgt -s $ProfileName -o $OutputDir -- $WidgetPath
if ($LASTEXITCODE -ne 0) {
    Write-Error "Tizen signing failed (exit code $LASTEXITCODE). Verify that profile '$ProfileName' exists in Samsung Certificate Manager."
    exit $LASTEXITCODE
}

Write-Host "SUCCESS: Signed .wgt package written to $OutputDir" -ForegroundColor Green
