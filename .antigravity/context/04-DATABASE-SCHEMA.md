# 🗄️ Database Schema & Queries

**Project:** Stock Management PWA  
**Document:** Complete Database Reference  
**Last Updated:** 2026-01-03

---

## 1. Database Configuration

### 1.1 Connection Details

**File:** `backend/db.js`

```javascript
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'stock',
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
  max: 20,                    // Max connections in pool
  idleTimeoutMillis: 30000,   // Close idle clients after 30s
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err, client) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

module.exports = pool;
```

---

## 2. Schema Design

### 2.1 Products Table

**Purpose:** Master inventory catalog

```sql
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  stock_quantity INTEGER DEFAULT 0 CHECK (stock_quantity >= 0),
  price DECIMAL(10, 2) NOT NULL CHECK (price > 0),
  cost_price DECIMAL(10, 2),                    -- For profit calculations
  category VARCHAR(100),
  subcategory VARCHAR(100),
  barcode VARCHAR(50) UNIQUE,
  hsn_code VARCHAR(20),                         -- HSN code for GST
  gst_rate DECIMAL(5, 2) DEFAULT 18.00,         -- GST percentage
  min_stock_threshold INTEGER DEFAULT 10,       -- Alert threshold
  unit VARCHAR(20) DEFAULT 'piece',             -- kg, liters, piece, etc.
  brand VARCHAR(100),
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_low_stock ON products(stock_quantity) 
  WHERE stock_quantity < min_stock_threshold;

-- Full-text search index
CREATE INDEX idx_products_search ON products 
  USING GIN(to_tsvector('english', name || ' ' || COALESCE(brand, '') || ' ' || COALESCE(category, '')));

-- Trigger to update 'updated_at'
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### 2.2 Sales Table

**Purpose:** Transaction history and revenue tracking

```sql
CREATE TABLE sales (
  id SERIAL PRIMARY KEY,
  customer_phone VARCHAR(15),
  customer_name VARCHAR(255),
  total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount >= 0),
  payment_mode VARCHAR(20) DEFAULT 'CASH' 
    CHECK (payment_mode IN ('CASH', 'UPI', 'CARD', 'CREDIT')),
  items_json JSONB NOT NULL,                    -- Cart items as JSON
  gst_amount DECIMAL(10, 2) DEFAULT 0,
  discount_amount DECIMAL(10, 2) DEFAULT 0,
  profit_amount DECIMAL(10, 2),                 -- Total - cost prices
  invoice_number VARCHAR(50) UNIQUE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_sales_created_at ON sales(created_at DESC);
CREATE INDEX idx_sales_customer_phone ON sales(customer_phone);
CREATE INDEX idx_sales_payment_mode ON sales(payment_mode);
CREATE INDEX idx_sales_invoice ON sales(invoice_number);

-- GIN index for JSONB queries
CREATE INDEX idx_sales_items ON sales USING GIN(items_json);
```

### 2.3 AI Analyses Table

**Purpose:** Store image analysis history

```sql
CREATE TABLE ai_analyses (
  id SERIAL PRIMARY KEY,
  image_url TEXT,
  image_base64 TEXT,                            -- Store for offline access
  ai_model VARCHAR(50) DEFAULT 'gpt-4-vision',
  prompt_used TEXT,
  detected_items JSONB,                         -- AI response
  confidence_score DECIMAL(3, 2),               -- 0.00 to 1.00
  processing_time_ms INTEGER,
  tokens_used INTEGER,                          -- For cost tracking
  api_cost DECIMAL(10, 4),
  user_id INTEGER,                              -- (Future: multi-user)
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_ai_created_at ON ai_analyses(created_at DESC);
CREATE INDEX idx_ai_model ON ai_analyses(ai_model);
CREATE INDEX idx_ai_items ON ai_analyses USING GIN(detected_items);
```

### 2.4 Customers Table (Optional)

**Purpose:** Customer relationship management

```sql
CREATE TABLE customers (
  id SERIAL PRIMARY KEY,
  phone VARCHAR(15) UNIQUE NOT NULL,
  name VARCHAR(255),
  email VARCHAR(255),
  address TEXT,
  gstin VARCHAR(15),                            -- For B2B customers
  total_purchases DECIMAL(10, 2) DEFAULT 0,
  total_visits INTEGER DEFAULT 0,
  last_visit TIMESTAMP,
  loyalty_points INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_gstin ON customers(gstin);
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### 2.5 Stock Alerts Table

**Purpose:** Automated notifications

```sql
CREATE TABLE stock_alerts (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  alert_type VARCHAR(50) CHECK (alert_type IN 
    ('LOW_STOCK', 'OUT_OF_STOCK', 'EXPIRY_NEAR', 'OVERSTOCK')),
  alert_message TEXT NOT NULL,
  threshold_value INTEGER,
  current_value INTEGER,
  is_resolved BOOLEAN DEFAULT FALSE,
  resolved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_alerts_product ON stock_alerts(product_id);
CREATE INDEX idx_alerts_unresolved ON stock_alerts(is_resolved) 
  WHERE is_resolved = FALSE;
```

---

## 3. Sample Data

### 3.1 Products

```sql
INSERT INTO products 
  (name, stock_quantity, price, cost_price, category, subcategory, 
   hsn_code, gst_rate, min_stock_threshold, unit, brand) 
VALUES
  ('Maggi 2-Minute Noodles', 150, 12.00, 10.00, 'Groceries', 'Instant Food', 
   '19023010', 12.00, 20, 'pack', 'Maggi'),
  
  ('Amul Butter 500g', 80, 245.00, 220.00, 'Dairy', 'Butter', 
   '04051000', 12.00, 15, 'pack', 'Amul'),
  
  ('Parle-G Biscuits 800g', 200, 40.00, 35.00, 'Biscuits', 'Glucose', 
   '19053100', 18.00, 30, 'pack', 'Parle'),
  
  ('Tata Salt 1kg', 120, 22.00, 18.00, 'Groceries', 'Condiments', 
   '25010091', 5.00, 25, 'pack', 'Tata'),
  
  ('Coca Cola 600ml', 100, 40.00, 32.00, 'Beverages', 'Soft Drinks', 
   '22021000', 28.00, 20, 'bottle', 'Coca-Cola'),
  
  ('Fortune Sunflower Oil 1L', 60, 185.00, 165.00, 'Groceries', 'Cooking Oil', 
   '15121100', 5.00, 10, 'bottle', 'Fortune');
```

### 3.2 Sales

```sql
INSERT INTO sales 
  (customer_phone, customer_name, total_amount, payment_mode, 
   items_json, gst_amount, discount_amount, invoice_number) 
VALUES
  ('919876543210', 'Rajesh Kumar', 274.00, 'UPI',
   '[{"name":"Maggi 2-Minute Noodles","quantity":2,"price":12,"gst":12},
     {"name":"Amul Butter 500g","quantity":1,"price":245,"gst":12}]'::jsonb,
   32.00, 0.00, 'INV-20260103-001'),
  
  ('918765432109', 'Priya Sharma', 162.00, 'CASH',
   '[{"name":"Parle-G Biscuits 800g","quantity":2,"price":40,"gst":18},
     {"name":"Tata Salt 1kg","quantity":2,"price":22,"gst":5}]'::jsonb,
   18.00, 10.00, 'INV-20260103-002');
```

---

## 4. Common Queries

### 4.1 Inventory Queries

#### Get All Products with Low Stock
```sql
SELECT id, name, stock_quantity, min_stock_threshold
FROM products
WHERE stock_quantity < min_stock_threshold
  AND is_active = TRUE
ORDER BY stock_quantity ASC;
```

#### Search Products (Full-Text)
```sql
SELECT id, name, category, price, stock_quantity
FROM products
WHERE to_tsvector('english', name || ' ' || COALESCE(brand, '') || ' ' || COALESCE(category, ''))
      @@ plainto_tsquery('english', 'maggi noodles')
  AND is_active = TRUE
ORDER BY ts_rank(to_tsvector('english', name), plainto_tsquery('english', 'maggi')) DESC
LIMIT 10;
```

#### Update Stock (Upsert Pattern - Used by AI)
```sql
INSERT INTO products 
  (name, stock_quantity, price, category, subcategory) 
VALUES ($1, $2, $3, $4, $5)
ON CONFLICT (name) 
DO UPDATE SET 
  stock_quantity = CASE 
    WHEN $6 = 'ADD' THEN products.stock_quantity + EXCLUDED.stock_quantity
    ELSE products.stock_quantity - EXCLUDED.stock_quantity
  END,
  price = EXCLUDED.price,
  category = EXCLUDED.category,
  subcategory = EXCLUDED.subcategory,
  updated_at = NOW()
RETURNING *;
```

### 4.2 Sales Analytics Queries

#### Monthly Revenue Report
```sql
SELECT 
  TO_CHAR(created_at, 'Mon YYYY') as month,
  COUNT(*) as total_sales,
  SUM(total_amount) as revenue,
  SUM(gst_amount) as total_gst,
  SUM(discount_amount) as total_discounts,
  AVG(total_amount) as avg_sale_value
FROM sales
WHERE created_at >= NOW() - INTERVAL '12 months'
GROUP BY TO_CHAR(created_at, 'YYYY-MM'), TO_CHAR(created_at, 'Mon YYYY')
ORDER BY TO_CHAR(created_at, 'YYYY-MM') DESC;
```

#### Top Selling Products
```sql
SELECT 
  jsonb_array_elements(items_json)->>'name' as product_name,
  SUM((jsonb_array_elements(items_json)->>'quantity')::INTEGER) as total_quantity,
  SUM((jsonb_array_elements(items_json)->>'quantity')::INTEGER * 
      (jsonb_array_elements(items_json)->>'price')::DECIMAL) as total_revenue,
  COUNT(DISTINCT id) as number_of_sales
FROM sales
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY product_name
ORDER BY total_quantity DESC
LIMIT 10;
```

#### Payment Mode Distribution
```sql
SELECT 
  payment_mode,
  COUNT(*) as transaction_count,
  SUM(total_amount) as total_amount,
  ROUND(SUM(total_amount) * 100.0 / (SELECT SUM(total_amount) FROM sales), 2) as percentage
FROM sales
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY payment_mode
ORDER BY total_amount DESC;
```

#### Customer Lifetime Value
```sql
SELECT 
  customer_phone,
  customer_name,
  COUNT(*) as total_purchases,
  SUM(total_amount) as lifetime_value,
  AVG(total_amount) as avg_purchase_value,
  MAX(created_at) as last_purchase_date
FROM sales
WHERE customer_phone IS NOT NULL
GROUP BY customer_phone, customer_name
ORDER BY lifetime_value DESC
LIMIT 20;
```

### 4.3 AI Analytics Queries

#### Average Confidence Score by Model
```sql
SELECT 
  ai_model,
  COUNT(*) as total_analyses,
  ROUND(AVG(confidence_score), 3) as avg_confidence,
  ROUND(AVG(processing_time_ms), 0) as avg_processing_ms,
  SUM(api_cost) as total_cost
FROM ai_analyses
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY ai_model
ORDER BY total_analyses DESC;
```

#### Most Detected Items
```sql
SELECT 
  jsonb_array_elements(detected_items)->>'name' as item_name,
  COUNT(*) as detection_count,
  ROUND(AVG((jsonb_array_elements(detected_items)->>'confidence')::DECIMAL), 3) as avg_confidence
FROM ai_analyses
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY item_name
ORDER BY detection_count DESC
LIMIT 10;
```

---

## 5. Stored Procedures

### 5.1 Process Sale Transaction

```sql
CREATE OR REPLACE FUNCTION process_sale(
  p_customer_phone VARCHAR,
  p_customer_name VARCHAR,
  p_cart JSONB,
  p_payment_mode VARCHAR,
  p_discount DECIMAL DEFAULT 0
)
RETURNS TABLE(
  sale_id INTEGER,
  invoice_number VARCHAR,
  total_amount DECIMAL
) AS $$
DECLARE
  v_sale_id INTEGER;
  v_invoice VARCHAR;
  v_total DECIMAL := 0;
  v_gst DECIMAL := 0;
  v_item JSONB;
BEGIN
  -- Generate invoice number
  v_invoice := 'INV-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || 
               LPAD(NEXTVAL('invoice_seq')::TEXT, 4, '0');
  
  -- Calculate totals
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_cart)
  LOOP
    v_total := v_total + (v_item->>'quantity')::INTEGER * (v_item->>'price')::DECIMAL;
    v_gst := v_gst + (v_item->>'quantity')::INTEGER * (v_item->>'price')::DECIMAL * 
             (v_item->>'gst')::DECIMAL / 100;
  END LOOP;
  
  v_total := v_total - p_discount;
  
  -- Insert sale
  INSERT INTO sales (customer_phone, customer_name, total_amount, payment_mode, 
                     items_json, gst_amount, discount_amount, invoice_number)
  VALUES (p_customer_phone, p_customer_name, v_total, p_payment_mode, 
          p_cart, v_gst, p_discount, v_invoice)
  RETURNING id INTO v_sale_id;
  
  -- Update stock for each item
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_cart)
  LOOP
    UPDATE products 
    SET stock_quantity = stock_quantity - (v_item->>'quantity')::INTEGER
    WHERE name = v_item->>'name';
  END LOOP;
  
  RETURN QUERY SELECT v_sale_id, v_invoice, v_total;
END;
$$ LANGUAGE plpgsql;

-- Create sequence for invoice numbers
CREATE SEQUENCE IF NOT EXISTS invoice_seq START 1;
```

---

## 6. Database Migrations

### Migration 001: Initial Schema

**File:** `db/migrations/001_create_tables.sql`

```sql
-- Run this to set up the database from scratch
\c stock;

-- Create tables in order
\i db/migrations/001_products.sql
\i db/migrations/002_sales.sql
\i db/migrations/003_ai_analyses.sql
\i db/migrations/004_customers.sql
\i db/migrations/005_stock_alerts.sql

-- Insert sample data
\i db/seeds/sample_products.sql
```

### Migration Tracking

```sql
CREATE TABLE schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO schema_migrations (version) VALUES (1);
```

---

## 7. Backup & Restore

### 7.1 Backup Commands

```bash
# Full database backup
pg_dump -U postgres -d stock -F c -f stock_backup_$(date +%Y%m%d).dump

# Schema only
pg_dump -U postgres -d stock --schema-only -f schema.sql

# Data only
pg_dump -U postgres -d stock --data-only -f data.sql
```

### 7.2 Restore Commands

```bash
# Restore from custom format
pg_restore -U postgres -d stock_restore stock_backup_20260103.dump

# Restore from SQL
psql -U postgres -d stock < backup.sql
```

---

## 8. Performance Optimization

### 8.1 Query Optimization Tips

1. **Use EXPLAIN ANALYZE** to check query plans
2. **Add indexes** on frequently queried columns
3. **Use LIMIT** for pagination
4. **Avoid SELECT *** - specify columns
5. **Use connection pooling** (already configured)

### 8.2 Index Maintenance

```sql
-- Rebuild indexes monthly
REINDEX TABLE products;
REINDEX TABLE sales;

-- Update statistics
ANALYZE products;
ANALYZE sales;

-- Find missing indexes
SELECT schemaname, tablename, attname, n_distinct, correlation
FROM pg_stats
WHERE schemaname = 'public' AND tablename IN ('products', 'sales')
ORDER BY abs(correlation) DESC;
```

---

**Document Version:** 1.0  
**Database Version:** PostgreSQL 16.1  
**Last Updated:** 2026-01-03
