const { db } = require('../config/database');

class StockLogModel {
  static async create(logData) {
    const { productId, changeAmount, previousStock, newStock, reason, referenceId } = logData;
    
    const result = await db.query(
      `INSERT INTO stock_logs (product_id, change_amount, previous_stock, new_stock, reason, reference_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [productId, changeAmount, previousStock, newStock, reason, referenceId]
    );
    
    return result.rows[0];
  }

  static async findByProduct(productId, limit = 50) {
    const result = await db.query(
      'SELECT * FROM stock_logs WHERE product_id = $1 ORDER BY created_at DESC LIMIT $2',
      [productId, limit]
    );
    return result.rows;
  }

  static async getRecentLogs(limit = 100) {
    const result = await db.query(
      `SELECT sl.*, p.name as product_name 
       FROM stock_logs sl
       JOIN products p ON sl.product_id = p.id
       ORDER BY sl.created_at DESC 
       LIMIT $1`,
      [limit]
    );
    return result.rows;
  }
}

module.exports = StockLogModel;
