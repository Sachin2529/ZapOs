const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/database');
const { JWT_SECRET } = require('../middleware/auth.middleware');

class AuthController {

  // Login — owner or superadmin
  static async login(req, res) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ success: false, error: 'Username and password required' });
      }

      const result = await db.query(
        'SELECT * FROM users WHERE username = $1 AND is_active = TRUE',
        [username.toLowerCase().trim()]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ success: false, error: 'Invalid credentials' });
      }

      const user = result.rows[0];

      if (user.role === 'employee') {
        return res.status(401).json({ success: false, error: 'Employees use store code + PIN login' });
      }

      const isValid = await bcrypt.compare(password, user.password_hash);
      if (!isValid) {
        return res.status(401).json({ success: false, error: 'Invalid credentials' });
      }

      // Get store info if owner
      let store = null;
      if (user.store_id) {
        const storeRes = await db.query('SELECT * FROM stores WHERE id = $1', [user.store_id]);
        store = storeRes.rows[0] || null;
      }

      const token = jwt.sign(
        {
          id: user.id,
          username: user.username,
          role: user.role,
          store_id: user.store_id,
          name: user.name
        },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.status(200).json({
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            username: user.username,
            role: user.role,
            name: user.name,
            store_id: user.store_id,
            store
          }
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      return res.status(500).json({ success: false, error: 'Login failed' });
    }
  }

  // Employee login — store code + PIN
  static async employeeLogin(req, res) {
    try {
      const { store_code, pin } = req.body;

      if (!store_code || !pin) {
        return res.status(400).json({ success: false, error: 'Store code and PIN required' });
      }

      // Find store by name or id
      const storeRes = await db.query(
        `SELECT * FROM stores WHERE (LOWER(name) = LOWER($1) OR id::text = $1) AND is_active = TRUE`,
        [store_code]
      );

      if (storeRes.rows.length === 0) {
        return res.status(401).json({ success: false, error: 'Store not found' });
      }

      const store = storeRes.rows[0];

      // Find employee with this PIN in the store
      const empRes = await db.query(
        `SELECT * FROM users WHERE store_id = $1 AND pin = $2 AND role = 'employee' AND is_active = TRUE`,
        [store.id, pin]
      );

      if (empRes.rows.length === 0) {
        return res.status(401).json({ success: false, error: 'Invalid PIN' });
      }

      const employee = empRes.rows[0];

      const token = jwt.sign(
        {
          id: employee.id,
          username: employee.username,
          role: 'employee',
          store_id: store.id,
          name: employee.name
        },
        JWT_SECRET,
        { expiresIn: '1d' }
      );

      return res.status(200).json({
        success: true,
        data: {
          token,
          user: {
            id: employee.id,
            username: employee.username,
            role: 'employee',
            name: employee.name,
            store_id: store.id,
            store
          }
        }
      });
    } catch (error) {
      console.error('Employee login error:', error);
      return res.status(500).json({ success: false, error: 'Login failed' });
    }
  }

  // Get current user info
  static async me(req, res) {
    try {
      const result = await db.query(
        'SELECT id, username, role, name, store_id FROM users WHERE id = $1',
        [req.user.id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'User not found' });
      }
      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to get user' });
    }
  }

  // Change password
  static async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;
      const result = await db.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
      const user = result.rows[0];

      const isValid = await bcrypt.compare(currentPassword, user.password_hash);
      if (!isValid) {
        return res.status(401).json({ success: false, error: 'Current password incorrect' });
      }

      const hash = await bcrypt.hash(newPassword, 10);
      await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id]);

      return res.status(200).json({ success: true, message: 'Password changed successfully' });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to change password' });
    }
  }
}

module.exports = AuthController;