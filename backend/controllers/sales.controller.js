const SaleModel = require('../models/sale.model');
const WhatsAppService = require('../services/whatsapp.service');
const baileysWhatsApp = require('../services/baileys-whatsapp.service');
const PDFReceiptService = require('../services/pdf-receipt.service');

class SalesController {
  // Create sale and generate WhatsApp receipt
  static async checkout(req, res) {
    try {
      const { cart, phone, total, customerName, paymentMode } = req.body;
      
      // Validate input
      if (!cart || !Array.isArray(cart) || cart.length === 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Cart is required and must not be empty' }
        });
      }
      
      if (!phone || phone.length < 10) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Valid phone number is required' }
        });
      }
      
      if (!total || total <= 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Valid total amount is required' }
        });
      }
      
      // Generate invoice number
      const invoiceNumber = WhatsAppService.generateInvoiceNumber();
      
      // Save sale to database
      const sale = await SaleModel.create({
        customerPhone: phone,
        customerName: customerName || null,
        totalAmount: total,
        paymentMode: paymentMode || 'CASH',
        items: cart,
        gstAmount: 0, 
        discountAmount: 0,
        invoiceNumber
      });
      
      // Try to send via Baileys if connected
      let messageSent = false;
      let waLink = null;
      
      const receiptData = {
        cart,
        total,
        customerName,
        customerPhone: phone,
        invoiceNumber,
        paymentMode: paymentMode || 'CASH',
        date: new Date().toLocaleString('en-IN')
      };

      const SettingsModel = require('../models/settings.model');
      const ownerLid = await SettingsModel.getOwnerLid();
      const ownerPhone = await SettingsModel.getOwnerPhone();
      const ownerJid = ownerLid || ownerPhone;

      const baileysStatus = baileysWhatsApp.getStatus();
      if (baileysStatus.connected) {
        try {
          await baileysWhatsApp.sendReceipt(phone, receiptData, {
            alsoSendToOwner: ownerJid || undefined
          });
          messageSent = true;
          console.log('✅ PDF Receipt sent via Baileys WhatsApp');
        } catch (error) {
          console.error('Failed to send via Baileys:', error.message);
          const receiptMessage = WhatsAppService.generateReceipt({ cart, phone, total, customerName, invoiceNumber, paymentMode });
          waLink = WhatsAppService.generateLink(phone, receiptMessage);
        }
      } else {
        const receiptMessage = WhatsAppService.generateReceipt({ cart, phone, total, customerName, invoiceNumber, paymentMode });
        waLink = WhatsAppService.generateLink(phone, receiptMessage);
      }

      // Text alert to owner (in addition to PDF)
      if (baileysStatus.connected && ownerJid) {
        try {
          const WhatsAppCommandHandler = require('../services/whatsapp-command.service');
          const notification = WhatsAppCommandHandler.generateSaleNotification({
            cart,
            total,
            customerName,
            customerPhone: phone,
            invoiceNumber
          });
          await baileysWhatsApp.sendMessage(ownerJid, notification);
          console.log('✅ Sale notification sent to owner');
        } catch (error) {
          console.error('Failed to send owner notification:', error.message);
        }
      }
      
      return res.status(201).json({
        success: true,
        message: messageSent ? 'Sale recorded and receipt sent!' : 'Sale recorded successfully',
        data: {
          sale,
          waLink: messageSent ? null : waLink,
          messageSent,
          invoiceNumber,
          pdfUrl: `/receipts/${PDFReceiptService.generateFilename(invoiceNumber)}`
        }
      });
      
    } catch (error) {
      console.error('Checkout error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to process checkout' }
      });
    }
  }

  // Get recent sales
  static async getRecent(req, res) {
    try {
      const { limit = 50 } = req.query;
      const parsedLimit = Math.min(parseInt(limit), 100);
      
      const sales = await SaleModel.findRecent(parsedLimit);
      
      return res.status(200).json({
        success: true,
        data: sales
      });
    } catch (error) {
      console.error('Get recent sales error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to fetch sales' }
      });
    }
  }

  // Get single sale
  static async getById(req, res) {
    try {
      const { id } = req.params;
      const sale = await SaleModel.findById(id);
      
      if (!sale) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Sale not found' }
        });
      }
      
      return res.status(200).json({
        success: true,
        data: sale
      });
    } catch (error) {
      console.error('Get sale error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to fetch sale' }
      });
    }
  }

  // Get customer purchase history
  static async getByCustomer(req, res) {
    try {
      const { phone } = req.params;
      if (!phone) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Phone number is required' }
        });
      }
      
      const sales = await SaleModel.findByCustomer(phone);
      return res.status(200).json({
        success: true,
        data: sales
      });
    } catch (error) {
      console.error('Get customer sales error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to fetch customer sales' }
      });
    }
  }

  // Get customer summary (spend, visits)
  static async getSummary(req, res) {
    try {
      const { phone } = req.params;
      if (!phone) {
        return res.status(400).json({ success: false, error: 'Phone required' });
      }

      const sales = await SaleModel.findByCustomer(phone);
      
      if (sales.length === 0) {
        return res.status(200).json({
          success: true,
          data: { totalSpend: 0, visitCount: 0, lastVisit: null, name: null }
        });
      }

      const totalSpend = sales.reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0);
      const visitCount = sales.length;
      const lastVisit = sales[0].created_at;
      const name = sales[0].customer_name;

      return res.status(200).json({
        success: true,
        data: { totalSpend, visitCount, lastVisit, name }
      });
    } catch (error) {
      console.error('Get customer summary error:', error);
      return res.status(500).json({ success: false, error: 'Failed to fetch summary' });
    }
  }

  // Get all customers (aggregated from sales)
  static async getCustomers(req, res) {
    try {
      const { q } = req.query;
      let query = `
        SELECT 
          customer_phone as phone, 
          MAX(customer_name) as name, 
          COUNT(*) as visits, 
          SUM(total_amount) as total_spend, 
          MAX(created_at) as last_visit 
        FROM sales 
        WHERE customer_phone IS NOT NULL AND customer_phone != ''
      `;
      
      const params = [];
      if (q) {
        query += ` AND (customer_phone ILIKE $1 OR customer_name ILIKE $1)`;
        params.push(`%${q}%`);
      }
      
      query += ` GROUP BY customer_phone ORDER BY last_visit DESC`;
      
      const { db } = require('../config/database');
      const result = await db.query(query, params);
      
      return res.status(200).json({
        success: true,
        data: result.rows
      });
    } catch (error) {
       console.error('Get customers error:', error);
       return res.status(500).json({ success: false, error: 'Failed to fetch customers' });
    }
  }

  // Update customer details
  static async updateCustomer(req, res) {
    try {
      const { phone } = req.params;
      const { name } = req.body;
      
      if (!phone || !name) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Phone and Name are required' }
        });
      }
      
      await SaleModel.updateCustomerName(phone, name);
      
      return res.status(200).json({
        success: true,
        message: 'Customer updated successfully'
      });
    } catch (error) {
       console.error('Update customer error:', error);
       return res.status(500).json({
         success: false,
         error: { code: 'SERVER_ERROR', message: 'Failed to update customer' }
       });
    }
  }

  // Delete sale
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const sale = await SaleModel.delete(id);
      
      if (!sale) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Sale not found' }
        });
      }
      
      return res.status(200).json({
        success: true,
        message: 'Sale deleted successfully',
        data: sale
      });
    } catch (error) {
      console.error('Delete sale error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to delete sale' }
      });
    }
  }
  // Delete (anonymize) customer
  static async deleteCustomer(req, res) {
    try {
      const { phone } = req.params;
      
      if (!phone) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Phone number is required' }
        });
      }
      
      const result = await SaleModel.anonymizeCustomer(phone);
      
      if (result.length === 0) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Customer not found' }
        });
      }
      
      return res.status(200).json({
        success: true,
        message: 'Customer deleted successfully',
        count: result.length
      });
    } catch (error) {
       console.error('Delete customer error:', error);
       return res.status(500).json({
         success: false,
         error: { code: 'SERVER_ERROR', message: 'Failed to delete customer' }
       });
    }
  }
}

module.exports = SalesController;
