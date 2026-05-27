const SaleModel = require('../models/sale.model');
const ProductModel = require('../models/product.model');
const { db } = require('../config/database');

class AnalyticsController {
  // Monthly revenue & profit report
  static async getMonthlyRevenue(req, res) {
  try {
    const store_id = req.user.store_id;
    const result = await db.query(`
      SELECT 
        TO_CHAR(created_at, 'Mon YYYY') as month,
        SUM(total_amount) as revenue,
        SUM(profit_amount) as profit,
        COUNT(*) as total_sales
      FROM sales
      WHERE store_id = $1
      GROUP BY TO_CHAR(created_at, 'YYYY-MM'), TO_CHAR(created_at, 'Mon YYYY')
      ORDER BY TO_CHAR(created_at, 'YYYY-MM') DESC
    `, [store_id]);
    return res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Monthly revenue error:', error);
    return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch monthly revenue' } });
  }
}

  // Top selling products (Relational query)
  static async getTopSelling(req, res) {
  try {
    const { limit = 10, days = 30 } = req.query;
    const store_id = req.user.store_id;
    const parsedLimit = Math.min(parseInt(limit), 50);
    const result = await db.query(`
      SELECT 
        si.product_name,
        SUM(si.quantity) as total_quantity,
        SUM(si.total_price) as total_revenue,
        SUM(si.total_price - (si.cost_price * si.quantity)) as total_profit,
        COUNT(DISTINCT si.sale_id) as number_of_sales
      FROM sale_items si
      JOIN sales s ON s.id = si.sale_id
      WHERE si.created_at >= NOW() - INTERVAL '${parseInt(days)} days'
      AND s.store_id = $2
      GROUP BY si.product_name
      ORDER BY total_quantity DESC
      LIMIT $1
    `, [parsedLimit, store_id]);
    return res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Top selling error:', error);
    return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch top selling products' } });
  }
}

  // Low stock items
  static async getLowStock(req, res) {
  try {
    const store_id = req.user.store_id;
    const result = await db.query(`
      SELECT * FROM products 
      WHERE stock_quantity < min_stock_threshold 
      AND is_active = TRUE 
      AND store_id = $1
      ORDER BY stock_quantity ASC
    `, [store_id]);
    return res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch low stock items' } });
  }
}

  // Category performance
  static async getCategoryPerformance(req, res) {
  try {
    const store_id = req.user.store_id;
    const result = await db.query(`
      SELECT 
        p.category,
        SUM(si.quantity) as total_quantity,
        SUM(si.total_price) as total_revenue,
        SUM(si.total_price - (si.cost_price * si.quantity)) as total_profit
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      JOIN sales s ON s.id = si.sale_id
      WHERE si.created_at >= NOW() - INTERVAL '30 days'
      AND s.store_id = $1
      GROUP BY p.category
      ORDER BY total_revenue DESC
    `, [store_id]);
    return res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch category performance' } });
  }
}

  // Dashboard summary updated with profit
  static async getDashboardSummary(req, res) {
    try {
      const store_id = req.user.store_id;
      const stats = await db.query(`
         SELECT 
         (SELECT COUNT(*) FROM products WHERE is_active = TRUE AND store_id = $1) as total_products,
         (SELECT COALESCE(SUM(total_amount), 0) FROM sales WHERE DATE(created_at) = CURRENT_DATE AND store_id = $1) as today_sales,
         (SELECT COALESCE(SUM(profit_amount), 0) FROM sales WHERE DATE(created_at) = CURRENT_DATE AND store_id = $1) as today_profit,
         (SELECT COUNT(*) FROM products WHERE stock_quantity < min_stock_threshold AND is_active = TRUE AND store_id = $1) as low_stock_count,
         (SELECT COALESCE(SUM(total_amount), 0) FROM sales WHERE store_id = $1) as total_revenue,
         (SELECT COALESCE(SUM(profit_amount), 0) FROM sales WHERE store_id = $1) as total_profit,
         (SELECT COUNT(*) FROM sales WHERE DATE(created_at) = CURRENT_DATE AND store_id = $1) as today_transactions
          `, [store_id]);
    

      const s = stats.rows[0];
      
      return res.status(200).json({
        success: true,
        data: {
          totalProducts: parseInt(s.total_products),
          todaySales: parseFloat(s.today_sales),
          todayProfit: parseFloat(s.today_profit),
          lowStockCount: parseInt(s.low_stock_count),
          totalRevenue: parseFloat(s.total_revenue),
          totalProfit: parseFloat(s.total_profit),
           todayTransactions: parseInt(s.today_transactions)
        }
      });
    } catch (error) {
      console.error('Dashboard summary error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to fetch dashboard summary' }
      });
    }
  }

  // Payment mode distribution
  static async getPaymentDistribution(req, res) {
    try {
      const { days = 7 } = req.query;
      const data = await SaleModel.getPaymentModeDistribution(parseInt(days));
      
      return res.status(200).json({
        success: true,
        data
      });
    } catch (error) {
      console.error('Payment distribution error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to fetch payment distribution' }
      });
    }
  }
}

module.exports = AnalyticsController;
