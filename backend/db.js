// Legacy db.js - For backward compatibility
// Use config/database.js for new code

const { db } = require('./config/database');

// Export PGlite instance for backward compatibility
module.exports = db;