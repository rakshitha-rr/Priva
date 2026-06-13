PrivaKYC Backend — Quick Cheat Sheet
====================================

Purpose: show judges a backend-only flow (no frontend) demonstrating secure proof handling, minting (demo), lookup and revocation.

Quick steps (copy/paste)

1) Start server (backend folder)

```powershell
npm install
npm run dev
```

2) Open a new PowerShell tab and run the demo script (recommended)

```powershell
cd backend
.\demo.ps1
```

3) Manual commands (if you prefer to run individually)

- Health

```powershell
Invoke-RestMethod -Uri 'http://localhost:4173/' -Method Get
Invoke-RestMethod -Uri 'http://localhost:4173/api' -Method Get
Invoke-RestMethod -Uri 'http://localhost:4173/api/_routes' -Method Get
```

- Register demo token (returns txId + 15-word mnemonic — SAVE IT NOW)

```powershell
Invoke-RestMethod -Uri 'http://localhost:4173/api/algorand/register-token' -Method Post -Headers @{ 'Content-Type'='application/json' } -Body (@{ tokenId='EVAL-DEMO-<TS>'; proof=@{ over18=$true } } | ConvertTo-Json -Depth 5)
```

- Lookup transaction

```powershell
Invoke-RestMethod -Uri 'http://localhost:4173/api/algorand/tx/<txId>' -Method Get
```

- Revoke token

```powershell
Invoke-RestMethod -Uri 'http://localhost:4173/api/algorand/revoke-token' -Method Post -Headers @{ 'Content-Type'='application/json' } -Body (@{ tokenId='EVAL-DEMO-<TS>' } | ConvertTo-Json)
```

Files to show the judges

- `src/app.js` — server entry & mounted routes
- `src/controllers/algorand.controller.js` — register/revoke logic
- `src/services/algorand/algorandService.js` — Algorand helpers
- `backend/README-DEMO.md` and `backend/CHEAT-SHEET.md` — demo instructions
- `backend/demo.ps1` — automated demo script

Talking points (30–60 seconds each)

- Privacy: we store only `proofHash`, not raw PII.
- Recovery: 15-word mnemonic returned exactly once for emergency revocation.
- Demo fallback: when wallet signing isn't used, backend simulates on-chain minting for evaluation.
- Extensibility: `build-register-txn` + `submit-register-txn` enable real wallet flows later.

Backup options

- Use `http://localhost:4173/demo` (clickable web UI) to run the same actions from a browser.
- Pre-record a short terminal screencast (I can generate an example script you can run and record).

Good luck — tell me if you want a short PDF version of this cheat sheet or a recorded demo video file.
