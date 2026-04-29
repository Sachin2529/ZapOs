# 🖥️ Backend Rules - Express + PostgreSQL

**Tech Stack:** Node.js 18+, Express 5, PostgreSQL 16  
**Priority:** 🟡 IMPORTANT

---

## 📁 File Structure

```javascript
✅ CORRECT:
server.js              // Entry point
userController.js      // Controllers
authService.js         // Services
productModel.js        // Models

❌ INCORRECT:
Server.js              // Should be lowercase
user-controller.js     // Use camelCase
auth_service.js        // Not snake_case
```

---

## 🗄️ Database Queries

```javascript
✅ ALWAYS use parameterized queries
✅ ALWAYS specify columns (never SELECT *)
✅ ALWAYS use transactions for multi-step operations
✅ ALWAYS handle connection errors
✅ NEVER use string interpolation for SQL

// ✅ CORRECT
const getProduct = async (id) => {
  const result = await pool.query(
    'SELECT id, name, price, stock FROM products WHERE id = $1',
    [id]
  );
  return result.rows[0];
};

// ❌ CRITICAL - SQL Injection
const getProduct = async (id) => {
  const result = await pool.query(
    `SELECT * FROM products WHERE id = ${id}`  // ❌ NEVER
  );
  return result.rows[0];
};

// ✅ CORRECT - Transaction
const createSaleWithStock = async (saleData) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    const sale = await client.query(
      'INSERT INTO sales (...) VALUES ($1, $2) RETURNING *',
      [saleData.amount, saleData.customer]
    );
    
    await client.query(
      'UPDATE products SET stock = stock - $1 WHERE id = $2',
      [quantity, productId]
    );
    
    await client.query('COMMIT');
    return sale.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};
```

---

## 🛣️ API Routes

```javascript
✅ ALWAYS use consistent response format
✅ ALWAYS validate input
✅ ALWAYS handle errors
✅ ALWAYS use HTTP status codes correctly
✅ NEVER expose internal errors to client

// ✅ CORRECT
app.post('/api/products', async (req, res) => {
  try {
    // 1. Validate
    const { name, price } = req.body;
    if (!name || typeof price !== 'number') {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_INPUT', message: 'Missing required fields' }
      });
    }
    
    // 2. Business logic
    const product = await productModel.create({ name, price });
    
    // 3. Consistent response
    return res.status(201).json({
      success: true,
      data: product,
      message: 'Product created'
    });
    
  } catch (error) {
    console.error('Error creating product:', error);
    return res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'Failed to create product' }
    });
  }
});
```

---

## ✅ Input Validation

```javascript
✅ ALWAYS validate data types
✅ ALWAYS check string lengths
✅ ALWAYS sanitize inputs
✅ ALWAYS validate against allowed values
✅ NEVER trust client-side validation alone

// ✅ CORRECT - Comprehensive validation
const validateProduct = (data) => {
  const errors = [];
  
  // Required fields
  if (!data.name || typeof data.name !== 'string') {
    errors.push('Name is required and must be string');
  }
  
  // Length limits
  if (data.name && (data.name.length < 2 || data.name.length > 255)) {
    errors.push('Name must be 2-255 characters');
  }
  
  // Number validation
  if (typeof data.price !== 'number' || data.price <= 0) {
    errors.push('Price must be positive number');
  }
  
  // Enum validation
  const allowedCategories = ['groceries', 'dairy', 'beverages'];
  if (data.category && !allowedCategories.includes(data.category)) {
    errors.push('Invalid category');
  }
  
  return errors.length === 0 ? null : errors;
};
```

---

## 🔐 Security

```javascript
✅ ALWAYS use environment variables for secrets
✅ ALWAYS implement rate limiting
✅ ALWAYS enable CORS for specific origins only
✅ ALWAYS log security events
✅ NEVER expose error stack traces

// ✅ CORRECT - CORS
const cors = require('cors');
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'],
  credentials: true
}));

// ✅ CORRECT - Rate limiting
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 100
});
app.use('/api/', limiter);

// ✅ CORRECT - Error handling (no stack trace)
app.use((error, req, res, next) => {
  logger.error('Error:', error);  // Log internally
  res.status(500).json({
    success: false,
    error: { code: 'SERVER_ERROR', message: 'Internal server error' }
    // ❌ NEVER: stack: error.stack
  });
});
```

---

## 📡 External APIs

```javascript
✅ ALWAYS use try-catch for API calls
✅ ALWAYS implement retry logic
✅ ALWAYS set timeouts
✅ ALWAYS handle rate limits
✅ NEVER expose API keys in responses

// ✅ CORRECT - OpenAI call
const analyzeImage = async (imageBase64) => {
  try {
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-4-vision-preview',
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: 'Analyze this image' },
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }
          ]
        }]
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
        },
        timeout: 30000  // 30 second timeout
      }
    );
    
    return response.data.choices[0].message.content;
    
  } catch (error) {
    if (error.response?.status === 429) {
      throw new Error('AI_RATE_LIMIT');
    }
    if (error.code === 'ECONNABORTED') {
      throw new Error('AI_TIMEOUT');
    }
    throw new Error('AI_ERROR');
  }
};
```

---

## 📝 Logging

```javascript
✅ ALWAYS use Winston (not console.log)
✅ ALWAYS log errors with context
✅ ALWAYS log security events
✅ NEVER log sensitive data (passwords,tokens)

// ✅ CORRECT - Winston setup
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

// Usage
logger.info('Product created', { productId: 123, userId: 456 });
logger.error('Database error', { error: error.message, query: 'SELECT...' });

// ❌ NEVER log sensitive data
logger.info('User logged in', { password: '...' });  // ❌
logger.info('API call', { apiKey: process.env.KEY }); // ❌
```

---

## 🔄 Async Operations

```javascript
✅ ALWAYS use async/await
✅ ALWAYS handle Promise rejections
✅ NEVER use .then() chaining
✅ NEVER forget try-catch

// ✅ CORRECT
const fetchUserData = async (userId) => {
  try {
    const user = await userModel.findById(userId);
    const orders = await orderModel.findByUserId(userId);
    return { user, orders };
  } catch (error) {
    logger.error('Failed to fetch user data', { userId, error });
    throw error;
  }
};

// ❌ INCORRECT
const fetchUserData = (userId) => {
  return userModel.findById(userId)
    .then(user => orderModel.findByUserId(userId)
      .then(orders => ({ user, orders })));  // ❌ Use async/await
};
```

---

## 🌍 Environment Variables

```javascript
✅ ALWAYS check required env vars on startup
✅ ALWAYS provide defaults for non-sensitive vars
✅ ALWAYS use dotenv in development
✅ NEVER commit .env files

// ✅ CORRECT - Validate on startup
const requiredEnvVars = [
  'DB_PASSWORD',
  'JWT_SECRET',
  'OPENAI_API_KEY'
];

requiredEnvVars.forEach(varName => {
  if (!process.env[varName]) {
    console.error(`❌ Missing required environment variable: ${varName}`);
    process.exit(1);
  }
});

const PORT = process.env.PORT || 5000;  // Default for non-sensitive
const NODE_ENV = process.env.NODE_ENV || 'development';
```

---

## 📦 Response Format

```javascript
✅ ALWAYS return consistent JSON structure
✅ ALWAYS include success boolean
✅ ALWAYS include appropriate status codes

// ✅ CORRECT - Success
res.status(200).json({
  success: true,
  data: { id: 1, name: 'Product' },
  message: 'Product retrieved'
});

// ✅ CORRECT - Error
res.status(400).json({
  success: false,
  error: {
    code: 'VALIDATION_ERROR',
    message: 'Invalid input',
    details: ['Name is required']
  }
});

// ✅ CORRECT - Pagination
res.status(200).json({
  success: true,
  data: [...],
  pagination: {
    total: 100,
    limit: 20,
    offset: 0,
    hasMore: true
  }
});
```

---

## ✅ Pre-Commit Checklist

- [ ] All queries use parameterized parameters ($1, $2)
- [ ] Input validation on all endpoints
- [ ] Errors logged with Winston
- [ ] No console.log in code
- [ ] CORS configured correctly
- [ ] Rate limiting enabled
- [ ] Environment variables documented
- [ ] Response format consistent

---

**Max route handler: 50 lines | Use services for complex logic!**
