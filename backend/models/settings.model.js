const { db } = require('../config/database');

class SettingsModel {
  // Get all settings
  static async getAll() {
    const result = await db.query('SELECT * FROM settings ORDER BY key');
    return result.rows;
  }

  // Get setting by key
  static async get(key) {
    const result = await db.query(
      'SELECT * FROM settings WHERE key = $1',
      [key]
    );
    return result.rows[0] || null;
  }

  // Set/Update setting
  static async set(key, value) {
    const result = await db.query(`
      INSERT INTO settings (key, value, updated_at)
      VALUES ($1, $2, NOW())
      ON CONFLICT (key) 
      DO UPDATE SET value = $2, updated_at = NOW()
      RETURNING *
    `, [key, value]);
    
    return result.rows[0];
  }

  // Get owner phone number
  static async getOwnerPhone() {
    const setting = await this.get('owner_phone');
    return setting?.value || null;
  }

  // Get owner LID (WhatsApp Local ID - primary identifier)
  static async getOwnerLid() {
    const setting = await this.get('owner_lid');
    return setting?.value || null;
  }

  // Set owner phone number
  static async setOwnerPhone(phone) {
    return await this.set('owner_phone', phone);
  }

  // Set owner LID
  static async setOwnerLid(lid) {
    return await this.set('owner_lid', lid);
  }

  // Check if identifier (LID or phone JID) is owner - LID is primary
  static async isOwner(identifier) {
    const ownerLid = await this.getOwnerLid();
    const ownerPhone = await this.getOwnerPhone();
    console.log(`🔍 IsOwner Check: "${identifier}" vs LID:${ownerLid || '—'} phone:${ownerPhone || '—'}`);

    const normalizeLid = (s) => (s || '').replace(/@lid$/, '').replace(/\D/g, '');
    const normalizePhone = (p) => (p || '').replace(/\D/g, '').slice(-10);

    // Primary: LID match
    if (ownerLid && (identifier === ownerLid || normalizeLid(identifier) === normalizeLid(ownerLid))) {
      console.log(`   ✅ LID Match`);
      return true;
    }

    // Fallback: phone match (for @s.whatsapp.net JIDs)
    if (ownerPhone && normalizePhone(identifier) === normalizePhone(ownerPhone)) {
      console.log(`   ✅ Phone Match`);
      if (identifier.includes('@lid')) await this.setOwnerLid(identifier);
      return true;
    }

    console.log(`   ❌ No match`);
    return false;
  }

  // Delete setting
  static async delete(key) {
    const result = await db.query(
      'DELETE FROM settings WHERE key = $1 RETURNING *',
      [key]
    );
    return result.rows[0] || null;
  }
}

module.exports = SettingsModel;
