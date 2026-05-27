const bcrypt = require('bcryptjs');
const { db } = require('../config/database');

class SuperAdminController {

  // Get all stores
  static async getStores(req, res) {
    try {
      const result = await db.query(`
        SELECT 
          s.*,
          COUNT(DISTINCT u.id) FILTER (WHERE u.role = 'owner') as owner_count,
          COUNT(DISTINCT u.id) FILTER (WHERE u.role = 'employee') as employee_count
        FROM stores s
        LEFT JOIN users u ON u.store_id = s.id AND u.is_active = TRUE
        GROUP BY s.id
        ORDER BY s.created_at DESC
      `);
      return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Get stores error:', error);
      return res.status(500).json({ success: false, error: 'Failed to fetch stores' });
    }
  }

  // Create store
  static async createStore(req, res) {
    try {
      const { name, address, phone, email } = req.body;
      if (!name) return res.status(400).json({ success: false, error: 'Store name required' });

      const result = await db.query(`
        INSERT INTO stores (name, address, phone, email)
        VALUES ($1, $2, $3, $4) RETURNING *
      `, [name, address, phone, email]);

      return res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Create store error:', error);
      return res.status(500).json({ success: false, error: 'Failed to create store' });
    }
  }

  // Update store
  static async updateStore(req, res) {
    try {
      const { id } = req.params;
      const { name, address, phone, email, is_active } = req.body;

      const result = await db.query(`
        UPDATE stores SET
          name = COALESCE($1, name),
          address = COALESCE($2, address),
          phone = COALESCE($3, phone),
          email = COALESCE($4, email),
          is_active = COALESCE($5, is_active),
          updated_at = NOW()
        WHERE id = $6 RETURNING *
      `, [name, address, phone, email, is_active, id]);

      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to update store' });
    }
  }

  // Delete store
  static async deleteStore(req, res) {
    try {
      const { id } = req.params;
      await db.query('UPDATE stores SET is_active = FALSE WHERE id = $1', [id]);
      return res.status(200).json({ success: true, message: 'Store deactivated' });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to delete store' });
    }
  }

  // Get all users (owners + employees) for a store
  static async getStoreUsers(req, res) {
    try {
      const { storeId } = req.params;
      const result = await db.query(`
        SELECT id, username, role, name, is_active, created_at
        FROM users
        WHERE store_id = $1
        ORDER BY role, name
      `, [storeId]);
      return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to fetch users' });
    }
  }

  // Create owner account
  static async createOwner(req, res) {
    try {
      const { store_id, username, password, name } = req.body;
      if (!store_id || !username || !password || !name) {
        return res.status(400).json({ success: false, error: 'All fields required' });
      }

      const hash = await bcrypt.hash(password, 10);
      const result = await db.query(`
        INSERT INTO users (store_id, username, password_hash, role, name)
        VALUES ($1, $2, $3, 'owner', $4) RETURNING id, username, role, name, store_id
      `, [store_id, username.toLowerCase().trim(), hash, name]);

      return res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
      if (error.message?.includes('unique')) {
        return res.status(400).json({ success: false, error: 'Username already exists' });
      }
      return res.status(500).json({ success: false, error: 'Failed to create owner' });
    }
  }

  // Reset user password
  static async resetPassword(req, res) {
    try {
      const { userId } = req.params;
      const { newPassword } = req.body;
      const hash = await bcrypt.hash(newPassword, 10);
      await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, userId]);
      return res.status(200).json({ success: true, message: 'Password reset successfully' });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to reset password' });
    }
  }

  // Toggle user active status
  static async toggleUser(req, res) {
    try {
      const { userId } = req.params;
      const result = await db.query(`
        UPDATE users SET is_active = NOT is_active WHERE id = $1
        RETURNING id, username, is_active
      `, [userId]);
      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to toggle user' });
    }
  }

  // Get dashboard stats
  static async getStats(req, res) {
    try {
      const result = await db.query(`
        SELECT
          (SELECT COUNT(*) FROM stores WHERE is_active = TRUE) as total_stores,
          (SELECT COUNT(*) FROM users WHERE role = 'owner' AND is_active = TRUE) as total_owners,
          (SELECT COUNT(*) FROM users WHERE role = 'employee' AND is_active = TRUE) as total_employees
      `);
      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to fetch stats' });
    }
  }
}

module.exports = SuperAdminController;