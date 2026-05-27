const { db } = require('../config/database');
const AIService = require('../services/ai.service');

class StockController {

  // AI-powered stock update
  static async updateWithAI(req, res) {
    try {
      const { sentence } = req.body;
      const store_id = req.user.store_id;

      if (!sentence || sentence.length < 5 || sentence.length > 500) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Sentence must be 5-500 characters' }
        });
      }

      const extractedData = await AIService.extractStockUpdate(sentence);

      // Get previous product state for this store
      const existing = await db.query(
        'SELECT * FROM products WHERE LOWER(name) = LOWER($1) AND store_id = $2 AND is_active = TRUE',
        [extractedData.productName, store_id]
      );
      const existingProduct = existing.rows[0] || null;
      const previousStock = existingProduct ? parseFloat(existingProduct.stock_quantity) : 0;

      let product;
      if (existingProduct) {
        const newStock = extractedData.action === 'ADD'
          ? previousStock + extractedData.quantity
          : Math.max(0, previousStock - extractedData.quantity);

        const result = await db.query(`
          UPDATE products SET
            stock_quantity = $1,
            price = COALESCE($2, price),
            updated_at = NOW()
          WHERE id = $3 AND store_id = $4
          RETURNING *
        `, [newStock, extractedData.price || null, existingProduct.id, store_id]);
        product = result.rows[0];
      } else {
        const result = await db.query(`
          INSERT INTO products (name, stock_quantity, price, cost_price, category, unit, store_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING *
        `, [
          extractedData.productName,
          extractedData.quantity || 0,
          extractedData.price || 0,
          extractedData.costPrice || 0,
          extractedData.category || 'General',
          extractedData.unit || 'pcs',
          store_id
        ]);
        product = result.rows[0];
      }

      // Log stock change
      await db.query(`
        INSERT INTO stock_logs (product_id, change_amount, previous_stock, new_stock, reason)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        product.id,
        extractedData.action === 'ADD' ? extractedData.quantity : -extractedData.quantity,
        previousStock,
        parseFloat(product.stock_quantity),
        extractedData.action === 'ADD' ? 'PURCHASE' : 'ADJUSTMENT'
      ]);

      return res.status(200).json({ success: true, message: `Updated ${product.name}`, data: product });

    } catch (error) {
      console.error('Stock update error:', error);
      if (error.message === 'AI_RATE_LIMIT') {
        return res.status(429).json({ success: false, error: { code: 'RATE_LIMIT', message: 'AI quota exceeded. Try again later.' } });
      }
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update stock' } });
    }
  }

  // Get all products
  static async getAll(req, res) {
    try {
      const store_id = req.user.store_id;
      const result = await db.query(
        'SELECT * FROM products WHERE is_active = TRUE AND store_id = $1 ORDER BY name ASC',
        [store_id]
      );
      return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Get all products error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch products' } });
    }
  }

  // Get single product
  static async getById(req, res) {
    try {
      const { id } = req.params;
      const store_id = req.user.store_id;
      const result = await db.query(
        'SELECT * FROM products WHERE id = $1 AND store_id = $2 AND is_active = TRUE',
        [id, store_id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Product not found' } });
      }
      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Get product error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch product' } });
    }
  }

  // Search products
  static async search(req, res) {
    try {
      const { q } = req.query;
      const store_id = req.user.store_id;

      if (!q || q.length < 2) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Query must be at least 2 characters' } });
      }

      const result = await db.query(`
        SELECT * FROM products
        WHERE is_active = TRUE
        AND store_id = $1
        AND (
          name ILIKE $2 OR
          category ILIKE $2 OR
          barcode ILIKE $2
        )
        ORDER BY name ASC
        LIMIT 20
      `, [store_id, `%${q}%`]);

      return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Search error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Search failed' } });
    }
  }

  // Update product manually
  static async update(req, res) {
    try {
      const { id } = req.params;
      const updates = req.body;
      const store_id = req.user.store_id;

      const allowedFields = ['stock_quantity', 'price', 'cost_price', 'category', 'subcategory', 'barcode', 'unit', 'min_stock_threshold'];
      const filteredUpdates = {};
      Object.keys(updates).forEach(key => {
        if (allowedFields.includes(key)) filteredUpdates[key] = updates[key];
      });

      if (Object.keys(filteredUpdates).length === 0) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'No valid fields to update' } });
      }

      // Check product belongs to this store
      const original = await db.query(
        'SELECT * FROM products WHERE id = $1 AND store_id = $2 AND is_active = TRUE',
        [id, store_id]
      );
      if (original.rows.length === 0) {
        return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Product not found' } });
      }
      const originalProduct = original.rows[0];

      // Build dynamic SET clause
      const setClauses = Object.keys(filteredUpdates).map((key, i) => `${key} = $${i + 1}`);
      setClauses.push('updated_at = NOW()');
      const values = [...Object.values(filteredUpdates), id, store_id];

      const result = await db.query(`
        UPDATE products SET ${setClauses.join(', ')}
        WHERE id = $${values.length - 1} AND store_id = $${values.length}
        RETURNING *
      `, values);

      // Log stock change if stock_quantity was updated
      if (updates.stock_quantity !== undefined) {
        await db.query(`
          INSERT INTO stock_logs (product_id, change_amount, previous_stock, new_stock, reason)
          VALUES ($1, $2, $3, $4, 'ADJUSTMENT')
        `, [
          id,
          parseFloat(updates.stock_quantity) - parseFloat(originalProduct.stock_quantity),
          parseFloat(originalProduct.stock_quantity),
          parseFloat(updates.stock_quantity)
        ]);
      }

      return res.status(200).json({ success: true, message: 'Product updated', data: result.rows[0] });
    } catch (error) {
      console.error('Update product error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update product' } });
    }
  }

  // Delete product (soft delete)
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const store_id = req.user.store_id;

      const result = await db.query(
        'UPDATE products SET is_active = FALSE, updated_at = NOW() WHERE id = $1 AND store_id = $2 RETURNING *',
        [id, store_id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Product not found' } });
      }

      return res.status(200).json({ success: true, message: 'Product deleted' });
    } catch (error) {
      console.error('Delete product error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to delete product' } });
    }
  }

  // Bulk upsert products
  static async bulkUpsert(req, res) {
    try {
      const { products } = req.body;
      const store_id = req.user.store_id;

      if (!products || !Array.isArray(products)) {
        return res.status(400).json({ success: false, error: { code: 'INVALID_INPUT', message: 'Products array is required' } });
      }

      const updatedProducts = [];

      for (const p of products) {
        if (!p.name) continue;

        // Check if product exists for this store
        const existing = await db.query(
          'SELECT * FROM products WHERE LOWER(name) = LOWER($1) AND store_id = $2',
          [p.name, store_id]
        );

        let product;
        if (existing.rows.length > 0) {
          // Update existing
          const result = await db.query(`
            UPDATE products SET
              stock_quantity = COALESCE($1, stock_quantity),
              price = COALESCE($2, price),
              cost_price = COALESCE($3, cost_price),
              category = COALESCE($4, category),
              barcode = COALESCE($5, barcode),
              unit = COALESCE($6, unit),
              image_url = COALESCE($7, image_url),
              is_active = TRUE,
              updated_at = NOW()
            WHERE id = $8 AND store_id = $9
            RETURNING *
          `, [
            p.stock_quantity ?? null,
            p.price ?? null,
            p.cost_price ?? null,
            p.category ?? null,
            p.barcode ?? null,
            p.unit ?? null,
            p.image_url ?? null,
            existing.rows[0].id,
            store_id
          ]);
          product = result.rows[0];
        } else {
          // Insert new
          const result = await db.query(`
            INSERT INTO products (name, stock_quantity, price, cost_price, category, barcode, unit, image_url, store_id)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
          `, [
            p.name,
            p.stock_quantity || 0,
            p.price || 0,
            p.cost_price || 0,
            p.category || 'General',
            p.barcode || null,
            p.unit || 'pcs',
            p.image_url || null,
            store_id
          ]);
          product = result.rows[0];
        }
        updatedProducts.push(product);
      }

      return res.status(200).json({
        success: true,
        message: `Successfully updated ${updatedProducts.length} products`,
        data: updatedProducts
      });
    } catch (error) {
      console.error('Bulk upsert error:', error);
      return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to bulk update products' } });
    }
  }
}

module.exports = StockController;