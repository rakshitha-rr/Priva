<#
extract_aadhaar.ps1
Usage:
  # Basic (no password)
  .\extract_aadhaar.ps1 -ZipPath C:\path\to\file.zip -OutDir C:\path\to\out

  # With 7zip and password
  .\extract_aadhaar.ps1 -ZipPath C:\path\to\file.zip -OutDir C:\path\to\out -Password 'yourpassword'

This script extracts the first XML file found inside the zip and attempts to parse it to confirm it's well-formed.
#>
param(
  [Parameter(Mandatory=$true)][string]$ZipPath,
  [Parameter(Mandatory=$true)][string]$OutDir,
  [string]$Password
)

if (-not (Test-Path $ZipPath)){
  Write-Error "Zip not found: $ZipPath"; exit 1
}

if (-not (Test-Path $OutDir)){
  New-Item -ItemType Directory -Path $OutDir | Out-Null
}

# If password provided, prefer 7z
function Use-7zip-Extract {
  param($zip,$out,$pwd)
  $seven = Get-Command 7z -ErrorAction SilentlyContinue
  if (-not $seven) { return $false }
  $args = @('x', "-o$out", "-y", "-bb3")
  if ($pwd) { $args += "-p$pwd" }
  $args += $zip
  & 7z @args
  return $true
}

if ($Password) {
  $ok = Use-7zip-Extract -zip $ZipPath -out $OutDir -pwd $Password
n  if (-not $ok) { Write-Warning "7z not found. Cannot extract password-protected zip. Install 7-Zip or supply an unencrypted zip."; exit 2 }
} else {
  try{
    Expand-Archive -LiteralPath $ZipPath -DestinationPath $OutDir -Force
  } catch {
    Write-Warning "Expand-Archive failed: trying 7z if available..."
    $ok = Use-7zip-Extract -zip $ZipPath -out $OutDir -pwd $null
    if (-not $ok){ Write-Error "Extraction failed and 7z not available."; exit 3 }
  }
}

# Find first XML
$xmlFile = Get-ChildItem -Path $OutDir -Recurse -Include *.xml | Select-Object -First 1
if (-not $xmlFile){ Write-Error "No XML file found inside extracted archive."; exit 4 }
Write-Host "Found XML: $($xmlFile.FullName)" -ForegroundColor Green

# Try to parse
try{
  $content = Get-Content -Raw -Path $xmlFile.FullName
  [xml]$doc = $content
  Write-Host "XML parsed successfully. Root node: $($doc.DocumentElement.Name)" -ForegroundColor Green
} catch {
  Write-Error "XML parse failed: $($_.Exception.Message)"
  exit 5
}

Write-Host "Extraction and validation complete. XML path: $($xmlFile.FullName)" -ForegroundColor Cyan
