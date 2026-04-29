const SettingsModel = require('../models/settings.model');

class SettingsController {
  // Get owner settings (LID primary, phone optional)
  static async getOwnerPhone(req, res) {
    try {
      const ownerLid = await SettingsModel.getOwnerLid();
      const ownerPhone = await SettingsModel.getOwnerPhone();

      return res.status(200).json({
        success: true,
        data: { ownerLid: ownerLid || null, ownerPhone: ownerPhone || null }
      });
    } catch (error) {
      console.error('Get owner settings error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to get owner settings' }
      });
    }
  }

  // Set owner (LID required, phone optional for extra details)
  static async setOwnerPhone(req, res) {
    try {
      const { lid, phone } = req.body;

      if (!lid || (typeof lid === 'string' && lid.trim().length < 10)) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Owner LID is required (min 10 chars, e.g. 193295372308564 or 193295372308564@lid)' }
        });
      }

      const lidValue = typeof lid === 'string' ? lid.trim() : String(lid);
      const formattedLid = lidValue.includes('@lid') ? lidValue : `${lidValue.replace(/\D/g, '')}@lid`;

      await SettingsModel.setOwnerLid(formattedLid);
      if (phone && String(phone).trim().length >= 10) {
        await SettingsModel.setOwnerPhone(String(phone).trim());
      }

      return res.status(200).json({
        success: true,
        message: 'Owner mobile updated successfully',
        data: { ownerLid: formattedLid, ownerPhone: phone?.trim() || null }
      });
    } catch (error) {
      console.error('Set owner error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to set owner' }
      });
    }
  }

  // Get all settings
  static async getAllSettings(req, res) {
    try {
      const settings = await SettingsModel.getAll();
      
      return res.status(200).json({
        success: true,
        data: settings
      });
    } catch (error) {
      console.error('Get settings error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to get settings' }
      });
    }
  }

  // Get pending OTP for display
  static async getPendingOTP(req, res) {
    try {
      // Check for SETUP OTP
      const setupOtpData = await SettingsModel.get('pending_setup_otp');
      const setupPhoneData = await SettingsModel.get('pending_setup_phone');
      const setupTimestampData = await SettingsModel.get('pending_setup_timestamp');
      
      // Check for RESET OTP
      const resetOtpData = await SettingsModel.get('pending_reset_otp');
      const resetTimestampData = await SettingsModel.get('pending_reset_timestamp');
      
      const now = Date.now();
      
      // Process SETUP OTP
      if (setupOtpData && setupPhoneData) {
        const setupTime = parseInt(setupTimestampData?.value || '0');
        const isExpired = now - setupTime > 5 * 60 * 1000;
        
        if (!isExpired) {
          return res.status(200).json({
            success: true,
            data: {
              hasPending: true,
              type: 'setup',
              otp: setupOtpData.value,
              phone: setupPhoneData.value,
              expiresAt: new Date(setupTime + 5 * 60 * 1000).toISOString()
            }
          });
        }
      }
      
      // Process RESET OTP
      if (resetOtpData) {
        const resetTime = parseInt(resetTimestampData?.value || '0');
        const isExpired = now - resetTime > 5 * 60 * 1000;
        
        if (!isExpired) {
          return res.status(200).json({
            success: true,
            data: {
              hasPending: true,
              type: 'reset',
              otp: resetOtpData.value,
              expiresAt: new Date(resetTime + 5 * 60 * 1000).toISOString()
            }
          });
        }
      }
      
      return res.status(200).json({
        success: true,
        data: { hasPending: false }
      });
    } catch (error) {
      console.error('Get pending OTP error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to get pending OTP' }
      });
    }
  }
}

module.exports = SettingsController;
