const express = require('express');
const router = express.Router();
const WhatsAppController = require('../controllers/whatsapp.controller');

// Connect to WhatsApp (start QR generation)
router.post('/connect', WhatsAppController.connect);

// Get QR code for scanning
router.get('/qr', WhatsAppController.getQRCode);

// Get connection status
router.get('/status', WhatsAppController.getStatus);

// Logout from WhatsApp
router.post('/logout', WhatsAppController.logout);

// Send test message
router.post('/send-test', WhatsAppController.sendTestMessage);

// Send receipt (internal use by checkout)
router.post('/send-receipt', WhatsAppController.sendReceipt);

module.exports = router;
