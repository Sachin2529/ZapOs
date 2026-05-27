const { db } = require('../config/database');

class SaleModel {
  // Create a new sale with transactional integrity
  static async create(saleData) {
    const {
      customerPhone,
      customerName,
      totalAmount,
      paymentMode,
      items,
      gstAmount,
      discountAmount,
      invoiceNumber,
      storeId  // ← added
    } = saleData;

    return await db.transaction(async (tx) => {
      let totalProfit = 0;

      // Insert into sales table
      const saleResult = await tx.query(
        `INSERT INTO sales (customer_phone, customer_name, total_amount, payment_mode, items_json, gst_amount, discount_amount, invoice_number, store_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [customerPhone, customerName, totalAmount, paymentMode, JSON.stringify(items), gstAmount || 0, discountAmount || 0, invoiceNumber, storeId]
      );

      const sale = saleResult.rows[0];

      // Process each item
      for (const item of items) {
        let productId = item.id;
        let product = null;

        if (productId) {
          const productRes = await tx.query(
            'SELECT * FROM products WHERE id = $1 AND store_id = $2',
            [productId, storeId]
          );
          product = productRes.rows[0];
        } else {
          const productRes = await tx.query(
            'SELECT * FROM products WHERE name = $1 AND store_id = $2',
            [item.name, storeId]
          );
          product = productRes.rows[0];
          productId = product?.id;
        }

        if (!product) {
          throw new Error(`Product not found: ${item.name}`);
        }

        // Calculate profit for this item
        const itemProfit = (parseFloat(item.price) - parseFloat(product.cost_price || 0)) * parseFloat(item.quantity);
        totalProfit += itemProfit;

        // Insert into sale_items
        await tx.query(
          `INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, total_price, cost_price)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [sale.id, productId, item.name, item.quantity, item.price, item.price * item.quantity, product.cost_price]
        );

        // Update stock
        const previousStock = parseFloat(product.stock_quantity);
        const newStock = previousStock - parseFloat(item.quantity);

        await tx.query(
          'UPDATE products SET stock_quantity = $1, updated_at = NOW() WHERE id = $2 AND store_id = $3',
          [newStock, productId, storeId]
        );

        // Log stock change
        await tx.query(
          `INSERT INTO stock_logs (product_id, change_amount, previous_stock, new_stock, reason, reference_id)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [productId, -item.quantity, previousStock, newStock, 'SALE', sale.id]
        );
      }

      // Update sale with final profit
      await tx.query(
        'UPDATE sales SET profit_amount = $1 WHERE id = $2',
        [totalProfit, sale.id]
      );

      return { ...sale, profit_amount: totalProfit };
    });
  }

  // Get recent sales filtered by store
  static async findRecent(limit = 50, storeId) {
    const result = await db.query(
      'SELECT * FROM sales WHERE store_id = $1 ORDER BY created_at DESC LIMIT $2',
      [storeId, limit]
    );
    return result.rows;
  }

  // Find sale by ID within store
  static async findById(id, storeId) {
    const result = await db.query(
      'SELECT * FROM sales WHERE id = $1 AND store_id = $2',
      [id, storeId]
    );
    return result.rows[0];
  }

  // Get sales by customer phone within store
  static async findByCustomer(phone, storeId) {
    const result = await db.query(
      'SELECT * FROM sales WHERE customer_phone = $1 AND store_id = $2 ORDER BY created_at DESC',
      [phone, storeId]
    );
    return result.rows;
  }

  // Get monthly revenue for a store
  static async getMonthlyRevenue(storeId) {
    const result = await db.query(
      `SELECT 
         TO_CHAR(created_at, 'Mon YYYY') as month,
         SUM(total_amount) as revenue,
         COUNT(*) as total_sales
       FROM sales
       WHERE store_id = $1
       GROUP BY TO_CHAR(created_at, 'YYYY-MM'), TO_CHAR(created_at, 'Mon YYYY')
       ORDER BY TO_CHAR(created_at, 'YYYY-MM') DESC`,
      [storeId]
    );
    return result.rows;
  }

  // Get sales by date range within store
  static async findByDateRange(startDate, endDate, storeId) {
    const result = await db.query(
      'SELECT * FROM sales WHERE created_at BETWEEN $1 AND $2 AND store_id = $3 ORDER BY created_at DESC',
      [startDate, endDate, storeId]
    );
    return result.rows;
  }

  // Get payment mode distribution for a store
  static async getPaymentModeDistribution(days = 7, storeId) {
    const result = await db.query(
      `SELECT 
         payment_mode,
         COUNT(*) as transaction_count,
         SUM(total_amount) as total_amount
       FROM sales
       WHERE created_at >= NOW() - INTERVAL '${parseInt(days)} days'
       AND store_id = $1
       GROUP BY payment_mode
       ORDER BY total_amount DESC`,
      [storeId]
    );
    return result.rows;
  }

  // Delete sale within store
  static async delete(id, storeId) {
    return await db.transaction(async (tx) => {
      // Verify sale belongs to this store
      const check = await tx.query(
        'SELECT id FROM sales WHERE id = $1 AND store_id = $2',
        [id, storeId]
      );
      if (check.rows.length === 0) return null;

      await tx.query('DELETE FROM sale_items WHERE sale_id = $1', [id]);
      await tx.query('DELETE FROM stock_logs WHERE reference_id = $1 AND reason = $2', [id, 'SALE']);
      const result = await tx.query('DELETE FROM sales WHERE id = $1 AND store_id = $2 RETURNING *', [id, storeId]);

      return result.rows[0];
    });
  }

  // Update customer name within store
  static async updateCustomerName(phone, newName, storeId) {
    const result = await db.query(
      'UPDATE sales SET customer_name = $1 WHERE customer_phone = $2 AND store_id = $3 RETURNING *',
      [newName, phone, storeId]
    );
    return result.rows;
  }

  // Anonymize customer data within store
  static async anonymizeCustomer(phone, storeId) {
    const result = await db.query(
      `UPDATE sales 
       SET customer_name = 'Deleted Customer', 
           customer_phone = NULL 
       WHERE customer_phone = $1 AND store_id = $2
       RETURNING *`,
      [phone, storeId]
    );
    return result.rows;
  }
}

module.exports = SaleModel;