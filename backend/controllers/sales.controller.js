const SaleModel = require('../models/sale.model');
const WhatsAppService = require('../services/whatsapp.service');
const baileysWhatsApp = require('../services/baileys-whatsapp.service');
const PDFReceiptService = require('../services/pdf-receipt.service');
const { db } = require('../config/database');

// Auto-deduct stock items based on BOM
const deductStockItems = async (items, store_id) => {
  for (const item of items) {
    const productId = item.product_id || item.id;
    if (!productId) continue;

    const bom = await db.query(`
      SELECT psi.stock_item_id, psi.quantity_used, si.name
      FROM product_stock_items psi
      JOIN stock_items si ON si.id = psi.stock_item_id
      WHERE psi.product_id = $1 AND si.store_id = $2
    `, [productId, store_id]);

    if (bom.rows.length === 0) continue;

    for (const bomItem of bom.rows) {
      const totalDeduction = parseFloat(bomItem.quantity_used) * parseFloat(item.quantity);
      await db.query(`
        UPDATE stock_items
        SET quantity = GREATEST(0, quantity - $1), updated_at = NOW()
        WHERE id = $2 AND store_id = $3
      `, [totalDeduction, bomItem.stock_item_id, store_id]);
      console.log(`📦 Deducted ${totalDeduction} × ${bomItem.name} for product #${productId}`);
    }
  }
};

class SalesController {

  // Create sale and generate WhatsApp receipt
  static async checkout(req, res) {
    try {
      const { cart, phone, total, customerName, paymentMode } = req.body;
      const store_id = req.user.store_id;

      if (!cart || !Array.isArray(cart) || cart.length === 0) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Cart is required and must not be empty' } });
      }
      if (!phone || phone.length < 10) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Valid phone number is required' } });
      }
      if (!total || total <= 0) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Valid total amount is required' } });
      }

      const invoiceNumber = WhatsAppService.generateInvoiceNumber();

      const sale = await SaleModel.create({
        customerPhone: phone,
        customerName: customerName || null,
        totalAmount: total,
        paymentMode: paymentMode || 'CASH',
        items: cart,
        gstAmount: 0,
        discountAmount: 0,
        invoiceNumber,
        storeId: store_id
      });

      // Auto-deduct stock items based on BOM
      try {
        await deductStockItems(cart, store_id);
      } catch (deductError) {
        console.error('⚠️ Stock deduction error (sale still recorded):', deductError.message);
      }

      let messageSent = false;
      let waLink = null;

      const receiptData = {
        cart, total, customerName,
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
          await baileysWhatsApp.sendReceipt(phone, receiptData, { alsoSendToOwner: ownerJid || undefined });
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

      if (baileysStatus.connected && ownerJid) {
        try {
          const WhatsAppCommandHandler = require('../services/whatsapp-command.service');
          const notification = WhatsAppCommandHandler.generateSaleNotification({ cart, total, customerName, customerPhone: phone, invoiceNumber });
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
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to process checkout' } });
    }
  }

  // Get recent sales
  static async getRecent(req, res) {
    try {
      const { limit = 50 } = req.query;
      const store_id = req.user.store_id;
      const parsedLimit = Math.min(parseInt(limit), 100);
      const result = await db.query(
        'SELECT * FROM sales WHERE store_id = $1 ORDER BY created_at DESC LIMIT $2',
        [store_id, parsedLimit]
      );
      return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Get recent sales error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch sales' } });
    }
  }

  // Get single sale
  static async getById(req, res) {
    try {
      const { id } = req.params;
      const store_id = req.user.store_id;
      const result = await db.query(
        'SELECT * FROM sales WHERE id = $1 AND store_id = $2',
        [id, store_id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Sale not found' } });
      }
      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Get sale error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch sale' } });
    }
  }

  // Get customer purchase history
  static async getByCustomer(req, res) {
    try {
      const { phone } = req.params;
      const store_id = req.user.store_id;
      if (!phone) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Phone number is required' } });
      }
      const result = await db.query(
        'SELECT * FROM sales WHERE customer_phone = $1 AND store_id = $2 ORDER BY created_at DESC',
        [phone, store_id]
      );
      return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Get customer sales error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch customer sales' } });
    }
  }

  // Get customer summary (spend, visits)
  static async getSummary(req, res) {
    try {
      const { phone } = req.params;
      const store_id = req.user.store_id;
      if (!phone) {
        return res.status(400).json({ success: false, error: 'Phone required' });
      }
      const result = await db.query(
        'SELECT * FROM sales WHERE customer_phone = $1 AND store_id = $2 ORDER BY created_at DESC',
        [phone, store_id]
      );
      const sales = result.rows;
      if (sales.length === 0) {
        return res.status(200).json({
          success: true,
          data: { totalSpend: 0, visitCount: 0, lastVisit: null, name: null }
        });
      }
      const totalSpend = sales.reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0);
      return res.status(200).json({
        success: true,
        data: {
          totalSpend,
          visitCount: sales.length,
          lastVisit: sales[0].created_at,
          name: sales[0].customer_name
        }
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
      const store_id = req.user.store_id;
      let query = `
        SELECT 
          customer_phone as phone, 
          MAX(customer_name) as name, 
          COUNT(*) as visits, 
          SUM(total_amount) as total_spend, 
          MAX(created_at) as last_visit 
        FROM sales 
        WHERE customer_phone IS NOT NULL 
        AND customer_phone != ''
        AND store_id = $1
      `;
      const params = [store_id];
      if (q) {
        params.push(`%${q}%`);
        query += ` AND (customer_phone ILIKE $${params.length} OR customer_name ILIKE $${params.length})`;
      }
      query += ` GROUP BY customer_phone ORDER BY last_visit DESC`;
      const result = await db.query(query, params);
      return res.status(200).json({ success: true, data: result.rows });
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
      const store_id = req.user.store_id;
      if (!phone || !name) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Phone and Name are required' } });
      }
      await db.query(
        'UPDATE sales SET customer_name = $1 WHERE customer_phone = $2 AND store_id = $3',
        [name, phone, store_id]
      );
      return res.status(200).json({ success: true, message: 'Customer updated successfully' });
    } catch (error) {
      console.error('Update customer error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update customer' } });
    }
  }

  // Delete sale
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const store_id = req.user.store_id;
      const result = await db.query(
        'DELETE FROM sales WHERE id = $1 AND store_id = $2 RETURNING *',
        [id, store_id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Sale not found' } });
      }
      return res.status(200).json({ success: true, message: 'Sale deleted successfully', data: result.rows[0] });
    } catch (error) {
      console.error('Delete sale error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to delete sale' } });
    }
  }

  // Delete (anonymize) customer
  static async deleteCustomer(req, res) {
    try {
      const { phone } = req.params;
      const store_id = req.user.store_id;
      if (!phone) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Phone number is required' } });
      }
      const result = await db.query(`
        UPDATE sales SET
          customer_phone = 'DELETED',
          customer_name = 'Deleted Customer'
        WHERE customer_phone = $1 AND store_id = $2
        RETURNING *
      `, [phone, store_id]);
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Customer not found' } });
      }
      return res.status(200).json({ success: true, message: 'Customer deleted successfully', count: result.rows.length });
    } catch (error) {
      console.error('Delete customer error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to delete customer' } });
    }
  }
}

module.exports = SalesController;