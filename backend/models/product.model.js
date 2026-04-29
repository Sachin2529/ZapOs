const { db } = require('../config/database');

class ProductModel {
  // Get all active products
  static async findAll() {
    const result = await db.query(
      'SELECT * FROM products WHERE is_active = TRUE ORDER BY name ASC'
    );
    return result.rows;
  }

  // Find product by ID
  static async findById(id) {
    const result = await db.query(
      'SELECT * FROM products WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  // Find product by name
  static async findByName(name) {
    const result = await db.query(
      'SELECT * FROM products WHERE name = $1',
      [name]
    );
    return result.rows[0];
  }

  // Search products
  static async search(query) {
    const result = await db.query(
      'SELECT * FROM products WHERE name ILIKE $1 AND is_active = TRUE LIMIT 10',
      [`%${query}%`]
    );
    return result.rows;
  }

  // Upsert product (for AI stock updates or manual additions)
  static async upsert(productData, action = 'ADD') {
    const { productName, quantity, price, costPrice, category, subcategory, barcode, unit, image_url } = productData;
    
    const result = await db.query(
      `INSERT INTO products (name, stock_quantity, price, cost_price, category, subcategory, barcode, unit, image_url) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
       ON CONFLICT (name) 
       DO UPDATE SET 
         stock_quantity = CASE 
           WHEN $10 = 'ADD' THEN products.stock_quantity + $2 
           ELSE products.stock_quantity - $2 
         END,
         price = COALESCE(EXCLUDED.price, products.price),
         cost_price = COALESCE(EXCLUDED.cost_price, products.cost_price),
         category = COALESCE(EXCLUDED.category, products.category),
         subcategory = COALESCE(EXCLUDED.subcategory, products.subcategory),
         barcode = COALESCE(EXCLUDED.barcode, products.barcode),
         unit = COALESCE(EXCLUDED.unit, products.unit),
         image_url = COALESCE(EXCLUDED.image_url, products.image_url),
         updated_at = NOW()
       RETURNING *`,
      [productName, quantity, price, costPrice, category, subcategory, barcode, unit || 'piece', image_url, action]
    );
    
    return result.rows[0];
  }

  // Bulk upsert for CSV imports
  static async bulkUpsert(productsArray) {
    return await db.transaction(async (tx) => {
      const results = [];
      for (const product of productsArray) {
        const { name, stock_quantity, price, cost_price, category, barcode, unit, image_url } = product;
        const res = await tx.query(
          `INSERT INTO products (name, stock_quantity, price, cost_price, category, barcode, unit, image_url) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
           ON CONFLICT (name) 
           DO UPDATE SET 
             stock_quantity = EXCLUDED.stock_quantity,
             price = COALESCE(EXCLUDED.price, products.price),
             cost_price = COALESCE(EXCLUDED.cost_price, products.cost_price),
             category = COALESCE(EXCLUDED.category, products.category),
             barcode = COALESCE(EXCLUDED.barcode, products.barcode),
             unit = COALESCE(EXCLUDED.unit, products.unit),
             image_url = COALESCE(EXCLUDED.image_url, products.image_url),
             updated_at = NOW()
           RETURNING *`,
          [name, stock_quantity, price, cost_price, category, barcode, unit || 'piece', image_url]
        );
        results.push(res.rows[0]);
      }
      return results;
    });
  }

  // Get low stock products
  static async findLowStock() {
    const result = await db.query(
      `SELECT id, name, stock_quantity, min_stock_threshold, price, category 
       FROM products 
       WHERE stock_quantity < min_stock_threshold AND is_active = TRUE 
       ORDER BY stock_quantity ASC`
    );
    return result.rows;
  }

  // Update product
  static async update(id, updates) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    Object.entries(updates).forEach(([key, value]) => {
      fields.push(`${key} = $${paramCount}`);
      values.push(value);
      paramCount++;
    });

    fields.push('updated_at = NOW()');
    values.push(id);

    const result = await db.query(
      `UPDATE products SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );
    
    return result.rows[0];
  }

  // Soft delete product
  static async softDelete(id) {
    const result = await db.query(
      'UPDATE products SET is_active = FALSE, updated_at = NOW() WHERE id = $1 RETURNING *',
      [id]
    );
    return result.rows[0];
  }
}

module.exports = ProductModel;
