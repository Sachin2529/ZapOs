const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Wrapper to match PGlite API exactly
const db = {
  query: (text, params) => pool.query(text, params),
  exec: (text) => pool.query(text),

  transaction: async (fn) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn({
        query: (text, params) => client.query(text, params)
      });
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
  
};

const initializeDatabase = async () => {
  try {
    console.log('🔧 Connecting to cloud database...');
    // All your existing CREATE TABLE statements stay exactly the same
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

    // Create stock_items table (Raw materials)
await db.exec(`
  CREATE TABLE IF NOT EXISTS stock_items (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    unit VARCHAR(20) NOT NULL,
    quantity DECIMAL(10, 2) DEFAULT 0,
    min_threshold DECIMAL(10, 2) DEFAULT 0,
    cost_per_unit DECIMAL(10, 2) DEFAULT 0,
    category VARCHAR(100),
    notes TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
  );
`);

// Create product_stock_items table (BOM - Bill of Materials)
await db.exec(`
  CREATE TABLE IF NOT EXISTS product_stock_items (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    stock_item_id INTEGER REFERENCES stock_items(id) ON DELETE RESTRICT,
    quantity_used DECIMAL(10, 2) NOT NULL,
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
      CREATE INDEX IF NOT EXISTS idx_stock_items_name ON stock_items(name);
      CREATE INDEX IF NOT EXISTS idx_product_stock_items_product_id ON product_stock_items(product_id);
      CREATE INDEX IF NOT EXISTS idx_product_stock_items_stock_item_id ON product_stock_items(stock_item_id);
    `);
    // ... paste your existing initializeDatabase content here
    console.log('✅ Database connected successfully');
  } catch (error) {
    console.error('❌ Database error:', error);
    throw error;
  }
};
module.exports = { db, initializeDatabase };
//
