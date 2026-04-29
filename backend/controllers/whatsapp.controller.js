const whatsappService = require('../services/baileys-whatsapp.service');
const QRCode = require('qrcode');

class WhatsAppController {
  // Initialize WhatsApp connection (start QR code generation)
  static async connect(req, res) {
    try {
      // Check if already connected
      const status = whatsappService.getStatus();
      if (status.connected) {
        return res.status(200).json({
          success: true,
          message: 'WhatsApp already connected',
          data: { connected: true }
        });
      }

      // Start initialization (will generate QR)
      whatsappService.initialize().catch(err => {
        console.error('WhatsApp initialization error:', err);
      });

      // Wait a moment for QR generation
      await new Promise(resolve => setTimeout(resolve, 2000));

      return res.status(200).json({
        success: true,
        message: 'QR code generation started. Use /whatsapp/qr to get the QR code.',
        data: { connecting: true }
      });

    } catch (error) {
      console.error('Connect error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'CONNECTION_ERROR', message: 'Failed to start WhatsApp connection' }
      });
    }
  }

  // Get QR code for scanning
  static async getQRCode(req, res) {
    try {
      const status = whatsappService.getStatus();

      if (status.connected) {
        return res.status(200).json({
          success: true,
          message: 'Already connected',
          data: { connected: true, qr: null }
        });
      }

      if (!status.hasQR) {
        return res.status(200).json({
          success: true,
          data: { qr: null, waiting: true },
          message: 'Waiting for QR code. Ensure /whatsapp/connect was called.'
        });
      }

      // Generate QR code as data URL
      const qrDataURL = await QRCode.toDataURL(status.qr);

      return res.status(200).json({
        success: true,
        data: {
          connected: false,
          qr: qrDataURL,
          qrText: status.qr
        }
      });

    } catch (error) {
      console.error('Get QR error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to get QR code' }
      });
    }
  }

  // Get connection status
  static async getStatus(req, res) {
    try {
      const status = whatsappService.getStatus();
      const hasSession = whatsappService.hasSession();

      return res.status(200).json({
        success: true,
        data: {
          connected: status.connected,
          hasQR: status.hasQR,
          hasSession
        }
      });

    } catch (error) {
      console.error('Get status error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to get status' }
      });
    }
  }

  // Logout from WhatsApp
  static async logout(req, res) {
    try {
      await whatsappService.logout();

      return res.status(200).json({
        success: true,
        message: 'Logged out successfully'
      });

    } catch (error) {
      console.error('Logout error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'LOGOUT_ERROR', message: 'Failed to logout' }
      });
    }
  }

  // Send a test message
  static async sendTestMessage(req, res) {
    try {
      const { phone, message } = req.body;

      if (!phone) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Phone number is required' }
        });
      }

      const result = await whatsappService.sendMessage(
        phone,
        message || 'This is a test message from your Stock Management System!'
      );

      return res.status(200).json({
        success: true,
        message: 'Message sent successfully',
        data: result
      });

    } catch (error) {
      console.error('Send message error:', error);
      
      if (error.message.includes('not connected')) {
        return res.status(400).json({
          success: false,
          error: { code: 'NOT_CONNECTED', message: error.message }
        });
      }

      return res.status(500).json({
        success: false,
        error: { code: 'SEND_ERROR', message: 'Failed to send message' }
      });
    }
  }

  // Send receipt (used by checkout)
  static async sendReceipt(req, res) {
    try {
      const { phone, receiptData } = req.body;

      if (!phone || !receiptData) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Phone and receipt data are required' }
        });
      }

      const result = await whatsappService.sendReceipt(phone, receiptData);

      return res.status(200).json({
        success: true,
        message: 'Receipt sent successfully',
        data: result
      });

    } catch (error) {
      console.error('Send receipt error:', error);
      
      if (error.message.includes('not connected')) {
        return res.status(400).json({
          success: false,
          error: { code: 'NOT_CONNECTED', message: error.message }
        });
      }

      return res.status(500).json({
        success: false,
        error: { code: 'SEND_ERROR', message: 'Failed to send receipt' }
      });
    }
  }
}

module.exports = WhatsAppController;
