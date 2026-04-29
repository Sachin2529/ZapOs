# 🔒 Security Rules

**Enforcement Level:** 🔴 CRITICAL  
**Last Updated:** 2026-01-03

---

## ⚠️ CRITICAL SECURITY RULES

### 🔴 NEVER commit these to Git:

```bash
❌ FORBIDDEN:
- API keys (OpenAI, OpenRouter, etc.)
- Database passwords
- JWT secrets
- Private keys (.pem, .key files)
- .env files with real credentials
- Customer data or PII

✅ ALLOWED:
- .env.example with placeholder values
- Public configuration
- Sample/dummy data
```

**Prevention:**
```bash
# .gitignore (already configured)
.env
.env.local
*.key
*.pem
config/secrets.json
```

---

## 1. Input Validation

### 1.1 Frontend Validation

```javascript
✅ CORRECT:
const updateStock = async (sentence) => {
  // Validate before sending to API
  if (!sentence || typeof sentence !== 'string') {
    toast.error('Invalid input');
    return;
  }
  
  if (sentence.length < 5 || sentence.length > 500) {
    toast.error('Input must be 5-500 characters');
    return;
  }
  
  // Sanitize input
  const sanitized = sentence.trim();
  
  // Send to API
  await api.post('/stock/update', { sentence: sanitized });
};

❌ INCORRECT:
const updateStock = async (sentence) => {
  // No validation - security risk
  await api.post('/stock/update', { sentence });
};
```

**Validation Rules:**
- 🔴 Validate ALL user inputs (text, numbers, files)
- Check data types, lengths, formats
- Sanitize inputs (trim whitespace, remove HTML)
- Show user-friendly error messages
- Validate on BOTH frontend AND backend

### 1.2 Backend Validation

```javascript
✅ CORRECT:
const updateStock = async (req, res) => {
  try {
    const { sentence } = req.body;
    
    // Type validation
    if (typeof sentence !== 'string') {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_TYPE', message: 'Sentence must be a string' }
      });
    }
    
    // Length validation
    if (sentence.length < 5 || sentence.length > 500) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_LENGTH', message: 'Sentence must be 5-500 characters' }
      });
    }
    
    // Pattern validation (optional)
    const pattern = /^[a-zA-Z0-9\s,.-]+$/;
    if (!pattern.test(sentence)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_CHARACTERS', message: 'Invalid characters detected' }
      });
    }
    
    // Proceed with business logic
    // ...
    
  } catch (error) {
    logger.error('Validation error:', error);
    return res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Server error' }
    });
  }
};

❌ INCORRECT:
const updateStock = async (req, res) => {
  const { sentence } = req.body;
  // No validation - direct use of user input
  const result = await aiService.extract(sentence);
  res.json(result);
};
```

---

## 2. SQL Injection Prevention

### 2.1 Always Use Parameterized Queries

```javascript
✅ CORRECT:
// PostgreSQL parameterized query
const getProduct = async (productName) => {
  const result = await pool.query(
    'SELECT * FROM products WHERE name = $1',
    [productName]  // Parameters array - SAFE
  );
  return result.rows[0];
};

const searchProducts = async (query) => {
  const result = await pool.query(
    'SELECT * FROM products WHERE name ILIKE $1 LIMIT $2',
    [`%${query}%`, 10]  // Parameters - SAFE
  );
  return result.rows;
};

❌ INCORRECT - SQL INJECTION VULNERABILITY:
const getProduct = async (productName) => {
  // ❌ NEVER DO THIS - SQL INJECTION RISK!
  const result = await pool.query(
    `SELECT * FROM products WHERE name = '${productName}'`
  );
  return result.rows[0];
};

// Attacker input: "'; DROP TABLE products; --"
// Results in: SELECT * FROM products WHERE name = ''; DROP TABLE products; --'
```

**SQL Rules:**
- 🔴 **CRITICAL:** ALWAYS use parameterized queries ($1, $2, etc.)
- NEVER concatenate user input into SQL strings
- NEVER use template literals for SQL with user data
- Use ORM/query builders if possible
- Escape special characters for LIKE queries

---

## 3. Authentication & Authorization

### 3.1 JWT Token Management (Future Implementation)

```javascript
✅ CORRECT:
// Store securely
import { Preferences } from '@capacitor/preferences';

const saveToken = async (token) => {
  await Preferences.set({
    key: 'authToken',
    value: token
  });
};

const getToken = async () => {
  const { value } = await Preferences.get({ key: 'authToken' });
  return value;
};

// Include in API requests
api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

❌ INCORRECT:
// Never use localStorage for sensitive data
localStorage.setItem('authToken', token);  // Accessible to XSS

// Never log tokens
console.log('Token:', token);  // Visible in dev tools

// Never send token in URL
fetch(`/api/user?token=${token}`);  // Logged in server logs
```

**Auth Rules:**
- Use Capacitor Preferences for token storage (NOT localStorage)
- Send tokens in Authorization header
- Implement token refresh mechanism
- Clear tokens on logout
- Never log or console.log tokens

### 3.2 Backend Auth Middleware

```javascript
✅ CORRECT:
const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'No token provided' }
      });
    }
    
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    req.userId = decoded.id;
    next();
    
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: { code: 'TOKEN_EXPIRED', message: 'Token expired' }
      });
    }
    
    return res.status(403).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Invalid token' }
    });
  }
};

// Apply to protected routes
app.get('/api/user/profile', authMiddleware, getUserProfile);
```

---

## 4. API Security

### 4.1 CORS Configuration

```javascript
✅ CORRECT:
const cors = require('cors');

// Production - strict CORS
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS.split(','),  // ['https://app.stockapp.in']
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Development - localhost only
if (process.env.NODE_ENV === 'development') {
  app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
  }));
}

❌ INCORRECT:
// Allow all origins - SECURITY RISK
app.use(cors({
  origin: '*',  // ❌ NEVER DO THIS IN PRODUCTION
  credentials: true
}));
```

### 4.2 Rate Limiting

```javascript
✅ CORRECT:
const rateLimit = require('express-rate-limit');

// General API rate limit
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,  // 1 minute
  max: 100,  // 100 requests per minute
  message: {
    success: false,
    error: { code: 'RATE_LIMIT', message: 'Too many requests' }
  }
});

// Strict limit for AI endpoints (expensive)
const aiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 20,  // 20 requests per minute
  message: {
    success: false,
    error: { code: 'RATE_LIMIT', message: 'AI quota exceeded' }
  }
});

app.use('/api/', apiLimiter);
app.use('/api/ai/', aiLimiter);
```

### 4.3 Request Size Limits

```javascript
✅ CORRECT:
app.use(express.json({ limit: '10mb' }));  // JSON payload limit

// Multer for file uploads
const upload = multer({
  limits: {
    fileSize: 5 * 1024 * 1024,  // 5MB max
    files: 1  // Single file
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, WebP allowed'));
    }
  }
});
```

---

## 5. Data Encryption

### 5.1 Environment Variables

```bash
✅ CORRECT - .env (Never commit):
DB_PASSWORD=MySecurePassword123!
JWT_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6  # minimum 32 characters
OPENAI_API_KEY=sk-proj-...
ENCRYPTION_KEY=generated_from_crypto_random_bytes

❌ INCORRECT:
DB_PASSWORD=admin  # Weak password
JWT_SECRET=secret  # Too short
OPENAI_API_KEY=hardcoded_in_code  # Should be in .env
```

**Environment Variable Rules:**
- Use `.env` files (gitignored)
- Never hardcode secrets in source code
- Use strong, random secrets (min 32 chars)
- Rotate secrets regularly
- Use different secrets for dev/staging/production

### 5.2 Sensitive Data in Database

```javascript
✅ CORRECT:
const bcrypt = require('bcrypt');

// Hash passwords before storing
const hashPassword = async (password) => {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
};

// Verify password
const verifyPassword = async (password, hash) => {
  return await bcrypt.compare(password, hash);
};

// Store user
const createUser = async (email, password) => {
  const passwordHash = await hashPassword(password);
  await pool.query(
    'INSERT INTO users (email, password_hash) VALUES ($1, $2)',
    [email, passwordHash]  // Never store plain text password
  );
};

❌ INCORRECT:
// Never store passwords in plain text
const createUser = async (email, password) => {
  await pool.query(
    'INSERT INTO users (email, password) VALUES ($1, $2)',
    [email, password]  // ❌ SECURITY RISK
  );
};
```

---

## 6. Error Handling & Information Disclosure

### 6.1 Don't Leak Information in Errors

```javascript
✅ CORRECT:
try {
  const user = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
  if (user.rows.length === 0) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Resource not found' }
    });
  }
} catch (error) {
  // Log detailed error internally
  logger.error('Database error:', error);
  
  // Return generic error to client
  return res.status(500).json({
    success: false,
    error: { code: 'SERVER_ERROR', message: 'Internal server error' }
  });
}

❌ INCORRECT:
try {
  const user = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
} catch (error) {
  // ❌ Exposes internal details
  return res.status(500).json({
    success: false,
    error: error.message,  // "column 'users.id' does not exist"
    stack: error.stack  // Full stack trace exposed!
  });
}
```

**Error Handling Rules:**
- Log detailed errors server-side only
- Return generic error messages to client
- Never expose stack traces in production
- Never expose database structure in errors
- Use error codes instead of detailed messages

---

## 7. File Upload Security

### 7.1 Image Upload Validation

```javascript
✅ CORRECT:
const validateImage = (file) => {
  // Check file type
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.mimetype)) {
    throw new Error('Invalid file type');
  }
  
  // Check file size (5MB max)
  const maxSize = 5 * 1024 * 1024;
  if (file.size > maxSize) {
    throw new Error('File too large (max 5MB)');
  }
  
  // Check image dimensions (prevent XXL images)
  const img = await sharp(file.buffer);
  const metadata = await img.metadata();
  
  if (metadata.width > 4096 || metadata.height > 4096) {
    throw new Error('Image dimensions too large (max 4096x4096)');
  }
  
  return true;
};

// Sanitize filename
const sanitizeFilename = (filename) => {
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, '_')  // Remove special chars
    .substring(0, 100);  // Limit length
};

❌ INCORRECT:
// Accept any file type
const uploadFile = (file) => {
  fs.writeFileSync(`./uploads/${file.originalname}`, file.buffer);
  // ❌ No validation, no sanitization
};
```

---

## 8. XSS Prevention

### 8.1 Frontend XSS Protection

```javascript
✅ CORRECT:
// React automatically escapes JSX
const ProductName = ({ name }) => {
  return <h2>{name}</h2>;  // Safe - auto-escaped
};

// For HTML content, use sanitization library
import DOMPurify from 'dompurify';

const ProductDescription = ({ html }) => {
  const cleanHTML = DOMPurify.sanitize(html);
  return <div dangerouslySetInnerHTML={{ __html: cleanHTML }} />;
};

❌ INCORRECT:
// Never use dangerouslySetInnerHTML without sanitization
const ProductDescription = ({ html }) => {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;  // ❌ XSS RISK
};
```

---

## 9. Security Checklist

Before deploying to production:

### Backend:
- [ ] All API keys in environment variables
- [ ] Parameterized SQL queries everywhere
- [ ] JWT authentication implemented
- [ ] CORS configured for production domain only
- [ ] Rate limiting enabled
- [ ] Input validation on all endpoints
- [ ] Error messages don't leak information
- [ ] HTTPS enforced
- [ ] Security headers configured (Helmet.js)

### Frontend:
- [ ] No API keys in frontend code
- [ ] Tokens stored in Capacitor Preferences
- [ ] All user inputs validated
- [ ] XSS protection (no unsafe HTML)
- [ ] HTTPS enforced
- [ ] Content Security Policy configured
- [ ] No console.log in production

### Database:
- [ ] Strong database password
- [ ] Database not publicly accessible
- [ ] Regular backups configured
- [ ] Sensitive data encrypted
- [ ] Least privilege access (app user can't DROP tables)

---

## 10. Incident Response

**If a security breach occurs:**

1. **Immediate Actions:**
   - Shut down affected systems
   - Rotate all API keys and secrets
   - Change database passwords
   - Invalidate all user sessions

2. **Investigation:**
   - Check logs for unauthorized access
   - Identify compromised data
   - Determine breach timeline

3. **Remediation:**
   - Patch vulnerability
   - Restore from clean backup
   - Notify affected users (if PII compromised)

4. **Prevention:**
   - Document incident
   - Update security practices
   - Conduct security audit

---

## Security Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Checklist](https://blog.risingstack.com/node-js-security-checklist/)
- [React Security Best Practices](https://react.dev/learn/thinking-in-react)

---

**Version:** 1.0  
**Review Frequency:** Monthly  
**Last Security Audit:** 2026-01-03
