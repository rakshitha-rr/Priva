const express = require('express');
const crypto = require('crypto');
const bip39 = require('bip39');
const app = express();
app.use(express.json());

const PORT = process.env.SANDBOX_PORT || 4174;

// In-memory store
const tokens = new Map(); // tokenId -> tokenObj
const txIndex = new Map(); // txId -> transactionInfo
const otps = new Map(); // aadhaarHash -> { code, expires }
const liveness = new Map(); // aadhaarHash -> { challenge, expires }

function makeTxId() { return 'TX_SANDBOX_' + crypto.randomBytes(6).toString('hex').toUpperCase(); }

function hashProof(proof) {
  return crypto.createHash('sha256').update(JSON.stringify(proof)).digest('hex');
}

app.get('/', (req, res) => res.send('PrivaKYC Sandbox Backend running'));

app.get('/api', (req, res) => res.json({ success: true, message: 'PrivaKYC Sandbox API' }));

app.get('/api/_routes', (req, res) => {
  res.json({ success: true, routes: [
    { method: 'POST', path: '/api/algorand/register-token' },
    { method: 'GET', path: '/api/algorand/tx/:txId' },
    { method: 'POST', path: '/api/algorand/revoke-token' }
  ]});
});

// Register token (demo/sandbox)
app.post('/api/algorand/register-token', (req, res) => {
  const { tokenId, proof, sender } = req.body || {};
  if (!tokenId || !proof) return res.status(400).json({ success: false, message: 'tokenId and proof required' });

  const proofHash = hashProof(proof);
  const txId = makeTxId();
  const mnemonic = bip39.generateMnemonic(160);

  const token = {
    tokenId,
    proofHash,
    status: 'ACTIVE',
    registerTxId: txId,
    mnemonic,
    createdAt: new Date().toISOString()
  };

  tokens.set(tokenId, token);
  txIndex.set(txId, { txId, tokenId, createdAt: token.createdAt, sandbox: true });

  res.json({ success: true, message: 'Sandbox token registered', txId, mnemonic, storedData: { tokenId, proofHash } });
});

// OTP simulation endpoints (sandbox)
function makeOtpCode(){ return Math.floor(100000 + Math.random()*900000).toString(); }

app.post('/api/sandbox/request-otp', (req, res)=>{
  const { aadhaar, aadhaarHash } = req.body || {};
  if(!aadhaar && !aadhaarHash) return res.status(400).json({ success:false, message: 'aadhaar or aadhaarHash required' });
  const hash = aadhaarHash || require('crypto').createHash('sha256').update(String(aadhaar)).digest('hex');
  const code = makeOtpCode();
  const expires = Date.now() + (5*60*1000);
  otps.set(hash, { code, expires });
  // In a real system we'd SMS the code; in sandbox return it for testing.
  res.json({ success:true, message:'OTP generated (sandbox)', aadhaarHash: hash, code, expires });
});

app.post('/api/sandbox/verify-otp', (req, res)=>{
  const { aadhaar, aadhaarHash, code } = req.body || {};
  if(!code) return res.status(400).json({ success:false, message:'code required' });
  if(!aadhaar && !aadhaarHash) return res.status(400).json({ success:false, message:'aadhaar or aadhaarHash required' });
  const hash = aadhaarHash || require('crypto').createHash('sha256').update(String(aadhaar)).digest('hex');
  const entry = otps.get(hash);
  if(!entry) return res.status(404).json({ success:false, message:'No OTP requested for this Aadhaar' });
  if(Date.now() > entry.expires) return res.status(400).json({ success:false, message:'OTP expired' });
  if(entry.code !== String(code)) return res.status(400).json({ success:false, message:'Invalid OTP' });
  // mark consumed
  otps.delete(hash);
  res.json({ success:true, message:'OTP verified', aadhaarHash: hash });
});

app.get('/api/sandbox/otps', (req,res)=>{ res.json({ success:true, otps: Array.from(otps.entries()).map(([h,v])=>({ aadhaarHash:h, ...v })) }); });

// Liveness simulation endpoints
function makeChallenge(){ return crypto.randomBytes(8).toString('hex'); }

app.post('/api/sandbox/liveness/request', (req,res)=>{
  const { aadhaar, aadhaarHash } = req.body || {};
  if(!aadhaar && !aadhaarHash) return res.status(400).json({ success:false, message:'aadhaar or aadhaarHash required' });
  const hash = aadhaarHash || crypto.createHash('sha256').update(String(aadhaar)).digest('hex');
  const challenge = makeChallenge();
  const expires = Date.now() + (2*60*1000);
  liveness.set(hash, { challenge, expires });
  // In real system we'd return challenge to client to sign/capture; sandbox returns it
  res.json({ success:true, message:'Liveness challenge created (sandbox)', aadhaarHash: hash, challenge, expires });
});

app.post('/api/sandbox/liveness/verify', (req,res)=>{
  const { aadhaar, aadhaarHash, challenge, selfieBase64 } = req.body || {};
  // For sandbox integrity require the Aadhaar value to be provided so we can recompute the hash server-side
  if(!aadhaar) return res.status(400).json({ success:false, message:'aadhaar required (do not send only aadhaarHash)' });
  if(!challenge) return res.status(400).json({ success:false, message:'challenge required' });
  if(!selfieBase64) return res.status(400).json({ success:false, message:'selfieBase64 required' });
  const hash = crypto.createHash('sha256').update(String(aadhaar)).digest('hex');
  // if aadhaarHash provided, ensure it matches the recomputed hash
  if(aadhaarHash && aadhaarHash !== hash) return res.status(400).json({ success:false, message:'Provided aadhaarHash does not match aadhaar' });
  const entry = liveness.get(hash);
  if(!entry) return res.status(404).json({ success:false, message:'No liveness requested for this Aadhaar' });
  if(Date.now() > entry.expires) return res.status(400).json({ success:false, message:'Liveness challenge expired' });
  if(entry.challenge !== challenge) return res.status(400).json({ success:false, message:'Invalid challenge' });
  // crude selfie validation: ensure base64 length is large enough
  const size = selfieBase64.length;
  if(size < 1000) return res.status(400).json({ success:false, message:'Selfie image too small or not provided' });
  // success: consume challenge
  liveness.delete(hash);
  res.json({ success:true, message:'Liveness verified (sandbox)', aadhaarHash: hash, imageSize: size });
});

app.get('/api/sandbox/liveness', (req,res)=>{ res.json({ success:true, entries: Array.from(liveness.entries()).map(([h,v])=>({ aadhaarHash:h, ...v })) }); });

app.get('/api/algorand/tx/:txId', (req, res) => {
  const tx = txIndex.get(req.params.txId);
  if (!tx) return res.status(404).json({ success: false, message: 'Transaction not found in sandbox' });
  res.json({ success: true, transaction: tx });
});

app.post('/api/algorand/revoke-token', (req, res) => {
  const { tokenId } = req.body || {};
  if (!tokenId) return res.status(400).json({ success: false, message: 'tokenId required' });
  const token = tokens.get(tokenId);
  if (!token) return res.status(404).json({ success: false, message: 'Token not found' });
  token.status = 'REVOKED';
  token.revokeTxId = makeTxId();
  token.revokedAt = new Date().toISOString();
  tokens.set(tokenId, token);
  res.json({ success: true, message: 'Token revoked in sandbox', tokenId, revokeTxId: token.revokeTxId });
});

app.get('/api/sandbox/tokens', (req, res) => {
  res.json({ success: true, tokens: Array.from(tokens.values()) });
});

app.listen(PORT, () => {
  console.log(`PrivaKYC Sandbox server listening on http://localhost:${PORT}`);
  console.log('Endpoints: POST /api/algorand/register-token, GET /api/algorand/tx/:txId, POST /api/algorand/revoke-token');
});

module.exports = app;
