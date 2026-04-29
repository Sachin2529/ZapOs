const { db } = require('../config/database');

class SaleModel {
  // Create a new sale with transactional integrity
  static async create(saleData) {
    const { 
      customerPhone, 
      customerName, 
      totalAmount, 
      paymentMode, 
      items, // Expecting array of { id, name, price, quantity, costPrice }
      gstAmount, 
      discountAmount, 
      invoiceNumber 
    } = saleData;

    return await db.transaction(async (tx) => {
      // 1. Calculate total profit
      let totalProfit = 0;
      
      // 2. Insert into sales table
      const saleResult = await tx.query(
        `INSERT INTO sales (customer_phone, customer_name, total_amount, payment_mode, items_json, gst_amount, discount_amount, invoice_number)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [customerPhone, customerName, totalAmount, paymentMode, JSON.stringify(items), gstAmount || 0, discountAmount || 0, invoiceNumber]
      );
      
      const sale = saleResult.rows[0];

      // 3. Process each item
      for (const item of items) {
        // Find product if ID is missing (for legacy or AI support)
        let productId = item.id;
        let product = null;

        if (productId) {
          const productRes = await tx.query('SELECT * FROM products WHERE id = $1', [productId]);
          product = productRes.rows[0];
        } else {
          const productRes = await tx.query('SELECT * FROM products WHERE name = $1', [item.name]);
          product = productRes.rows[0];
          productId = product?.id;
        }

        if (!product) {
          throw new Error(`Product not found: ${item.name}`);
        }

        // 4. Calculate profit for this item
        const itemProfit = (parseFloat(item.price) - parseFloat(product.cost_price || 0)) * parseFloat(item.quantity);
        totalProfit += itemProfit;

        // 5. Insert into sale_items
        await tx.query(
          `INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, total_price, cost_price)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [sale.id, productId, item.name, item.quantity, item.price, item.price * item.quantity, product.cost_price]
        );

        // 6. Update stock
        const previousStock = parseFloat(product.stock_quantity);
        const newStock = previousStock - parseFloat(item.quantity);

        await tx.query(
          'UPDATE products SET stock_quantity = $1, updated_at = NOW() WHERE id = $2',
          [newStock, productId]
        );

        // 7. Log stock change
        await tx.query(
          `INSERT INTO stock_logs (product_id, change_amount, previous_stock, new_stock, reason, reference_id)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [productId, -item.quantity, previousStock, newStock, 'SALE', sale.id]
        );
      }

      // 8. Update sale with final profit
      await tx.query(
        'UPDATE sales SET profit_amount = $1 WHERE id = $2',
        [totalProfit, sale.id]
      );

      return { ...sale, profit_amount: totalProfit };
    });
  }

  // Get recent sales
  static async findRecent(limit = 50) {
    const result = await db.query(
      'SELECT * FROM sales ORDER BY created_at DESC LIMIT $1',
      [limit]
    );
    return result.rows;
  }

  // Find sale by ID
  static async findById(id) {
    const result = await db.query(
      'SELECT * FROM sales WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  // Get sales by customer phone
  static async findByCustomer(phone) {
    const result = await db.query(
      'SELECT * FROM sales WHERE customer_phone = $1 ORDER BY created_at DESC',
      [phone]
    );
    return result.rows;
  }

  // Get monthly revenue
  static async getMonthlyRevenue() {
    const result = await db.query(
      `SELECT 
         TO_CHAR(created_at, 'Mon YYYY') as month,
         SUM(total_amount) as revenue,
         COUNT(*) as total_sales
       FROM sales
       GROUP BY TO_CHAR(created_at, 'YYYY-MM'), TO_CHAR(created_at, 'Mon YYYY')
       ORDER BY TO_CHAR(created_at, 'YYYY-MM') DESC`
    );
    return result.rows;
  }

  // Get sales by date range
  static async findByDateRange(startDate, endDate) {
    const result = await db.query(
      'SELECT * FROM sales WHERE created_at BETWEEN $1 AND $2 ORDER BY created_at DESC',
      [startDate, endDate]
    );
    return result.rows;
  }

  // Get payment mode distribution
  static async getPaymentModeDistribution(days = 7) {
    const result = await db.query(
      `SELECT 
         payment_mode,
         COUNT(*) as transaction_count,
         SUM(total_amount) as total_amount
       FROM sales
       WHERE created_at >= NOW() - INTERVAL '${days} days'
       GROUP BY payment_mode
       ORDER BY total_amount DESC`
    );
    return result.rows;
  }
  // Delete sale
  static async delete(id) {
    return await db.transaction(async (tx) => {
      // 1. Get sale items to reverse stock (optional, but good practice)
      // For now, we will just delete the sale and items.
      // Assuming ON DELETE CASCADE is set up in DB, or we delete items first.
      
      // Delete sale items first manually to be safe
      await tx.query('DELETE FROM sale_items WHERE sale_id = $1', [id]);
      
      // Delete stock logs related to this sale
      await tx.query('DELETE FROM stock_logs WHERE reference_id = $1 AND reason = $2', [id, 'SALE']);

      // Delete the sale
      const result = await tx.query('DELETE FROM sales WHERE id = $1 RETURNING *', [id]);
      
      return result.rows[0];
    });
  }
  // Update customer name for a phone number
  static async updateCustomerName(phone, newName) {
    const result = await db.query(
      'UPDATE sales SET customer_name = $1 WHERE customer_phone = $2 RETURNING *',
      [newName, phone]
    );
    return result.rows;
  }
  // Anonymize customer data
  static async anonymizeCustomer(phone) {
    // We cannot set customer_phone to NULL if it's part of a composite key or non-null constraint.
    // However, usually for sales logs, it might be nullable. 
    // If phone is the identifier, we might need to change it to something unique like 'DELETED_<timestamp>_<random>' 
    // to avoid unique constraint violations if we delete multiple customers.
    // Or just set it to NULL if permitted.
    
    // Let's try setting phone to NULL. If strict schema prevents it, we'll prefix it.
    const result = await db.query(
      `UPDATE sales 
       SET customer_name = 'Deleted Customer', 
           customer_phone = NULL 
       WHERE customer_phone = $1 
       RETURNING *`,
      [phone]
    );
    return result.rows;
  }
}

module.exports = SaleModel;
