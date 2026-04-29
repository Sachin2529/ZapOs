# 🗄️ Database Rules - PostgreSQL

**Database:** PostgreSQL 16  
**Priority:** 🔴 CRITICAL

---

## 🔒 Query Security

```sql
✅ ALWAYS use parameterized queries ($1, $2, $3)
✅ NEVER use string interpolation
✅ NEVER concatenate user input into SQL

-- ✅ CORRECT
pool.query('SELECT * FROM products WHERE id = $1', [productId])

-- ❌ CRITICAL VIOLATION - SQL Injection
pool.query(`SELECT * FROM products WHERE id = ${productId}`)
pool.query(`SELECT * FROM products WHERE name = '${productName}'`)
```

---

## 📊 Query Optimization

```sql
✅ ALWAYS specify columns (avoid SELECT *)
✅ ALWAYS use LIMIT for large result sets
✅ ALWAYS add indexes on WHERE/JOIN columns
✅ ALWAYS use EXPLAIN ANALYZE to check performance
✅ NEVER fetch all rows without pagination

-- ✅ CORRECT
SELECT id, name, price, stock_quantity 
FROM products 
WHERE category = $1 
ORDER BY created_at DESC 
LIMIT 20 OFFSET 0;

-- ❌ INCORRECT
SELECT * FROM products;  -- Too broad, no limit
```

---

## 🔑 Indexes

```sql
✅ ALWAYS add indexes for:
  - Foreign keys
  - WHERE clause columns
  - ORDER BY columns
  - JOIN columns

-- ✅ CORRECT
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_sales_created_at ON sales(created_at DESC);
CREATE INDEX idx_sales_customer_phone ON sales(customer_phone);

-- For full-text search
CREATE INDEX idx_products_search ON products 
  USING GIN(to_tsvector('english', name || ' ' || COALESCE(description, '')));
```

---

## 🔄 Transactions

```javascript
✅ ALWAYS use transactions for multi-step operations
✅ ALWAYS commit or rollback explicitly
✅ ALWAYS release client after transaction
✅ NEVER leave transactions open

// ✅ CORRECT
const client = await pool.connect();
try {
  await client.query('BEGIN');
  
  // Step 1
  await client.query('INSERT INTO sales (...) VALUES ($1, $2)', [...]);
  
  // Step 2
  await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [...]);
  
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();  // IMPORTANT
}
```

---

## 📝 Naming Conventions

```sql
✅ ALWAYS use snake_case for tables and columns
✅ ALWAYS use plural for table names
✅ ALWAYS use descriptive names
✅ ALWAYS add _at suffix for timestamps

-- ✅ CORRECT
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  product_name VARCHAR(255),
  stock_quantity INTEGER,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ❌ INCORRECT
CREATE TABLE Product (           -- Should be lowercase plural
  ID int,                        -- Should be lowercase
  ProductName varchar(255),      -- Should be snake_case
  Stock int,                     -- Not descriptive
  CreatedDate timestamp         -- Should be created_at
);
```

---

## 🔗 Foreign Keys

```sql
✅ ALWAYS define foreign key constraints
✅ ALWAYS specify ON DELETE behavior
✅ ALWAYS add indexes on foreign keys

-- ✅ CORRECT
CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);
```

---

## ✅ Data Validation

```sql
✅ ALWAYS use CHECK constraints for validation
✅ ALWAYS use NOT NULL for required fields
✅ ALWAYS set DEFAULT values where appropriate
✅ ALWAYS use UNIQUE for unique fields

-- ✅ CORRECT
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  price DECIMAL(10, 2) NOT NULL CHECK (price > 0),
  stock_quantity INTEGER DEFAULT 0 CHECK (stock_quantity >= 0),
  category VARCHAR(100) CHECK (category IN ('groceries', 'dairy', 'beverages')),
  is_active BOOLEAN DEFAULT TRUE NOT NULL
);
```

---

## 📅 Timestamps

```sql
✅ ALWAYS add created_at to every table
✅ ALWAYS add updated_at if records can be modified
✅ ALWAYS use triggers for auto-updating updated_at

-- ✅ CORRECT - Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_products_updated_at 
BEFORE UPDATE ON products
FOR EACH ROW 
EXECUTE FUNCTION update_updated_at_column();
```

---

## 🔍 Complex Queries

```sql
✅ ALWAYS use proper JOINs (not WHERE for joins)
✅ ALWAYS use table aliases for readability
✅ ALWAYS format multi-line queries for readability
✅ NEVER use implicit joins

-- ✅ CORRECT
SELECT 
  p.id,
  p.name,
  p.price,
  c.name AS category_name,
  COUNT(oi.id) AS times_sold
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
LEFT JOIN order_items oi ON p.id = oi.product_id
WHERE p.is_active = TRUE
GROUP BY p.id, p.name, p.price, c.name
ORDER BY times_sold DESC
LIMIT 10;

-- ❌ INCORRECT - Implicit join
SELECT products.name, categories.name
FROM products, categories
WHERE products.category_id = categories.id;  -- Use JOIN instead
```

---

## 📦 JSONB Usage

```sql
✅ Use JSONB for flexible/dynamic data
✅ ALWAYS add GIN indexes for JSONB queries
✅ NEVER store relational data as JSON

-- ✅ CORRECT - Cart items as JSONB
CREATE TABLE sales (
  id SERIAL PRIMARY KEY,
  items_json JSONB NOT NULL,  -- Dynamic cart structure
  total_amount DECIMAL(10, 2) NOT NULL
);

CREATE INDEX idx_sales_items ON sales USING GIN(items_json);

-- Query JSONB
SELECT * FROM sales 
WHERE items_json @> '[{"name": "Maggi"}]'::jsonb;
```

---

## 🔄 Migrations

```sql
✅ ALWAYS create migration scripts for schema changes
✅ ALWAYS number migrations sequentially
✅ ALWAYS include rollback (DOWN) script
✅ NEVER modify existing migrations

-- ✅ CORRECT - Migration naming
001_create_products_table.sql
002_add_category_to_products.sql
003_create_sales_table.sql

-- Migration content
-- UP
ALTER TABLE products ADD COLUMN barcode VARCHAR(50) UNIQUE;

-- DOWN (in separate file or comment)
-- ALTER TABLE products DROP COLUMN barcode;
```

---

## 💾 Backup Strategy

```bash
✅ ALWAYS backup before schema changes
✅ ALWAYS test restore procedure
✅ ALWAYS automate daily backups

# Full backup
pg_dump -U postgres -d stock -F c -f backup_$(date +%Y%m%d).dump

# Restore
pg_restore -U postgres -d stock_restore backup_20260103.dump
```

---

## 📊 Performance Monitoring

```sql
✅ ALWAYS use EXPLAIN ANALYZE for slow queries
✅ ALWAYS monitor query execution times
✅ ALWAYS check for missing indexes

-- Check query plan
EXPLAIN ANALYZE 
SELECT * FROM products WHERE category = 'groceries';

-- Find slow queries (PostgreSQL)
SELECT query, mean_exec_time, calls
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 10;

-- Find missing indexes
SELECT 
  schemaname, 
  tablename, 
  attname, 
  n_distinct, 
  correlation
FROM pg_stats
WHERE schemaname = 'public' 
  AND correlation < 0.5
ORDER BY n_distinct DESC;
```

---

## 🚫 Common Mistakes

```sql
❌ NEVER use LIKE without index (slow)
❌ NEVER use OR in WHERE (consider UNION)
❌ NEVER use functions on indexed columns
❌ NEVER forget to VACUUM ANALYZE periodically

-- ❌ INCORRECT - Function on indexed column
SELECT * FROM products WHERE LOWER(name) = 'maggi';

-- ✅ CORRECT - Use functional index or case-insensitive search
CREATE INDEX idx_products_name_lower ON products(LOWER(name));
-- OR
SELECT * FROM products WHERE name ILIKE 'maggi';
```

---

## ✅ Pre-Deployment Checklist

- [ ] All queries use parameterized parameters
- [ ] Indexes added for WHERE/JOIN columns
- [ ] Foreign keys defined with ON DELETE
- [ ] Timestamps (created_at, updated_at) present
- [ ] Constraints (NOT NULL, CHECK) defined
- [ ] Migration scripts created
- [ ] Backup taken before deployment
- [ ] EXPLAIN ANALYZE run on complex queries

---

**Never modify production DB without backup!**
