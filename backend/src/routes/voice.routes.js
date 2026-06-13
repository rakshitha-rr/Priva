const express = require('express');
const router = express.Router();
const multer = require('multer');
const { generateVoiceChallenge, verifyVoiceAudio } = require('../modules/sponsor');

const upload = multer({ storage: multer.memoryStorage() });

// @route POST /api/voice/challenge
router.post('/challenge', async (req, res, next) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId is required' });
    }

    const challenge = generateVoiceChallenge(userId);

    res.status(200).json({
      success: true,
      challenge,
      message: 'Please read this 4-digit code clearly.',
    });
  } catch (error) {
    next(error);
  }
});

// @route POST /api/voice/verify
// Accepts either multipart file (`audio`) or base64 body (`audioBase64`) for compatibility.
router.post('/verify', upload.single('audio'), async (req, res, next) => {
  try {
    const { userId, fallbackTranscript, audioBase64 } = req.body;
    const file = req.file;

    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId is required' });
    }

    // Verbose logging for debugging failing verify cases
    try {
      console.log(`[voice.verify.request] userId=${userId} fallbackTranscriptLen=${fallbackTranscript?fallbackTranscript.length:0} audioBase64Len=${audioBase64?audioBase64.length:0} filePresent=${file?true:false} fileSize=${file && file.size?file.size:file && file?.buffer ? file.buffer.length : 0}`);
    } catch (e) { console.warn('Logging failure', e); }

    let audioBuffer = null;
    let mimetype = 'audio/webm';

    if (file?.buffer) {
      audioBuffer = file.buffer;
      mimetype = file.mimetype || mimetype;
    } else if (audioBase64) {
      audioBuffer = Buffer.from(audioBase64, 'base64');
    }

    if (!audioBuffer) {
      return res.status(400).json({ success: false, message: 'audio file or audioBase64 is required' });
    }

    const result = await verifyVoiceAudio(userId, audioBuffer, mimetype, fallbackTranscript);

    try {
      console.log(`[voice.verify.result] userId=${userId} verified=${result.verified} riskScore=${result.riskScore} transcriptLen=${result.transcript?result.transcript.length:0}`);
      if (result.transcript) console.log(`[voice.verify.transcript] ${result.transcript.slice(0,200)}`);
    } catch (e) { console.warn('Result logging failed', e); }

    res.status(200).json({
      success: true,
      verified: result.verified,
      transcript: result.transcript,
      riskScore: result.riskScore,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

