PrivaKYC — Backend Complete Flow
================================

This document describes the complete backend flow for PrivaKYC, how to run it locally, the main API endpoints, the end-to-end registration and revocation process, demo helpers, and troubleshooting tips for an evaluation/demo.

1. Overview
-----------
- Server: Express (backend/src/app.js)
- Database: MongoDB (Mongoose)
- Blockchain: Algorand SDK helpers (backend/src/services/algorand/algorandService.js)
- Main controller: backend/src/controllers/algorand.controller.js
- Models: backend/src/models (Token and others)
- Demo UI: served from backend/src/public/demo.html at `/demo`
- Demo automation: backend/demo.ps1

2. Prerequisites
-----------------
- Node.js (16+ recommended)
- npm
- MongoDB connection URI (Atlas recommended)
- (Optional) Algorand indexer URL for transaction lookups (INDEXER_SERVER)

3. Environment
--------------
Copy `.env.example` to `.env` and update at minimum:
- MONGO_URI — your MongoDB connection string
- CLIENT_URL — optional, for frontend callbacks
- PORT — optional (default 4173)
- INDEXER_SERVER (optional) — e.g. https://testnet-idx.algonode.cloud

4. Start server
---------------
From the workspace root or inside the `backend` folder:

```powershell
cd backend
npm install
npm run dev
```

The server defaults to port 4173. If a frontend dev server is running on this port, stop it before starting the backend.

5. Important API endpoints
--------------------------
- GET `/` — root health
- GET `/api` — api root
- GET `/api/_routes` — list mounted routes (useful for judges)
- POST `/api/algorand/register-token` — register a KYC token (demo or real)
- POST `/api/algorand/build-register-txn` — build unsigned ASA creation txn (wallet flow)
- POST `/api/algorand/submit-register-txn` — submit signed txn from wallet
- GET `/api/algorand/tx/:txId` — lookup transaction (indexer)
- POST `/api/algorand/revoke-token` — revoke identity token
- POST `/api/algorand/emergency-revoke` — emergency revoke via recovery mnemonic

6. End-to-End Registration Flow (what happens internally)
---------------------------------------------------------
1. Client sends POST `/api/algorand/register-token` with JSON body containing `tokenId` and `proof`. Optionally `sender` and `signedTxn`.
2. Server computes `proofHash = sha256(JSON.stringify(proof))`. Only the hash is persisted — raw proof (PII) is not stored.
3. If `signedTxn` is present, server calls `submitSignedTxn()` (Algod client) and waits for confirmation. `txId` and `assetId` (ASA) are recorded.
4. If `signedTxn` is absent, server either returns a demo `txId` (demo mode) or performs sponsor-minting using a backend treasury account and records `registerTxId`.
5. Server generates a 15-word BIP39 mnemonic (recovery phrase) and returns it to the client exactly once for emergency revocation.
6. The token document is saved in MongoDB (Token collection) with `proofHash`, `registerTxId`, `assetId` (if created), `status`, and `revocation` fields.

7. Verifying Registration
-------------------------
- Use GET `/api/algorand/tx/:txId` to fetch transaction info from an indexer. Ensure `INDEXER_SERVER` is configured in `.env`.
- Inspect DB: use `mongosh` or Atlas UI to view `tokens` collection and confirm only `proofHash` is stored.

8. Revocation Flow
-------------------
- Normal revoke: POST `/api/algorand/revoke-token` with `{ tokenId, signedTxn? }`. The backend updates token status to `REVOKED`, sets `revokeTxId`, and triggers webhooks/email notifications.
- Emergency revoke: POST `/api/algorand/emergency-revoke` with `{ mnemonic }`. Backend finds the corresponding token by recoveryHash and marks it revoked immediately (demo simulates on‑chain actions).

9. Wallet Flow (user-signed)
----------------------------
1. Client calls POST `/api/algorand/build-register-txn` with `{ tokenId, proof, sender }` to get an unsigned txn (base64).
2. Client wallet (e.g., Pera) signs the unsigned txn and returns `signedTxn` (base64).
3. Client calls POST `/api/algorand/submit-register-txn` with `{ tokenId, proof, signedTxn }`. Backend processes as a real on-chain submission.

10. Demo Helpers (for evaluation)
--------------------------------
- Clickable UI: open `http://<your-ip>:4173/demo` in a browser while the server runs.
- Automated script: `backend/demo.ps1` — runs health → register → lookup → revoke and prints results.
- Cheat sheet: `backend/CHEAT-SHEET.md` for quick copy/paste commands.

11. Demo Commands (copy/paste)
-----------------------------
Health & routes
```powershell
Invoke-RestMethod -Uri 'http://localhost:4173/' -Method Get
Invoke-RestMethod -Uri 'http://localhost:4173/api' -Method Get
Invoke-RestMethod -Uri 'http://localhost:4173/api/_routes' -Method Get
```

Register (demo)
```powershell
Invoke-RestMethod -Uri 'http://localhost:4173/api/algorand/register-token' -Method Post \
  -Headers @{ 'Content-Type'='application/json' } \
  -Body (@{ tokenId='EVAL-DEMO-<TS>'; proof=@{ over18=$true } } | ConvertTo-Json -Depth 5)
```

Lookup
```powershell
Invoke-RestMethod -Uri "http://localhost:4173/api/algorand/tx/<txId>" -Method Get
```

Revoke
```powershell
Invoke-RestMethod -Uri 'http://localhost:4173/api/algorand/revoke-token' -Method Post \
  -Headers @{ 'Content-Type'='application/json' } \
  -Body (@{ tokenId='EVAL-DEMO-<TS>' } | ConvertTo-Json)
```

12. Files to show judges (open in editor during demo)
- backend/src/app.js — server entry and mounted routes
- backend/src/controllers/algorand.controller.js — registration and revoke logic
- backend/src/services/algorand/algorandService.js — Algod/Indexer helpers
- backend/src/models/Token.js — MongoDB Token schema
- backend/demo.ps1 — automated demo script
- backend/CHEAT-SHEET.md — quick commands
- backend/src/public/demo.html — clickable UI

13. Troubleshooting
-------------------
- Port conflict: backend defaults to 4173 — stop any frontend server on that port first.
- INDEXER_SERVER error: set `INDEXER_SERVER` in `.env` to a working indexer URL (e.g., `https://testnet-idx.algonode.cloud`).
- MongoDB connection issues: verify `MONGO_URI` is correct and network access is allowed.
- Nodemon logs: use the nodemon terminal to show runtime logs and webhook triggers.

14. Narrative lines (what to say during evaluation)
- "This backend connects to MongoDB and exposes REST APIs for registration, lookup and revocation."
- "We only store SHA-256 proof hashes; raw PII is never stored."
- "Registration returns a 15‑word recovery mnemonic exactly once for emergency revocation."
- "If a user doesn't sign, backend sponsor/demo path mints or simulates minting for evaluation."

15. Next steps (optional)
-------------------------
- Connect the frontend to the wallet signing flow (use `build-register-txn` + `submit-register-txn`).
- Replace demo sponsor mnemonic in production with a secure multi-sig treasury.
- Add indexer fallback and caching for high-frequency transaction lookups.

If you want, I can also convert this README into a one-page PDF or PNG flowchart suitable for printing or presenting to judges.
