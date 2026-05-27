const bcrypt = require('bcryptjs');
const { db } = require('../config/database');

class OwnerController {

  // Get employees of owner's store
  static async getEmployees(req, res) {
    try {
      const store_id = req.user.store_id;
      const result = await db.query(`
        SELECT id, username, name, pin, is_active, created_at
        FROM users
        WHERE store_id = $1 AND role = 'employee'
        ORDER BY name
      `, [store_id]);
      return res.status(200).json({ success: true, data: result.rows });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to fetch employees' });
    }
  }

  // Create employee
  static async createEmployee(req, res) {
    try {
      const store_id = req.user.store_id;
      const { name, pin } = req.body;

      if (!name || !pin) {
        return res.status(400).json({ success: false, error: 'Name and PIN required' });
      }

      // Auto generate username from name
      const username = `emp_${name.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}`;

      const result = await db.query(`
        INSERT INTO users (store_id, username, pin, role, name)
        VALUES ($1, $2, $3, 'employee', $4)
        RETURNING id, username, name, pin, role
      `, [store_id, username, pin, name]);

      return res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to create employee' });
    }
  }

  // Update employee PIN
  static async updateEmployeePin(req, res) {
    try {
      const store_id = req.user.store_id;
      const { id } = req.params;
      const { pin, name } = req.body;

      const result = await db.query(`
        UPDATE users SET
          pin = COALESCE($1, pin),
          name = COALESCE($2, name),
          updated_at = NOW()
        WHERE id = $3 AND store_id = $4 AND role = 'employee'
        RETURNING id, username, name, pin
      `, [pin, name, id, store_id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Employee not found' });
      }

      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to update employee' });
    }
  }

  // Delete employee
  static async deleteEmployee(req, res) {
    try {
      const store_id = req.user.store_id;
      const { id } = req.params;
      await db.query(
        `UPDATE users SET is_active = FALSE WHERE id = $1 AND store_id = $2 AND role = 'employee'`,
        [id, store_id]
      );
      return res.status(200).json({ success: true, message: 'Employee removed' });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to delete employee' });
    }
  }
}

module.exports = OwnerController;