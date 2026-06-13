Backend-only demo (no frontend)
================================

Quick: run the API server and show judges the raw backend flow (healthcheck → register token → lookup → revoke).

Prereqs
- Node.js installed
- MongoDB connection configured in `.env` (`MONGO_URI`)

Start server
------------
Open a PowerShell terminal in the `backend` folder and run:

```powershell
npm install
npm run dev
# or: npm start
```

If you prefer from workspace root:

```powershell
npm --prefix ./backend install
npm --prefix ./backend run dev
```

Required env (minimum)
- Copy `.env.example` → `.env` and set `MONGO_URI`, `CLIENT_URL`.
- If you want transaction lookup, add an indexer URL (example):
  `INDEXER_SERVER=https://testnet-idx.algonode.cloud`

Healthchecks
------------
```powershell
Invoke-RestMethod -Uri 'http://localhost:4173/' -Method Get
Invoke-RestMethod -Uri 'http://localhost:4173/api' -Method Get
Invoke-RestMethod -Uri 'http://localhost:4173/api/_routes' -Method Get
```

Demo flow (copy/paste)
---------------------
1) Register demo token (returns txId + 15-word mnemonic — SAVE IT NOW):

```powershell
Invoke-RestMethod -Uri 'http://localhost:4173/api/algorand/register-token' -Method Post \
  -Headers @{ 'Content-Type'='application/json' } \
  -Body (@{ tokenId='EVAL-DEMO-<TS>'; proof=@{ over18=$true } } | ConvertTo-Json -Depth 5)
```

2) Lookup transaction details (replace `<txId>`):

```powershell
Invoke-RestMethod -Uri "http://localhost:4173/api/algorand/tx/<txId>" -Method Get
```

3) Revoke token (demo revoke):

```powershell
Invoke-RestMethod -Uri 'http://localhost:4173/api/algorand/revoke-token' -Method Post \
  -Headers @{ 'Content-Type'='application/json' } \
  -Body (@{ tokenId='EVAL-DEMO-<TS>' } | ConvertTo-Json)

Note: Backend defaults to port 4173 so it can be used as the primary site (for example http://192.168.13.159:4173). If a frontend server is running on port 4173, stop it before starting the backend.
```

Notes for the demo
- The demo path simulates on-chain flows when no signed txn is supplied.
- The API stores only `proofHash` in DB — raw PII is not persisted.
- The 15-word mnemonic returned from `register-token` is shown exactly once; keep it safe.

Useful endpoints
- `GET /` — root health
- `GET /api` — api root
- `GET /api/_routes` — list mounted routes
- `POST /api/algorand/register-token` — demo registration
- `POST /api/algorand/build-register-txn` — build unsigned txn for wallet
- `POST /api/algorand/submit-register-txn` — submit signed txn
- `POST /api/algorand/revoke-token` — revoke

If you want, I can also:
- generate a one‑file PowerShell script that runs the demo steps automatically, or
- produce a single-page PDF cheat sheet you can present during evaluation.

--
File: README-DEMO.md
