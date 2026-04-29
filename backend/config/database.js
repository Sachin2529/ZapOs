const { PGlite } = require('@electric-sql/pglite');
const path = require('path');

// Use DATA_DIR env variable (set by Electron) or fallback to local
const dataDir = process.env.DATA_DIR
  ? `file://${process.env.DATA_DIR}`
  : `file://${path.join(__dirname, '..', 'data')}`;

console.log('PGlite data directory:', dataDir);

const db = new PGlite(dataDir);

// Initialize database with schema
const initializeDatabase = async () => {
  try {
    console.log('🔧 Initializing PGlite database...');

    // Create products table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        stock_quantity INTEGER DEFAULT 0 CHECK (stock_quantity >= 0),
        price DECIMAL(10, 2) NOT NULL CHECK (price > 0),
        cost_price DECIMAL(10, 2),
        category VARCHAR(100),
        subcategory VARCHAR(100),
        barcode VARCHAR(50) UNIQUE,
        hsn_code VARCHAR(20),
        gst_rate DECIMAL(5, 2) DEFAULT 18.00,
        min_stock_threshold INTEGER DEFAULT 10,
        unit VARCHAR(20) DEFAULT 'piece',
        brand VARCHAR(100),
        description TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        image_url TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create sales table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS sales (
        id SERIAL PRIMARY KEY,
        customer_phone VARCHAR(15),
        customer_name VARCHAR(255),
        total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount >= 0),
        payment_mode VARCHAR(20) DEFAULT 'CASH' 
          CHECK (payment_mode IN ('CASH', 'UPI', 'CARD', 'CREDIT')),
        items_json JSONB NOT NULL,
        gst_amount DECIMAL(10, 2) DEFAULT 0,
        discount_amount DECIMAL(10, 2) DEFAULT 0,
        profit_amount DECIMAL(10, 2),
        invoice_number VARCHAR(50) UNIQUE,
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create AI analyses table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS ai_analyses (
        id SERIAL PRIMARY KEY,
        image_url TEXT,
        image_base64 TEXT,
        ai_model VARCHAR(50) DEFAULT 'gpt-4-vision',
        prompt_used TEXT,
        detected_items JSONB,
        confidence_score DECIMAL(3, 2),
        processing_time_ms INTEGER,
        tokens_used INTEGER,
        api_cost DECIMAL(10, 4),
        user_id INTEGER,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create settings table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key VARCHAR(100) PRIMARY KEY,
        value TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create sale_items table (Relational line items)
    await db.exec(`
      CREATE TABLE IF NOT EXISTS sale_items (
        id SERIAL PRIMARY KEY,
        sale_id INTEGER REFERENCES sales(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id),
        product_name VARCHAR(255),
        quantity DECIMAL(10, 2) NOT NULL,
        unit_price DECIMAL(10, 2) NOT NULL,
        total_price DECIMAL(10, 2) NOT NULL,
        cost_price DECIMAL(10, 2),
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create stock_logs table (For auditing)
    await db.exec(`
      CREATE TABLE IF NOT EXISTS stock_logs (
        id SERIAL PRIMARY KEY,
        product_id INTEGER REFERENCES products(id),
        change_amount DECIMAL(10, 2) NOT NULL,
        previous_stock DECIMAL(10, 2),
        new_stock DECIMAL(10, 2),
        reason VARCHAR(100) NOT NULL, -- 'SALE', 'PURCHASE', 'ADJUSTMENT', 'DAMAGE', 'RETURN'
        reference_id INTEGER,         -- sale_id or other transaction ID
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create indexes
    await db.exec(`
      CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
      CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_sales_customer_phone ON sales(customer_phone);
      CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
      CREATE INDEX IF NOT EXISTS idx_stock_logs_product_id ON stock_logs(product_id);
      CREATE INDEX IF NOT EXISTS idx_stock_logs_created_at ON stock_logs(created_at DESC);
    `);

    console.log('✅ Database initialized successfully');
    
    // Insert sample data if products table is empty
    const result = await db.query('SELECT COUNT(*) as count FROM products');
    if (result.rows[0].count === 0) {
      await insertSampleData();
    }
  } catch (error) {
    console.error('❌ Database initialization error:', error);
    throw error;
  }
};

// Insert sample products
const insertSampleData = async () => {
  try {
    console.log('📦 Inserting sample data...');
    
    await db.exec(`
      INSERT INTO products (name, stock_quantity, price, cost_price, category, subcategory, hsn_code, gst_rate, min_stock_threshold, unit, brand)
      VALUES
        ('Maggi 2-Minute Noodles', 150, 12.00, 10.00, 'Groceries', 'Instant Food', '19023010', 12.00, 20, 'pack', 'Maggi'),
        ('Amul Butter 500g', 80, 245.00, 220.00, 'Dairy', 'Butter', '04051000', 12.00, 15, 'pack', 'Amul'),
        ('Parle-G Biscuits 800g', 200, 40.00, 35.00, 'Biscuits', 'Glucose', '19053100', 18.00, 30, 'pack', 'Parle'),
        ('Tata Salt 1kg', 120, 22.00, 18.00, 'Groceries', 'Condiments', '25010091', 5.00, 25, 'pack', 'Tata'),
        ('Coca Cola 600ml', 100, 40.00, 32.00, 'Beverages', 'Soft Drinks', '22021000', 28.00, 20, 'bottle', 'Coca-Cola'),
        ('Fortune Sunflower Oil 1L', 60, 185.00, 165.00, 'Groceries', 'Cooking Oil', '15121100', 5.00, 10, 'bottle', 'Fortune')
      ON CONFLICT (name) DO NOTHING;
    `);
    
    console.log('✅ Sample data inserted');
  } catch (error) {
    console.error('Error inserting sample data:', error);
  }
};

module.exports = { db, initializeDatabase };
