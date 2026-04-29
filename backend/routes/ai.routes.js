const express = require('express');
const router = express.Router();
const AIController = require('../controllers/ai.controller');
const multer = require('multer');

const upload = multer({ storage: multer.memoryStorage() });

// AI health / status
router.get('/status', AIController.status);

// Analyze image
router.post('/analyze-image', AIController.analyzeImage);

// AI chat
router.post('/chat', AIController.chat);

// Transcribe audio
router.post('/transcribe', upload.single('audio'), AIController.transcribeAudio);

module.exports = router;
