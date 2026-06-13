<#
PowerShell demo script for PrivaKYC backend evaluation.
Run from the backend folder while the server is running (`npm run dev`).
#>

$Base = 'http://localhost:5000'

function Show-Header($text){ Write-Host "`n=== $text ===`n" -ForegroundColor Cyan }
function Show-Result($obj){ if($null -eq $obj){ Write-Host "<no response>" -ForegroundColor Yellow } else { $s = $obj | ConvertTo-Json -Depth 6; Write-Host $s } }

Show-Header 'Health (root)'
try{ $r = Invoke-RestMethod -Uri "$Base/" -Method Get; Show-Result $r } catch { Write-Host $_.Exception.Message -ForegroundColor Red }

Show-Header 'API root'
try{ $r = Invoke-RestMethod -Uri "$Base/api" -Method Get; Show-Result $r } catch { Write-Host $_.Exception.Message -ForegroundColor Red }

Show-Header 'Routes'
try{ $r = Invoke-RestMethod -Uri "$Base/api/_routes" -Method Get; Show-Result $r } catch { Write-Host $_.Exception.Message -ForegroundColor Red }

# Register demo token
$ts = Get-Date -Format yyyyMMddHHmmss
$tokenId = "EVAL-DEMO-$ts"
Show-Header "Register demo token: $tokenId"
try{
    $body = @{ tokenId = $tokenId; proof = @{ over18 = $true } } | ConvertTo-Json -Depth 5
    $r = Invoke-RestMethod -Uri "$Base/api/algorand/register-token" -Method Post -Headers @{ 'Content-Type' = 'application/json' } -Body $body
    Show-Result $r
    if($r.mnemonic){ Write-Host "\nIMPORTANT: Save the mnemonic now (shown once):" -ForegroundColor Yellow; Write-Host $r.mnemonic -ForegroundColor Green }
    if($r.txId){ $txId = $r.txId } else { $txId = $null }
} catch { Write-Host $_.Exception.Message -ForegroundColor Red }

# Lookup transaction if available
if($txId){ Show-Header "Lookup transaction: $txId"; try{ $r2 = Invoke-RestMethod -Uri "$Base/api/algorand/tx/$txId" -Method Get; Show-Result $r2 } catch { Write-Host $_.Exception.Message -ForegroundColor Red } }

# Revoke demo token
Show-Header "Revoke token: $tokenId"
try{
    $body = @{ tokenId = $tokenId } | ConvertTo-Json
    $r3 = Invoke-RestMethod -Uri "$Base/api/algorand/revoke-token" -Method Post -Headers @{ 'Content-Type' = 'application/json' } -Body $body
    Show-Result $r3
} catch { Write-Host $_.Exception.Message -ForegroundColor Red }

Write-Host "`nDemo script finished. Use the nodemon terminal to show logs and DB (mongosh) to inspect the token document." -ForegroundColor Cyan
