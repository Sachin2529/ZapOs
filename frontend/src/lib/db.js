import Dexie from 'dexie';

// Initialize Dexie database
export const db = new Dexie('StockAppDB');

// Define database schema
db.version(1).stores({
  products: '++id, name, category, stock_quantity, price, barcode',
  analyses: '++id, timestamp, image_url, results, model',
  sales: '++id, customer_phone, created_at, total_amount',
  settings: 'key'
});

// Helper functions for products
export const productDB = {
  // Add or update product
  async upsert(product) {
    const existing = await db.products.where('name').equals(product.name).first();
    if (existing) {
      return await db.products.update(existing.id, product);
    }
    return await db.products.add(product);
  },

  // Get all products
  async getAll() {
    return await db.products.toArray();
  },

  // Search products
  async search(query) {
    return await db.products
      .filter(p => 
        p.name?.toLowerCase().includes(query.toLowerCase()) ||
        p.category?.toLowerCase().includes(query.toLowerCase())
      )
      .toArray();
  },

  // Get low stock items
  async getLowStock(threshold = 10) {
    return await db.products
      .filter(p => p.stock_quantity < (p.min_stock_threshold || threshold))
      .toArray();
  },

  // Delete product
  async delete(id) {
    return await db.products.delete(id);
  }
};

// Helper functions for AI analyses
export const analysisDB = {
  // Save analysis result
  async save(analysis) {
    return await db.analyses.add({
      ...analysis,
      timestamp: new Date().toISOString()
    });
  },

  // Get all analyses
  async getAll() {
    return await db.analyses.orderBy('timestamp').reverse().toArray();
  },

  // Get recent analyses
  async getRecent(limit = 10) {
    return await db.analyses.orderBy('timestamp').reverse().limit(limit).toArray();
  },

  // Delete analysis
  async delete(id) {
    return await db.analyses.delete(id);
  }
};

// Helper functions for sales
export const salesDB = {
  // Save sale
  async save(sale) {
    return await db.sales.add({
      ...sale,
      created_at: new Date().toISOString()
    });
  },

  // Get all sales
  async getAll() {
    return await db.sales.orderBy('created_at').reverse().toArray();
  },

  // Get recent sales
  async getRecent(limit = 50) {
    return await db.sales.orderBy('created_at').reverse().limit(limit).toArray();
  },

  // Get sales by date range
  async getByDateRange(startDate, endDate) {
    return await db.sales
      .where('created_at')
      .between(startDate, endDate)
      .toArray();
  },

  // Delete sale
  async delete(id) {
    return await db.sales.delete(id);
  }
};

// Helper functions for settings
export const settingsDB = {
  // Get setting
  async get(key) {
    const setting = await db.settings.get(key);
    return setting?.value;
  },

  // Set setting
  async set(key, value) {
    return await db.settings.put({ key, value });
  },

  // Delete setting
  async delete(key) {
    return await db.settings.delete(key);
  }
};

// Clear all data (for testing/reset)
export const clearAllData = async () => {
  await db.products.clear();
  await db.analyses.clear();
  await db.sales.clear();
  await db.settings.clear();
};

export default db;
