const express = require('express');
const router = express.Router();
const SettingsController = require('../controllers/settings.controller');

// Get owner phone
router.get('/owner-phone', SettingsController.getOwnerPhone);

// Set owner phone
router.post('/owner-phone', SettingsController.setOwnerPhone);

// Get all settings
router.get('/', SettingsController.getAllSettings);

// Get pending OTP
router.get('/pending-otp', SettingsController.getPendingOTP);

module.exports = router;
