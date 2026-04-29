# ⚛️ Frontend Rules - React + shadcn/ui + Capacitor

**Tech Stack:** React 19, Vite 7, Tailwind 4, shadcn/ui, Capacitor 8  
**Priority:** 🟡 IMPORTANT

---

## 📁 File Structure

```javascript
✅ CORRECT naming:
ProductCard.jsx       // React components
useAuth.js            // Custom hooks
api.js                // Utilities
constants.js          // Constants

❌ INCORRECT:
productCard.jsx       // Wrong case
ProductCard.js        // Must be .jsx for components
UseAuth.js            // Wrong case for hooks
```

---

## 🎨 Components

### Structure Order
```jsx
1. Imports (React → Third-party → Project)
2. Component definition
3. Hooks (useState, useEffect, custom)
4. Event handlers
5. Early returns
6. Render JSX
7. Export

// ✅ CORRECT
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

const ProductCard = ({ product }) => {
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();
  
  const handleClick = () => {
    setIsLoading(true);
  };
  
  if (!product) return null;
  
  return <div>...</div>;
};

export default ProductCard;
```

### Rules
```javascript
✅ ALWAYS use functional components
✅ ALWAYS use hooks (no class components)
✅ ALWAYS export components as default
✅ ALWAYS keep components under 250 lines
✅ NEVER define components inside components
✅ NEVER use inline event handlers (use useCallback)
```

---

## 🎣 Hooks

```javascript
✅ ALWAYS follow Rules of Hooks
✅ ALWAYS name custom hooks with 'use' prefix
✅ ALWAYS extract complex logic to custom hooks
✅ NEVER call hooks conditionally
✅ NEVER call hooks in loops

// ✅ CORRECT - Custom hook
const useProducts = () => {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    fetchProducts();
  }, []);
  
  return { products, isLoading };
};

// ❌ INCORRECT - Conditional hook
if (condition) {
  const [data, setData] = useState(null); // ❌
}
```

---

## 🎨 Styling (Tailwind)

```jsx
✅ ALWAYS use Tailwind utilities only
✅ ALWAYS use theme colors (primary, background, foreground)
✅ ALWAYS use responsive breakpoints (md:, lg:)
✅ NEVER use inline styles
✅ NEVER create custom CSS files (except index.css)
✅ NEVER hardcode colors (use CSS variables)

// ✅ CORRECT
<div className="flex items-center gap-4 p-4 bg-background">
  <Button className="bg-primary text-primary-foreground">
    Click
  </Button>
</div>

// ❌ INCORRECT
<div style={{ display: 'flex', padding: '16px' }}>  {/* No inline styles */}
  <button className="bg-blue-500">Click</button>    {/* Use theme colors */}
</div>
```

---

## 📦 shadcn/ui Components

```javascript
✅ ALWAYS use shadcn/ui components first
✅ ALWAYS import from '@/components/ui/'
✅ ALWAYS customize via className prop
✅ NEVER modify ui/ files directly (copy & rename instead)

// ✅ CORRECT
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

<Button variant="default" size="lg" className="mt-4">
  Submit
</Button>

// Add new components:
// npx shadcn@latest add dialog toast table
```

---

## 📱 Capacitor (Native APIs)

```javascript
✅ ALWAYS check platform before using native APIs
✅ ALWAYS handle permissions
✅ ALWAYS provide fallback for web
✅ NEVER assume plugin is available

// ✅ CORRECT
import { Camera, CameraResultType } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';

const takePhoto = async () => {
  if (!Capacitor.isNativePlatform()) {
    toast.error('Camera only available on mobile');
    return;
  }
  
  try {
    const photo = await Camera.getPhoto({
      quality: 90,
      resultType: CameraResultType.Base64
    });
    return photo.base64String;
  } catch (error) {
    console.error('Camera error:', error);
    toast.error('Failed to capture photo');
  }
};
```

---

## 🔌 API Calls

```javascript
✅ ALWAYS use async/await (not .then())
✅ ALWAYS handle errors with try-catch
✅ ALWAYS show loading states
✅ ALWAYS show user feedback (toast)
✅ NEVER make unhandled API calls

// ✅ CORRECT
const fetchProducts = async () => {
  try {
    setIsLoading(true);
    setError(null);
    
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error('Failed to fetch');
    
    const data = await response.json();
    setProducts(data);
    toast.success('Products loaded');
    
  } catch (error) {
    console.error('Error:', error);
    setError(error.message);
    toast.error('Failed to load products');
  } finally {
    setIsLoading(false);
  }
};
```

---

## 💾 State Management

```javascript
✅ ALWAYS use useState for component state
✅ ALWAYS use Dexie for persistent storage
✅ ALWAYS use Capacitor Preferences for settings
✅ NEVER use localStorage for sensitive data

// ✅ CORRECT - Persistent storage
import { Preferences } from '@capacitor/preferences';

const saveSettings = async (settings) => {
  await Preferences.set({
    key: 'userSettings',
    value: JSON.stringify(settings)
  });
};

// ✅ CORRECT - Offline data
import { db } from '@/lib/db';

const saveProduct = async (product) => {
  await db.products.add(product);
};
```

---

## 🎯 Performance

```javascript
✅ ALWAYS use React.memo for expensive components
✅ ALWAYS use useMemo for expensive calculations
✅ ALWAYS use useCallback for event handlers
✅ ALWAYS lazy load routes
✅ NEVER recreate functions on every render

// ✅ CORRECT
const ExpensiveComponent = React.memo(({ data }) => {
  const total = useMemo(() => {
    return data.reduce((sum, item) => sum + item.price, 0);
  }, [data]);
  
  const handleClick = useCallback(() => {
    console.log('Clicked');
  }, []);
  
  return <div onClick={handleClick}>{total}</div>;
});

// Lazy load routes
const Dashboard = lazy(() => import('./pages/Dashboard'));
```

---

## 📱 Mobile-First Responsive

```jsx
✅ ALWAYS use mobile-first breakpoints
✅ ALWAYS test on real devices
✅ ALWAYS make tap targets min 44px
✅ NEVER assume desktop screen size

// ✅ CORRECT - Mobile first
<div className="flex flex-col md:flex-row gap-4 p-4 md:p-6">
  <button className="min-h-11 px-4 py-2">
    Tap Me
  </button>
</div>
```

---

## 🔍 Imports

```javascript
✅ ALWAYS use absolute imports (@/)
✅ ALWAYS group imports (React → Third-party → Project)
✅ ALWAYS sort alphabetically within groups

// ✅ CORRECT
import React, { useState } from 'react';
import { Camera } from '@capacitor/camera';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { db } from '@/lib/db';

// ❌ INCORRECT
import { Button } from '../components/ui/button';  // Use @/
import { db } from '@/lib/db';
import React from 'react';  // React should be first
```

---

## ✅ Pre-Commit Checklist

- [ ] Component names are PascalCase
- [ ] Using shadcn/ui components where possible
- [ ] All API calls have error handling
- [ ] Loading states implemented
- [ ] Responsive design tested
- [ ] No inline styles
- [ ] Using Tailwind theme colors
- [ ] Capacitor APIs have platform checks

---

**Lines per file: Max 250 | Test on mobile before commit!**
