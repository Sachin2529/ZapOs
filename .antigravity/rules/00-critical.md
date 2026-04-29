# 🔴 CRITICAL RULES - Never Break These

**Priority:** HIGHEST  
**Violations:** May cause security breaches, data loss, or system failure

---

## 🚨 Security - NEVER

```javascript
❌ NEVER commit API keys to Git
❌ NEVER use string interpolation in SQL queries
❌ NEVER store passwords in plain text
❌ NEVER expose error stack traces to clients
❌ NEVER trust user input without validation
❌ NEVER use `eval()` or `Function()` constructor
❌ NEVER store tokens in localStorage (use Capacitor Preferences)
```

**Example:**
```javascript
// ❌ CRITICAL VIOLATION
const query = `SELECT * FROM users WHERE id = ${userId}`;

// ✅ CORRECT
const query = 'SELECT * FROM users WHERE id = $1';
const result = await pool.query(query, [userId]);
```

---

## 🗄️ Database - ALWAYS

```sql
✅ ALWAYS use parameterized queries ($1, $2, etc.)
✅ ALWAYS use transactions for multi-step operations
✅ ALWAYS add indexes for WHERE/JOIN columns
✅ ALWAYS validate data before INSERT/UPDATE
✅ ALWAYS handle connection errors
```

**Example:**
```javascript
// ✅ CORRECT - Parameterized
await pool.query(
  'INSERT INTO products (name, price) VALUES ($1, $2)',
  [name, price]
);

// ❌ CRITICAL VIOLATION - SQL Injection
await pool.query(
  `INSERT INTO products (name, price) VALUES ('${name}', ${price})`
);
```

---

## 🔐 Authentication - ALWAYS

```javascript
✅ ALWAYS verify JWT tokens on protected routes
✅ ALWAYS use HTTPS in production
✅ ALWAYS hash passwords with bcrypt (10+ rounds)
✅ ALWAYS implement rate limiting on auth endpoints
✅ ALWAYS expire tokens (max 24 hours)
```

---

## 📝 Data Validation - ALWAYS

```javascript
✅ ALWAYS validate on BOTH frontend AND backend
✅ ALWAYS sanitize user input
✅ ALWAYS check data types before processing
✅ ALWAYS set maximum lengths for strings
✅ ALWAYS reject invalid file types
```

**Example:**
```javascript
// ✅ CORRECT - Frontend validation
if (!sentence || sentence.length < 5 || sentence.length > 500) {
  toast.error('Input must be 5-500 characters');
  return;
}

// ✅ CORRECT - Backend validation
if (typeof sentence !== 'string' || sentence.length > 500) {
  return res.status(400).json({ error: 'Invalid input' });
}
```

---

## 💾 Environment Variables - ALWAYS

```bash
✅ ALWAYS use .env files for secrets (gitignored)
✅ ALWAYS use different secrets for dev/staging/prod
✅ ALWAYS use strong secrets (min 32 characters)
✅ ALWAYS validate required env vars on startup
```

**Example:**
```javascript
// ✅ CORRECT - Check on startup
const requiredEnvVars = ['DB_PASSWORD', 'JWT_SECRET', 'OPENAI_API_KEY'];
requiredEnvVars.forEach(varName => {
  if (!process.env[varName]) {
    throw new Error(`Missing required env var: ${varName}`);
  }
});
```

---

## 🚫 Git Commits - NEVER

```bash
❌ NEVER commit .env files
❌ NEVER commit node_modules/
❌ NEVER commit API keys or passwords
❌ NEVER commit large binary files (>10MB)
❌ NEVER commit directly to main branch
```

---

## 🔥 Production Deployment - ALWAYS

```javascript
✅ ALWAYS test on real mobile devices before deploying
✅ ALWAYS run `npm run build` and test production bundle
✅ ALWAYS backup database before schema changes
✅ ALWAYS enable CORS only for production domains
✅ ALWAYS set NODE_ENV=production
```

---

## ⚡ Performance - NEVER

```javascript
❌ NEVER fetch all records without pagination (use LIMIT)
❌ NEVER use SELECT * in production
❌ NEVER make API calls in loops (batch instead)
❌ NEVER block the event loop with sync operations
❌ NEVER load large images without compression
```

**Example:**
```javascript
// ❌ CRITICAL - N+1 query problem
for (const user of users) {
  const orders = await getOrders(user.id); // ❌
}

// ✅ CORRECT - Single query
const orders = await getOrdersByUserIds(users.map(u => u.id));
```

---

## 📱 Mobile/PWA - ALWAYS

```javascript
✅ ALWAYS test offline mode
✅ ALWAYS compress images before upload (max 5MB)
✅ ALWAYS handle network errors gracefully
✅ ALWAYS show loading states for async operations
✅ ALWAYS make tap targets min 44px × 44px
```

---

## 🧪 Before Committing - CHECKLIST

- [ ] No API keys in code
- [ ] All SQL queries use parameters
- [ ] User inputs validated (frontend + backend)
- [ ] No console.log in production code
- [ ] Error handling implemented
- [ ] Tested on mobile device (if UI change)
- [ ] .env.example updated (if new env vars)

---

**Violations of these rules = Code rejected in review!**
