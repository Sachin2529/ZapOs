const { db } = require('../config/database');

class StockItemsController {

  // Get all stock items
  static async getAll(req, res) {
    try {
      const { q, category } = req.query;
      const store_id = req.user.store_id;

      let query = `
        SELECT * FROM stock_items
        WHERE is_active = TRUE
        AND store_id = $1
      `;
      const params = [store_id];

      if (q) {
        params.push(`%${q}%`);
        query += ` AND (name ILIKE $${params.length} OR category ILIKE $${params.length})`;
      }

      if (category) {
        params.push(category);
        query += ` AND category = $${params.length}`;
      }

      query += ` ORDER BY name ASC`;

      const result = await db.query(query, params);
      return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Get stock items error:', error);
      return res.status(500).json({ success: false, error: 'Failed to fetch stock items' });
    }
  }

  // Get single stock item
  static async getById(req, res) {
    try {
      const { id } = req.params;
      const store_id = req.user.store_id;

      const result = await db.query(
        'SELECT * FROM stock_items WHERE id = $1 AND is_active = TRUE AND store_id = $2',
        [id, store_id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Stock item not found' });
      }

      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Get stock item error:', error);
      return res.status(500).json({ success: false, error: 'Failed to fetch stock item' });
    }
  }

  // Create stock item
  static async create(req, res) {
    try {
      const { name, unit, quantity, min_threshold, cost_per_unit, category, notes } = req.body;
      const store_id = req.user.store_id;

      if (!name || !unit) {
        return res.status(400).json({ success: false, error: 'Name and unit are required' });
      }

      const result = await db.query(`
        INSERT INTO stock_items (name, unit, quantity, min_threshold, cost_per_unit, category, notes, store_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
      `, [
        name,
        unit,
        parseFloat(quantity) || 0,
        parseFloat(min_threshold) || 0,
        parseFloat(cost_per_unit) || 0,
        category || null,
        notes || null,
        store_id
      ]);

      return res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
      if (error.message?.includes('unique')) {
        return res.status(400).json({ success: false, error: 'Stock item with this name already exists' });
      }
      console.error('Create stock item error:', error);
      return res.status(500).json({ success: false, error: 'Failed to create stock item' });
    }
  }

  // Update stock item
  static async update(req, res) {
    try {
      const { id } = req.params;
      const { name, unit, quantity, min_threshold, cost_per_unit, category, notes } = req.body;
      const store_id = req.user.store_id;

      const result = await db.query(`
        UPDATE stock_items
        SET
          name = COALESCE($1, name),
          unit = COALESCE($2, unit),
          quantity = COALESCE($3, quantity),
          min_threshold = COALESCE($4, min_threshold),
          cost_per_unit = COALESCE($5, cost_per_unit),
          category = COALESCE($6, category),
          notes = COALESCE($7, notes),
          updated_at = NOW()
        WHERE id = $8 AND is_active = TRUE AND store_id = $9
        RETURNING *
      `, [name, unit, quantity, min_threshold, cost_per_unit, category, notes, id, store_id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Stock item not found' });
      }

      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Update stock item error:', error);
      return res.status(500).json({ success: false, error: 'Failed to update stock item' });
    }
  }

  // Adjust quantity (add or subtract)
  static async adjustQuantity(req, res) {
    try {
      const { id } = req.params;
      const { adjustment, reason } = req.body;
      const store_id = req.user.store_id;

      if (adjustment === undefined) {
        return res.status(400).json({ success: false, error: 'Adjustment value required' });
      }

      const result = await db.query(`
        UPDATE stock_items
        SET
          quantity = GREATEST(0, quantity + $1),
          updated_at = NOW()
        WHERE id = $2 AND is_active = TRUE AND store_id = $3
        RETURNING *
      `, [parseFloat(adjustment), id, store_id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Stock item not found' });
      }

      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Adjust quantity error:', error);
      return res.status(500).json({ success: false, error: 'Failed to adjust quantity' });
    }
  }

  // Delete stock item (soft delete)
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const store_id = req.user.store_id;

      const usage = await db.query(
        `SELECT COUNT(*) as count FROM product_stock_items psi
         JOIN stock_items si ON si.id = psi.stock_item_id
         WHERE psi.stock_item_id = $1 AND si.store_id = $2`,
        [id, store_id]
      );

      if (parseInt(usage.rows[0].count) > 0) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete — this stock item is used by one or more products'
        });
      }

      await db.query(
        'UPDATE stock_items SET is_active = FALSE, updated_at = NOW() WHERE id = $1 AND store_id = $2',
        [id, store_id]
      );

      return res.status(200).json({ success: true, message: 'Stock item deleted' });
    } catch (error) {
      console.error('Delete stock item error:', error);
      return res.status(500).json({ success: false, error: 'Failed to delete stock item' });
    }
  }

  // Get BOM for a product
  static async getProductBOM(req, res) {
    try {
      const { productId } = req.params;
      const store_id = req.user.store_id;

      const result = await db.query(`
        SELECT
          psi.id,
          psi.product_id,
          psi.stock_item_id,
          psi.quantity_used,
          si.name as stock_item_name,
          si.unit,
          si.quantity as available_quantity,
          si.cost_per_unit
        FROM product_stock_items psi
        JOIN stock_items si ON si.id = psi.stock_item_id
        WHERE psi.product_id = $1 AND si.store_id = $2
      `, [productId, store_id]);

      return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Get product BOM error:', error);
      return res.status(500).json({ success: false, error: 'Failed to fetch BOM' });
    }
  }

  // Save BOM for a product (replace all)
  static async saveProductBOM(req, res) {
    try {
      const { productId } = req.params;
      const { items } = req.body;
      const store_id = req.user.store_id;

      await db.query(
        `DELETE FROM product_stock_items
         WHERE product_id = $1
         AND stock_item_id IN (
           SELECT id FROM stock_items WHERE store_id = $2
         )`,
        [productId, store_id]
      );

      if (items && items.length > 0) {
        for (const item of items) {
          await db.query(`
            INSERT INTO product_stock_items (product_id, stock_item_id, quantity_used)
            VALUES ($1, $2, $3)
          `, [productId, item.stock_item_id, parseFloat(item.quantity_used)]);
        }
      }

      const result = await db.query(`
        SELECT
          psi.id,
          psi.stock_item_id,
          psi.quantity_used,
          si.name as stock_item_name,
          si.unit,
          si.quantity as available_quantity
        FROM product_stock_items psi
        JOIN stock_items si ON si.id = psi.stock_item_id
        WHERE psi.product_id = $1 AND si.store_id = $2
      `, [productId, store_id]);

      return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Save BOM error:', error);
      return res.status(500).json({ success: false, error: 'Failed to save BOM' });
    }
  }
}

module.exports = StockItemsController;