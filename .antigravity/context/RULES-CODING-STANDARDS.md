# 💻 Coding Standards

**Enforcement Level:** 🔴 CRITICAL  
**Last Updated:** 2026-01-03

---

## 1. JavaScript/React Coding Standards

### 1.1 File Naming

```
✅ CORRECT:
- ProductCard.jsx (React components)
- useAuth.js (custom hooks)
- api.js (utilities)
- database-schema.sql (kebab-case for non-JS files)

❌ INCORRECT:
- productCard.jsx
- ProductCard.js (must be .jsx for components)
- UseAuth.js
- API.js
```

**Rules:**
- React components: `PascalCase.jsx`
- Hooks: `camelCase.js` starting with `use`
- Utilities: `camelCase.js`
- Constants: `UPPER_SNAKE_CASE.js`
- CSS/Config files: `kebab-case`

### 1.2 Variable Naming

```javascript
✅ CORRECT:
const userName = 'John';              // camelCase for variables
const API_BASE_URL = 'https://...';   // UPPER_SNAKE_CASE for constants
const UserProfile = () => {...};      // PascalCase for components
const _privateMethod = () => {...};   // Underscore prefix for private

❌ INCORRECT:
const UserName = 'John';              // Not PascalCase unless component
const apibaseurl = 'https://...';     // Missing underscores
const user_profile = () => {...};     // Wrong case for functions
```

**Rules:**
- Variables: `camelCase`
- Constants: `UPPER_SNAKE_CASE`
- React components: `PascalCase`
- Boolean variables: Start with `is`, `has`, `should` (e.g., `isLoading`)
- Event handlers: Start with `handle` (e.g., `handleClick`)

### 1.3 Function Definitions

```javascript
✅ CORRECT:
// Arrow functions for most cases
const fetchProducts = async () => {
  // Implementation
};

// Async/await instead of .then()
const getData = async () => {
  try {
    const response = await fetch('/api/data');
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error:', error);
  }
};

// Named exports for utilities
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(amount);
};

❌ INCORRECT:
// Traditional function syntax (avoid unless needed)
function fetchProducts() {
  // ...
}

// .then() chaining (use async/await)
const getData = () => {
  return fetch('/api/data')
    .then(res => res.json())
    .then(data => data);
};

// Default exports for utilities (use named)
export default formatCurrency;
```

**Rules:**
- Use arrow functions by default
- Use `async/await` instead of Promises with `.then()`
- Use named exports (except for React page components)
- Keep functions under 50 lines (extract if longer)
- One function = one responsibility

### 1.4 React Component Structure

```jsx
✅ CORRECT:
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency } from '@/lib/utils';

/**
 * ProductCard component displays product information
 * @param {Object} product - Product data
 * @param {Function} onEdit - Edit handler
 */
const ProductCard = ({ product, onEdit }) => {
  // 1. Hooks
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();
  
  // 2. Effects
  useEffect(() => {
    // Side effects
  }, []);
  
  // 3. Event handlers
  const handleClick = async () => {
    setIsLoading(true);
    await onEdit(product.id);
    setIsLoading(false);
  };
  
  // 4. Early returns
  if (!product) return null;
  
  // 5. Render
  return (
    <div className="p-4 border rounded-lg">
      <h3 className="text-lg font-semibold">{product.name}</h3>
      <p className="text-muted-foreground">
        {formatCurrency(product.price)}
      </p>
      <Button onClick={handleClick} disabled={isLoading}>
        Edit
      </Button>
    </div>
  );
};

export default ProductCard;

❌ INCORRECT:
// Missing JSDoc, wrong order, inline handlers
const ProductCard = ({ product, onEdit }) => {
  if (!product) return null;  // Should be after hooks
  
  const [isLoading, setIsLoading] = useState(false);
  
  return (
    <div>
      <Button onClick={() => onEdit(product.id)}>  {/* Inline handler */}
        Edit
      </Button>
    </div>
  );
};
```

**Component Structure Order:**
1. Imports
2. JSDoc comment
3. Component definition
4. Hooks (useState, useEffect, custom hooks)
5. Effects (useEffect)
6. Event handlers
7. Helper functions
8. Early returns
9. Render JSX
10. Export

### 1.5 Import Organization

```javascript
✅ CORRECT:
// 1. React imports
import React, { useState, useEffect } from 'react';

// 2. Third-party imports
import { Camera } from '@capacitor/camera';
import { toast } from 'sonner';

// 3. Project imports (absolute paths with @/)
import { Button } from '@/components/ui/button';
import { ProductCard } from '@/components/features/ProductCard';
import { useAuth } from '@/hooks/useAuth';
import { db } from '@/lib/db';
import { formatCurrency } from '@/lib/utils';

// 4. Relative imports (avoid if possible)
import './styles.css';

❌ INCORRECT:
// Mixed order, relative paths
import { Button } from '../components/ui/button';  // Use @/ alias
import React from 'react';  // React should be first
import { toast } from 'sonner';
import { db } from '@/lib/db';
import { Camera } from '@capacitor/camera';
```

**Import Rules:**
- Use absolute imports with `@/` alias (configured in vite.config.js)
- Group by: React → Third-party → Project → Relative
- Blank line between groups
- Sort alphabetically within groups

---

## 2. Backend (Node.js) Standards

### 2.1 Module Structure

```javascript
✅ CORRECT:
// controllers/stock.controller.js
const pool = require('../db');
const { ValidationError } = require('../utils/errors');

/**
 * Update stock using AI extraction
 * @route POST /api/stock/update
 */
const updateStock = async (req, res) => {
  try {
    const { sentence } = req.body;
    
    // Validation
    if (!sentence || sentence.length < 5) {
      throw new ValidationError('Sentence too short');
    }
    
    // Business logic
    const aiResult = await aiService.extract(sentence);
    const product = await productModel.upsert(aiResult);
    
    // Response
    return res.json({
      success: true,
      data: product,
      message: 'Stock updated successfully'
    });
    
  } catch (error) {
    console.error('Error in updateStock:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      error: {
        code: error.code || 'INTERNAL_ERROR',
        message: error.message
      }
    });
  }
};

module.exports = { updateStock };
```

**Rules:**
- Use CommonJS (`require`, `module.exports`)
- Controller functions should be thin (delegate to services/models)
- Always use try-catch for async operations
- Return consistent JSON structure
- Use custom error classes

### 2.2 Database Queries

```javascript
✅ CORRECT:
// models/product.model.js

// Use parameterized queries
const getById = async (id) => {
  const result = await pool.query(
    'SELECT * FROM products WHERE id = $1',
    [id]
  );
  return result.rows[0];
};

// Specify columns, use aliases
const searchProducts = async (query) => {
  const result = await pool.query(
    `SELECT 
       p.id,
       p.name,
       p.stock_quantity AS stock,
       p.price,
       c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.name ILIKE $1
     LIMIT 10`,
    [`%${query}%`]
  );
  return result.rows;
};

❌ INCORRECT:
// String interpolation (SQL injection risk!)
const getById = async (id) => {
  const result = await pool.query(
    `SELECT * FROM products WHERE id = ${id}`  // NEVER DO THIS
  );
  return result.rows[0];
};

// SELECT * (unnecessary data transfer)
const searchProducts = async (query) => {
  const result = await pool.query(
    `SELECT * FROM products WHERE name ILIKE '%${query}%'`  // SQL injection!
  );
  return result.rows;
};
```

**Database Rules:**
- 🔴 **CRITICAL:** Always use parameterized queries ($1, $2, etc.)
- Never use string interpolation for SQL
- Specify columns instead of `SELECT *`
- Use transactions for multi-step operations
- Add proper indexes for WHERE/JOIN columns

---

## 3. Styling Standards

### 3.1 Tailwind CSS Usage

```jsx
✅ CORRECT:
// Use Tailwind utilities only
<div className="flex items-center justify-between p-4 bg-background border border-border rounded-lg">
  <h2 className="text-2xl font-bold text-foreground">Title</h2>
  <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
    Click
  </Button>
</div>

// Use CSS variables from index.css
<div className="bg-[hsl(var(--primary))]">
  Custom color
</div>

❌ INCORRECT:
// Inline styles
<div style={{ padding: '1rem', backgroundColor: '#fff' }}>
  Content
</div>

// Custom CSS classes
<div className="my-custom-card">  {/* Define in Tailwind instead */}
  Content
</div>

// Hardcoded colors
<div className="bg-blue-500">  {/* Use theme colors */}
  Content
</div>
```

**Styling Rules:**
- Use Tailwind utilities exclusively
- Use theme colors (primary, background, foreground)
- No inline styles
- No custom CSS files (except index.css for globals)
- Mobile-first breakpoints: `md:`, `lg:`, `xl:`

### 3.2 Responsive Design

```jsx
✅ CORRECT:
// Mobile-first approach
<div className="flex flex-col md:flex-row gap-4 p-4 md:p-6 lg:p-8">
  <div className="w-full md:w-1/2">Column 1</div>
  <div className="w-full md:w-1/2">Column 2</div>
</div>

// Touch-friendly tap targets (min 44px)
<button className="min-h-11 px-4 py-2">
  Tap Me
</button>

❌ INCORRECT:
// Desktop-first
<div className="flex-row lg:flex-col">  {/* Start with mobile */}
  Content
</div>

// Small touch targets
<button className="p-1 text-xs">  {/* Too small for mobile */}
  Tap
</button>
```

---

## 4. Comments & Documentation

### 4.1 JSDoc for Functions

```javascript
✅ CORRECT:
/**
 * Formats a number as Indian Rupee currency
 * @param {number} amount - The amount to format
 * @param {boolean} [showSymbol=true] - Whether to show ₹ symbol
 * @returns {string} Formatted currency string
 * @example
 * formatCurrency(1234.56) // "₹1,234.56"
 */
const formatCurrency = (amount, showSymbol = true) => {
  // Implementation
};

❌ INCORRECT:
// No documentation
const formatCurrency = (amount, showSymbol = true) => {
  // Implementation
};

// Vague comments
// Format currency
const formatCurrency = (amount) => {...};
```

**Comment Rules:**
- Use JSDoc for all exported functions
- Include `@param`, `@returns`, `@example`
- Document complex logic inline
- Don't comment obvious code
- Use TODO/FIXME/NOTE prefixes

### 4.2 Inline Comments

```javascript
✅ CORRECT:
// TODO: Add caching to reduce API calls
const fetchProducts = async () => {
  // Fetch from API
  const response = await fetch('/api/products');
  
  // FIXME: Handle network errors properly
  return response.json();
};

// Complex logic explained
const calculateGST = (amount, rate) => {
  // GST formula: Amount × (GST Rate / 100)
  // For ₹100 at 18% GST: 100 × 0.18 = ₹18
  return amount * (rate / 100);
};

❌ INCORRECT:
// Unnecessary comment
const total = price * quantity;  // Calculate total

// Vague comment
// Do stuff
const processData = () => {...};
```

---

## 5. Error Handling

### 5.1 Frontend Error Handling

```javascript
✅ CORRECT:
const fetchProducts = async () => {
  try {
    setIsLoading(true);
    setError(null);
    
    const response = await fetch('/api/products');
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    setProducts(data);
    
  } catch (error) {
    console.error('Failed to fetch products:', error);
    setError('Unable to load products. Please try again.');
    toast.error('Failed to load products');
    
  } finally {
    setIsLoading(false);
  }
};

❌ INCORRECT:
// Swallowed errors
const fetchProducts = async () => {
  try {
    const data = await fetch('/api/products').then(r => r.json());
    setProducts(data);
  } catch (error) {
    // Empty catch - error lost!
  }
};

// No user feedback
const fetchProducts = async () => {
  const data = await fetch('/api/products').then(r => r.json());
  setProducts(data);  // Unhandled promise rejection
};
```

**Error Handling Rules:**
- Always use try-catch for async operations
- Log errors to console (and remote service in production)
- Show user-friendly error messages
- Use toast notifications for errors
- Set loading and error states

---

## 6. Code Formatting

### 6.1 Prettier Configuration

```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 80,
  "arrowParens": "always"
}
```

### 6.2 ESLint Rules

```json
{
  "extends": ["eslint:recommended", "plugin:react/recommended"],
  "rules": {
    "no-console": "warn",
    "no-unused-vars": "error",
    "react/prop-types": "off",  // Using TypeScript instead
    "prefer-const": "error",
    "no-var": "error"
  }
}
```

**Formatting Rules:**
- Run `npm run lint` before committing
- Use Prettier for auto-formatting
- 2 spaces for indentation
- Semicolons required
- Single quotes for strings
- Max line length: 80 characters

---

## 7. Performance Best Practices

```javascript
✅ CORRECT:
// Memoize expensive computations
const expensiveValue = useMemo(() => {
  return products.reduce((sum, p) => sum + p.price, 0);
}, [products]);

// Memoize callbacks
const handleClick = useCallback(() => {
  onItemClick(item.id);
}, [item.id, onItemClick]);

// Lazy load routes
const Dashboard = lazy(() => import('./pages/Dashboard'));

❌ INCORRECT:
// Inline function recreation on every render
<Button onClick={() => onItemClick(item.id)}>
  Click
</Button>

// No memoization for expensive calculations
const total = products.reduce((sum, p) => sum + p.price, 0);
```

---

## Enforcement

**Pre-commit Hooks:**
```bash
# Run before every commit
npm run lint
npm run format
```

**Code Review Checklist:**
- [ ] Follows naming conventions
- [ ] Proper error handling
- [ ] JSDoc comments for functions
- [ ] No console.log in production code
- [ ] Responsive design tested
- [ ] No hardcoded values
- [ ] Uses shadcn/ui components
- [ ] Optimized for performance

---

**Version:** 1.0  
**Next Review:** 2026-04-01
