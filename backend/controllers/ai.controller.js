const AIService = require('../services/ai.service');
const axios = require('axios');
const { pipeline } = require('@xenova/transformers');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');
const crypto = require('crypto');

const OLLAMA_BASE = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen3:4b';

let transcriber = null;

class AIController {
  // ── Health / Status check ────────────────────────────────────────────────
  static async status(req, res) {
    const result = { ollamaOnline: false, modelAvailable: false, model: OLLAMA_MODEL, ollamaUrl: OLLAMA_BASE };
    try {
      // Is Ollama reachable?
      await axios.get(`${OLLAMA_BASE}/api/tags`, { timeout: 4000 });
      result.ollamaOnline = true;

      // Is the model pulled?
      const tagsRes = await axios.get(`${OLLAMA_BASE}/api/tags`, { timeout: 4000 });
      const models = tagsRes.data?.models || [];
      result.modelAvailable = models.some(m =>
        m.name === OLLAMA_MODEL || m.name.startsWith(OLLAMA_MODEL.split(':')[0])
      );
      result.availableModels = models.map(m => m.name);

      return res.status(200).json({ success: true, data: result });
    } catch (err) {
      return res.status(200).json({ success: true, data: result }); // always 200 — UI decides what to do
    }
  }

  // ── Analyze image ────────────────────────────────────────────────────────
  static async analyzeImage(req, res) {
    try {
      const { image, prompt = 'Analyze this retail shelf image and count all visible products' } = req.body;
      if (!image) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Image is required' } });
      }
      const startTime = Date.now();
      const result = await AIService.analyzeImage(image, prompt);
      return res.status(200).json({ success: true, data: result, processing_time_ms: Date.now() - startTime });
    } catch (error) {
      console.error('Image analysis error:', error);
      return res.status(500).json({ success: false, error: { code: 'AI_ERROR', message: 'Image analysis failed' } });
    }
  }

  // ── Agentic POS Chat ─────────────────────────────────────────────────────
  static async chat(req, res) {
    try {
      const { message, history = [] } = req.body;
      if (!message || !message.trim()) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Message is required' } });
      }

      const startTime = Date.now();
      const result = await AIService.chatWithPOS(message.trim(), history);

      return res.status(200).json({
        success: true,
        data: {
          reply: result.reply,
          toolsUsed: result.toolsUsed,
          processingMs: Date.now() - startTime,
        },
      });

    } catch (error) {
      console.error('AI chat error:', error.message);

      if (error.message === 'OLLAMA_OFFLINE') {
        return res.status(503).json({
          success: false,
          error: { code: 'OLLAMA_OFFLINE', message: 'Ollama is not running. Run `ollama serve` in a terminal.' },
        });
      }
      if (error.message === 'MODEL_NOT_FOUND') {
        return res.status(503).json({
          success: false,
          error: { code: 'MODEL_NOT_FOUND', model: OLLAMA_MODEL, message: `Model "${OLLAMA_MODEL}" is not pulled. Run \`ollama pull ${OLLAMA_MODEL}\`.` },
        });
      }
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        return res.status(504).json({
          success: false,
          error: { code: 'TIMEOUT', message: 'The AI took too long to respond. Try a shorter question or check if the model is loaded.' },
        });
      }

      return res.status(500).json({
        success: false,
        error: { code: 'AI_ERROR', message: error.message || 'Chat failed. Please try again.' },
      });
    }
  }

  // ── Internal Audio Transcription Helper ──────────────────────────────────
  static async transcribeInternalBuffer(buffer, extension = 'webm') {
    const tempId = crypto.randomUUID();
    const inputPath = path.join(os.tmpdir(), `${tempId}.${extension}`);
    const outputPath = path.join(os.tmpdir(), `${tempId}.raw`);

    try {
      // Initialize transcriber once on first use
      if (!transcriber) {
        transcriber = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en');
      }

      fs.writeFileSync(inputPath, buffer);

      // Convert uploaded audio to 16kHz Float32 PCM (raw)
      execSync(`ffmpeg -y -i "${inputPath}" -f f32le -ac 1 -ar 16000 "${outputPath}"`, { stdio: 'ignore' });
      
      const pcmBuffer = fs.readFileSync(outputPath);
      
      // Clean up immediately after reading
      fs.unlinkSync(inputPath);
      fs.unlinkSync(outputPath);

      // Create Float32Array securely bridging Node Buffer to TypedArray
      const audioData = new Float32Array(pcmBuffer.buffer, pcmBuffer.byteOffset, pcmBuffer.length / 4);

      const output = await transcriber(audioData);
      return output.text;
    } catch (err) {
      // Fallback cleanup in case of error
      if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
      if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
      throw err;
    }
  }

  // ── Transcribe Audio (Local Whisper) ─────────────────────────────────────
  static async transcribeAudio(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: { message: 'No audio file provided' } });
      }

      const tempId = crypto.randomUUID();
      const startTime = Date.now();
      const text = await AIController.transcribeInternalBuffer(req.file.buffer, 'webm');

      return res.status(200).json({
        success: true,
        data: { text, processingMs: Date.now() - startTime }
      });
    } catch (error) {
      console.error('Audio transcription error:', error);
      return res.status(500).json({ success: false, error: { message: error.message || 'Transcription failed' } });
    }
  }
}

module.exports = AIController;
