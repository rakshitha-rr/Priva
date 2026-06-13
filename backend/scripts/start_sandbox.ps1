<#
Start the in-memory sandbox server for PrivaKYC.
Run this from any PowerShell prompt.
#>

Set-Location -Path (Split-Path -Path $MyInvocation.MyCommand.Definition -Parent)
Write-Host "Starting PrivaKYC Sandbox..." -ForegroundColor Cyan
node "..\sandbox_server.js"
