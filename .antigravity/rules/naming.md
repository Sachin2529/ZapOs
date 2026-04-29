# 📛 Naming Conventions

**Priority:** 🟢 STANDARD  
**Consistency:** Essential for team collaboration

---

## 📁 Files & Folders

```
✅ CORRECT naming:

Frontend:
ProductCard.jsx           # React components (PascalCase)
useAuth.js                # Hooks (camelCase with 'use')
api.js                    # Utils (camelCase)
button.jsx                # shadcn/ui components (lowercase)
Home/                     # Page folders (PascalCase)

Backend:
userController.js         # Controllers (camelCase)
authService.js           # Services (camelCase)
productModel.js          # Models (camelCase)
server.js                # Entry files (lowercase)

Database:
001_create_users.sql     # Migrations (numbered, snake_case)

Config:
vite.config.js           # Config files (kebab-case or lowercase)
tailwind.config.js
package.json

❌ INCORRECT:
product-card.jsx         # No kebab-case for React
UseAuth.js               # Wrong case for hooks
API.js                   # All caps
user_controller.js       # No snake_case in JS
Server.js                # Should be lowercase
```

---

## 🔤 Variables & Constants

```javascript
✅ CORRECT:

// Variables - camelCase
const userName = 'John';
const productCount = 10;
const isLoading = false;

// Constants - UPPER_SNAKE_CASE
const API_BASE_URL = 'https://api.example.com';
const MAX_RETRY_ATTEMPTS = 3;
const DEFAULT_PAGE_SIZE = 20;

// Booleans - is/has/should prefix
const isActive = true;
const hasPermission = false;
const shouldUpdate = true;

// Arrays - plural
const products = [];
const users = [];
const items = [];

// Objects - singular
const user = { name: 'John' };
const product = { id: 1 };

❌ INCORRECT:
const UserName = 'John';        // Should be camelCase
const product_count = 10;       // No snake_case
const loading = false;          // Use isLoading
const apibaseurl = 'https://'; // Should be UPPER_SNAKE_CASE
const product = [];             // Array should be plural (products)
```

---

## ⚛️ React Components

```javascript
✅ CORRECT:

// Component names - PascalCase
const ProductCard = () => {};
const UserProfile = () => {};
const DataTable = () => {};

// Props - camelCase
<ProductCard 
  productName="Maggi" 
  onItemClick={handleClick}
  isLoading={false}
/>

// Event handlers - handle prefix
const handleClick = () => {};
const handleSubmit = () => {};
const handleInputChange = () => {};

❌ INCORRECT:
const productCard = () => {};   // Should be PascalCase
const Product_Card = () => {};  // No underscores
<ProductCard 
  ProductName="Maggi"          // Props should be camelCase
  on_item_click={handleClick}  // No snake_case
/>
const clickHandler = () => {};  // Use handleClick
```

---

## 🎣 React Hooks

```javascript
✅ CORRECT:

// Custom hooks - usePrefix + camelCase
const useAuth = () => {};
const useProducts = () => {};
const useLocalStorage = () => {};
const useDebounce = () => {};

// Hook return values - descriptive
const { user, login, logout } = useAuth();
const { products, isLoading, error } = useProducts();

❌ INCORRECT:
const auth = () => {};          // Must start with 'use'
const getProducts = () => {};   // Should be useProducts
const UseAuth = () => {};       // Wrong case (should be camelCase)
```

---

## 🛣️ API Endpoints

```
✅ CORRECT:

/api/products              # Plural nouns
/api/products/:id          # ID parameter
/api/products/search       # Action as noun
/api/users/:id/orders      # Nested resources
/api/reports/monthly       # Descriptive

❌ INCORRECT:
/api/product              # Should be plural
/api/getProducts          # No verbs in REST
/api/products/get/:id     # Use HTTP method (GET)
/api/user-orders          # Use nesting instead
```

---

## 🗄️ Database Names

```sql
✅ CORRECT:

-- Tables - snake_case, plural
products
sales
order_items
user_preferences

-- Columns - snake_case
product_name
stock_quantity
created_at
updated_at
is_active

-- Indexes - idx prefix
idx_products_category
idx_sales_created_at
idx_users_email

-- Foreign keys - _id suffix
user_id
product_id
category_id

❌ INCORRECT:
Product                   -- Should be lowercase, plural
userPreferences          -- No camelCase
ProductName              -- Should be snake_case
createdDate              -- Use created_at
index_products_category  -- Use idx prefix
userId                   -- Should be user_id
```

---

## 📦 Imports & Exports

```javascript
✅ CORRECT:

// Named exports for utilities
export const formatCurrency = () => {};
export const validateEmail = () => {};

// Default export for components
export default ProductCard;

// Import organization
import React from 'react';                     // React first
import { Camera } from '@capacitor/camera';    // Third-party
import { Button } from '@/components/ui/button'; // Project

❌ INCORRECT:
export default formatCurrency;  // Use named export for utils
export ProductCard;            // Missing default
```

---

## 🔧 Functions

```javascript
✅ CORRECT:

// Functions - camelCase, verb prefix
const fetchProducts = async () => {};
const createUser = async () => {};
const updateStock = () => {};
const deleteProduct = () => {};
const validateInput = () => {};

// Pure functions - descriptive
const calculateTotal = (items) => {};
const formatDate = (date) => {};
const parseJSON = (str) => {};

❌ INCORRECT:
const products = async () => {};    // Should be fetchProducts
const user = async () => {};        // Not descriptive
const UpdateStock = () => {};       // Wrong case
const stockUpdate = () => {};       // Use updateStock (verb first)
```

---

## 🎨 CSS Classes (Tailwind)

```jsx
✅ CORRECT:

// Use semantic names for custom classes (rare)
className="card-primary"
className="btn-submit"

// Prefer Tailwind utilities
className="flex items-center gap-4 p-4 bg-background"

❌ INCORRECT:
className="BlueButton"        // Use kebab-case
className="card_primary"      // No snake_case
className="flex-items-center" // This is wrong, use space
```

---

## 📝 Comments

```javascript
✅ CORRECT:

/**
 * Fetches products from API
 * @param {string} category - Product category
 * @returns {Promise<Array>} List of products
 */
const fetchProducts = async (category) => {};

// TODO: Add pagination support
// FIXME: Handle edge case when no products
// NOTE: This requires authentication

❌ INCORRECT:
// get products                  // Too vague
/* Fetches products from API */ // Use JSDoc for functions
// todo add pagination           // Use uppercase: TODO
```

---

## 🌍 Environment Variables

```bash
✅ CORRECT:

DB_HOST=localhost
DB_PORT=5432
DB_NAME=stock
API_BASE_URL=https://api.example.com
OPENAI_API_KEY=sk-proj-...
JWT_SECRET=abc123...
NODE_ENV=production

❌ INCORRECT:
dbHost=localhost              # Use UPPER_SNAKE_CASE
db-port=5432                  # No kebab-case
DatabaseName=stock            # Use underscores
openai_key=sk-...             # Be descriptive
```

---

## 📊 Quick Reference Table

| Type | Convention | Example |
|------|------------|---------|
| **React Component** | PascalCase | `ProductCard` |
| **React Hook** | usePrefix camelCase | `useAuth` |
| **Variable** | camelCase | `userName` |
| **Constant** | UPPER_SNAKE_CASE | `API_URL` |
| **Function** | camelCase + verb | `fetchData` |
| **File (Component)** | PascalCase.jsx | `Header.jsx` |
| **File (Utility)** | camelCase.js | `utils.js` |
| **Database Table** | snake_case plural | `products` |
| **Database Column** | snake_case | `created_at` |
| **API Endpoint** | kebab-case | `/api/products` |
| **CSS Class** | kebab-case | `card-primary` |
| **Env Variable** | UPPER_SNAKE_CASE | `DB_HOST` |

---

## ✅ Checklist

Before committing:
- [ ] File names follow conventions
- [ ] Variables use camelCase
- [ ] Constants use UPPER_SNAKE_CASE
- [ ] Components use PascalCase
- [ ] Functions have verb prefix
- [ ] Database names use snake_case
- [ ] Booleans have is/has/should prefix
- [ ] Event handlers have handle prefix

---

**Consistency > Personal preference! Follow the convention!**
