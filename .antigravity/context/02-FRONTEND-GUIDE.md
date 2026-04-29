# 🤖 AI Agent Context: Stock Management PWA - Complete System Specification

**Document Purpose:** Professional reference for AI agents and developers building/maintaining the stock management system

**Last Updated:** 2026-01-03  
**Architecture:** Full-Stack PWA (Progressive Web App)  
**Target Market:** Indian MSME Retail Sector

---

## 📑 Table of Contents

1. [System Overview](#1-system-overview)
2. [Frontend Architecture](#2-frontend-architecture)
3. [Backend Architecture](#3-backend-architecture)
4. [Database Schema](#4-database-schema)
5. [API Specification](#5-api-specification)
6. [AI Integration](#6-ai-integration)
7. [Mobile & PWA Features](#7-mobile--pwa-features)
8. [Development Workflows](#8-development-workflows)
9. [Security & Authentication](#9-security--authentication)
10. [Deployment Strategy](#10-deployment-strategy)

---

## 1. System Overview

### 1.1 Mission Statement

Build a **mobile-first Progressive Web App** that enables Indian retail shop owners to:
- Manage inventory using natural language commands
- Capture and analyze stock images using AI (GPT-4 Vision)
- Generate digital receipts via WhatsApp
- Track sales analytics and revenue trends
- Work offline with local data storage

### 1.2 Technology Stack at a Glance

```
┌─────────────────────────────────────────────────────┐
│              MOBILE DEVICE (Android/iOS)            │
├─────────────────────────────────────────────────────┤
│  React 19 + Vite 7 + Tailwind 4 + shadcn/ui        │
│  Capacitor 8 (Native APIs) + Dexie (IndexedDB)     │
├─────────────────────────────────────────────────────┤
│              HTTPS/REST API (JSON)                  │
├─────────────────────────────────────────────────────┤
│  Node.js 18+ + Express 5 + PostgreSQL 16           │
│  OpenRouter API (Gemini 2.0 Flash) + OpenAI API    │
└─────────────────────────────────────────────────────┘
```

### 1.3 Core User Flows

1. **Stock Update via Voice/Text**
   - User: "Add 50 Maggi noodles at ₹12 each in groceries"
   - AI extracts: `{action: "ADD", quantity: 50, productName: "Maggi", price: 12, category: "groceries"}`
   - Backend updates PostgreSQL and returns confirmation

2. **Image-Based Stock Analysis**
   - User captures shelf photo via Capacitor Camera
   - Image sent to OpenAI GPT-4 Vision API
   - AI returns: item names, quantities, expiry dates, low-stock alerts
   - Data stored in Dexie for offline access

3. **WhatsApp Receipt Delivery**
   - User completes checkout with cart and customer phone
   - Backend generates formatted text receipt
   - Returns `wa.me/{phone}?text=...` deep link
   - Opens WhatsApp with pre-filled message

---

## 2. Frontend Architecture

### 2.1 Technology Stack

| Layer | Technology | Version | Purpose |
|-------|------------|---------|---------|
| **Build Tool** | Vite (rolldown) | 7.2.5 | Fast HMR, optimized bundling |
| **Framework** | React | 19.2.0 | UI library with modern hooks |
| **Routing** | React Router DOM | 7.11.0 | Client-side navigation |
| **Styling** | Tailwind CSS | 4.1.18 | Utility-first CSS with JIT |
| **UI Components** | shadcn/ui | Latest | Radix UI + Tailwind primitives |
| **Icons** | Lucide React | 0.562.0 | Consistent icon set (800+ icons) |
| **Animation** | Framer Motion | 12.23.26 | Smooth transitions & gestures |
| **Data Storage** | Dexie | 4.2.1 | IndexedDB wrapper (offline-first) |
| **AI Client** | OpenAI SDK | 6.15.0 | GPT-4 Vision API integration |
| **Native Bridge** | Capacitor | 8.0.0 | iOS/Android native capabilities |

### 2.2 Project Structure

```
frontend/
├── public/
│   ├── manifest.json          # PWA manifest (app name, icons, theme)
│   ├── icon-192.png           # App icon (Android)
│   ├── icon-512.png           # App icon (splash screen)
│   └── service-worker.js      # Offline caching strategy
│
├── src/
│   ├── assets/               # Static files (images, fonts)
│   │   ├── fonts/
│   │   └── images/
│   │
│   ├── components/           # Reusable React components
│   │   ├── ui/              # shadcn/ui components (50+ components)
│   │   │   ├── button.jsx
│   │   │   ├── card.jsx
│   │   │   ├── dialog.jsx
│   │   │   ├── input.jsx
│   │   │   ├── table.jsx
│   │   │   └── ... (all shadcn components)
│   │   │
│   │   ├── layout/          # Layout components
│   │   │   ├── Header.jsx
│   │   │   ├── Navigation.jsx
│   │   │   └── Footer.jsx
│   │   │
│   │   └── features/        # Feature-specific components
│   │       ├── StockCamera.jsx
│   │       ├── ReceiptPreview.jsx
│   │       └── ProductSearch.jsx
│   │
│   ├── pages/               # Route components
│   │   ├── Home.jsx         # Dashboard/landing
│   │   ├── Inventory.jsx    # Stock management
│   │   ├── Capture.jsx      # Camera + AI analysis
│   │   ├── Checkout.jsx     # Cart + WhatsApp receipt
│   │   ├── History.jsx      # Past analyses/sales
│   │   └── Analytics.jsx    # Revenue charts
│   │
│   ├── lib/                 # Utilities & services
│   │   ├── utils.js         # Helper functions (cn, formatters)
│   │   ├── db.js            # Dexie database schema
│   │   ├── api.js           # Axios instance + endpoints
│   │   └── capacitor.js     # Native API wrappers
│   │
│   ├── hooks/               # Custom React hooks
│   │   ├── useCamera.js     # Capacitor Camera abstraction
│   │   ├── useOffline.js    # Network status detector
│   │   └── useAnalytics.js  # Fetch & cache reports
│   │
│   ├── App.jsx              # Root component + routing
│   ├── main.jsx             # Entry point
│   └── index.css            # Global styles + Tailwind imports
│
├── android/                 # Capacitor Android project
│   ├── app/
│   │   ├── src/main/
│   │   │   ├── AndroidManifest.xml
│   │   │   └── res/         # Icons, splash screens
│   │   └── build.gradle
│   └── capacitor.config.json
│
├── ios/                     # Capacitor iOS project
│   └── App/
│       └── App/
│           └── Info.plist
│
├── capacitor.config.json    # Capacitor configuration
├── vite.config.js           # Vite build config
├── tailwind.config.js       # Tailwind theming
├── components.json          # shadcn/ui config
└── package.json
```

### 2.3 Key Frontend Components

#### 2.3.1 shadcn/ui Components (Currently Installed)

The project includes **50+ pre-built, accessible components**:

- **Forms:** Input, Textarea, Select, Checkbox, Switch, Radio Group, Label
- **Overlays:** Dialog, Alert Dialog, Sheet, Drawer, Popover, Tooltip
- **Navigation:** Navigation Menu, Menubar, Breadcrumb, Tabs, Pagination
- **Data Display:** Table, Card, Badge, Avatar, Separator, Progress
- **Feedback:** Alert, Toast (Sonner), Skeleton
- **Advanced:** Calendar, Carousel, Chart, Command Palette, Sidebar

**Installation Pattern:**
```bash
npx shadcn@latest add button card dialog input table
```

Components are **copy-pasted** into `src/components/ui/` (not npm packages), allowing full customization.

#### 2.3.2 Capacitor Plugins in Use

```javascript
// Camera API
import { Camera, CameraResultType } from '@capacitor/camera';
const photo = await Camera.getPhoto({
  quality: 90,
  resultType: CameraResultType.Base64
});

// Local Notifications
import { LocalNotifications } from '@capacitor/local-notifications';
await LocalNotifications.schedule({
  notifications: [{
    title: "Stock Analysis Complete",
    body: "12 items detected. Tap to view.",
    id: 1
  }]
});

// Filesystem
import { Filesystem, Directory } from '@capacitor/filesystem';
await Filesystem.writeFile({
  path: 'receipts/2024-01-03.pdf',
  data: base64Data,
  directory: Directory.Documents
});

// Preferences (Key-Value Storage)
import { Preferences } from '@capacitor/preferences';
await Preferences.set({ key: 'authToken', value: 'jwt...' });
```

### 2.4 State Management & Data Flow

**Local State:** React `useState` and `useReducer`  
**Server State:** Custom hooks with `fetch` + caching  
**Offline Storage:** Dexie IndexedDB

**Dexie Schema Example:**
```javascript
// src/lib/db.js
import Dexie from 'dexie';

export const db = new Dexie('StockAppDB');
db.version(1).stores({
  products: '++id, name, category, stock_quantity, price',
  analyses: '++id, timestamp, image_url, results',
  sales: '++id, customer_phone, created_at, total_amount'
});
```

### 2.5 Styling System

**Tailwind CSS 4 Configuration:**
```javascript
// tailwind.config.js
export default {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        primary: 'hsl(var(--primary))',
        // ... shadcn color variables
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
}
```

**CSS Variables (index.css):**
```css
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --primary: 221.2 83.2% 53.3%;
    --radius: 0.5rem;
  }
  
  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
  }
}
```

---

## 3. Backend Architecture

### 3.1 Technology Stack

| Component | Technology | Version | Purpose |
|-----------|------------|---------|---------|
| **Runtime** | Node.js | 18+ | JavaScript server environment |
| **Framework** | Express.js | 5.2.1 | RESTful API routing |
| **Database** | PostgreSQL | 16+ | Relational data storage |
| **ORM/Client** | pg (node-postgres) | 8.16.3 | PostgreSQL driver |
| **Middleware** | CORS | 2.8.5 | Cross-origin requests |
| **Middleware** | Body Parser | 2.2.1 | JSON/form parsing |
| **HTTP Client** | Axios | 1.13.2 | External API calls |
| **Logging** | Winston | 3.19.0 | Structured logging |
| **PDF Generation** | PDFKit | 0.17.2 | Invoice/receipt PDFs |
| **Environment** | dotenv | 17.2.3 | Config management |

### 3.2 Server Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── database.js          # PostgreSQL pool config
│   │   └── env.js               # Environment variables
│   │
│   ├── routes/
│   │   ├── stock.routes.js      # /api/stock/*
│   │   ├── checkout.routes.js   # /api/checkout
│   │   ├── analytics.routes.js  # /api/reports/*
│   │   └── ai.routes.js         # /api/ai/*
│   │
│   ├── controllers/
│   │   ├── stock.controller.js  # Business logic for inventory
│   │   ├── ai.controller.js     # AI API interactions
│   │   └── sales.controller.js  # Transaction handling
│   │
│   ├── services/
│   │   ├── openrouter.service.js    # Gemini AI calls
│   │   ├── openai.service.js        # GPT-4 Vision calls
│   │   └── whatsapp.service.js      # Receipt formatting
│   │
│   ├── middleware/
│   │   ├── auth.middleware.js       # JWT validation
│   │   ├── error.middleware.js      # Global error handler
│   │   └── logger.middleware.js     # Winston logging
│   │
│   ├── models/
│   │   ├── product.model.js         # SQL queries for products
│   │   └── sale.model.js            # SQL queries for sales
│   │
│   └── utils/
│       ├── validators.js            # Input validation
│       └── formatters.js            # Currency, date formatting
│
├── db/
│   ├── migrations/                  # SQL migration scripts
│   │   ├── 001_create_products.sql
│   │   └── 002_create_sales.sql
│   └── seeds/                       # Sample data
│
├── logs/
│   ├── combined.log
│   └── error.log
│
├── receipts/                        # Generated PDFs
│
├── .env                             # Environment variables
├── db.js                            # Database connection
├── server.js                        # Entry point
└── package.json
```

### 3.3 Current API Implementation

**File: `backend/server.js`** (Existing Implementation)

```javascript
const express = require("express");
const cors = require("cors");
const pool = require("./db");
const axios = require("axios");
const app = express();

app.use(cors());
app.use(express.json());

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "sk-or-v1-...";

// 1. AI-Powered Stock Update
app.post("/api/stock/update", async (req, res) => {
  const { sentence } = req.body;
  try {
    // Call OpenRouter (Gemini 2.0 Flash)
    const aiRes = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "google/gemini-2.0-flash-exp:free",
        messages: [{
          role: "user",
          content: `Extract from: "${sentence}". Return ONLY JSON: 
          {"action": "ADD"|"REMOVE", "quantity": number, 
           "productName": "string", "price": number, 
           "category": "string", "subcategory": "string"}.`
        }]
      },
      { headers: { Authorization: `Bearer ${OPENROUTER_API_KEY}` } }
    );

    const data = JSON.parse(aiRes.data.choices[0].message.content);
    
    // Upsert to PostgreSQL
    const resDb = await pool.query(
      `INSERT INTO products 
       (name, stock_quantity, price, category, subcategory) 
       VALUES ($1, $2, $3, $4, $5) 
       ON CONFLICT (name) 
       DO UPDATE SET 
         stock_quantity = CASE 
           WHEN $6 = 'ADD' THEN products.stock_quantity + $2 
           ELSE products.stock_quantity - $2 
         END,
         price = EXCLUDED.price,
         category = EXCLUDED.category,
         subcategory = EXCLUDED.subcategory
       RETURNING *`,
      [data.productName, data.quantity, data.price, 
       data.category, data.subcategory, data.action]
    );
    
    res.json({ success: true, message: `Updated ${resDb.rows[0].name}` });
  } catch (err) {
    res.status(500).json({ error: "AI/DB Error" });
  }
});

// 2. Checkout + WhatsApp Receipt
app.post("/api/checkout", async (req, res) => {
  const { cart, phone, total } = req.body;
  try {
    // Save to sales table
    await pool.query(
      "INSERT INTO sales (customer_phone, total_amount, items_json) VALUES ($1, $2, $3)",
      [phone, total, JSON.stringify(cart)]
    );

    // Generate formatted receipt
    let itemRows = cart.map(i => 
      `*${i.name}*\n${i.quantity} x ₹${i.price} = *₹${(i.quantity * i.price).toFixed(2)}*`
    ).join('\n\n');

    const receiptMessage = `━━━━━━━━━━━━━━━━━━━━━━
      *RETAIL RECEIPT*
━━━━━━━━━━━━━━━━━━━━━━
*Date:* ${new Date().toLocaleString()}
*Customer:* ${phone}
━━━━━━━━━━━━━━━━━━━━━━

${itemRows}

━━━━━━━━━━━━━━━━━━━━━━
*TOTAL AMOUNT: ₹${parseFloat(total).toFixed(2)}*
━━━━━━━━━━━━━━━━━━━━━━
      *THANK YOU!*
━━━━━━━━━━━━━━━━━━━━━━`;

    const waLink = `https://wa.me/${phone}?text=${encodeURIComponent(receiptMessage)}`;
    res.json({ success: true, waLink });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Search Products
app.get("/api/search", async (req, res) => {
  const { q } = req.query;
  const result = await pool.query(
    "SELECT * FROM products WHERE name ILIKE $1 LIMIT 10",
    [`%${q}%`]
  );
  res.json(result.rows);
});

// 4. Monthly Revenue Report
app.get("/api/reports/monthly", async (req, res) => {
  const result = await pool.query(
    "SELECT TO_CHAR(created_at, 'Mon YYYY') as month, SUM(total_amount) as revenue FROM sales GROUP BY 1"
  );
  res.json(result.rows);
});

app.listen(5000, () => console.log("Server running on 5000"));
```

### 3.4 Database Configuration

**File: `backend/db.js`**

```javascript
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'stock',
  password: process.env.DB_PASSWORD || 'santhu',
  port: process.env.DB_PORT || 5432,
});

module.exports = pool;
```

---

## 4. Database Schema

### 4.1 PostgreSQL Schema

```sql
-- 1. PRODUCTS TABLE (Master Inventory)
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  stock_quantity INTEGER DEFAULT 0 CHECK (stock_quantity >= 0),
  price DECIMAL(10, 2) NOT NULL,
  category VARCHAR(100),
  subcategory VARCHAR(100),
  barcode VARCHAR(50) UNIQUE,
  hsn_code VARCHAR(20),               -- For GST compliance
  gst_rate DECIMAL(5, 2) DEFAULT 18.00,
  min_stock_threshold INTEGER DEFAULT 10,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_products_category ON products(category);

-- 2. SALES TABLE (Transaction History)
CREATE TABLE sales (
  id SERIAL PRIMARY KEY,
  customer_phone VARCHAR(15),
  customer_name VARCHAR(255),
  total_amount DECIMAL(10, 2) NOT NULL,
  payment_mode VARCHAR(20) DEFAULT 'CASH',  -- CASH, UPI, CARD
  items_json JSONB NOT NULL,                -- Cart items as JSON
  gst_amount DECIMAL(10, 2),
  discount_amount DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_sales_created_at ON sales(created_at);
CREATE INDEX idx_sales_customer_phone ON sales(customer_phone);

-- 3. AI ANALYSES TABLE (Image Processing History)
CREATE TABLE ai_analyses (
  id SERIAL PRIMARY KEY,
  image_url TEXT,
  image_base64 TEXT,
  ai_model VARCHAR(50),                    -- e.g., "gpt-4-vision"
  detected_items JSONB,                    -- AI response
  confidence_score DECIMAL(3, 2),
  processing_time_ms INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 4. CUSTOMERS TABLE (Optional: for loyalty/CRM)
CREATE TABLE customers (
  id SERIAL PRIMARY KEY,
  phone VARCHAR(15) UNIQUE NOT NULL,
  name VARCHAR(255),
  email VARCHAR(255),
  total_purchases DECIMAL(10, 2) DEFAULT 0,
  visit_count INTEGER DEFAULT 0,
  last_visit TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 5. STOCK ALERTS TABLE (Notifications)
CREATE TABLE stock_alerts (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES products(id),
  alert_type VARCHAR(50),                  -- LOW_STOCK, EXPIRY, OUT_OF_STOCK
  alert_message TEXT,
  is_resolved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 4.2 Sample Data

```sql
-- Insert sample products
INSERT INTO products (name, stock_quantity, price, category, subcategory, hsn_code, gst_rate) VALUES
('Maggi Noodles 2-Minute', 150, 12.00, 'Groceries', 'Instant Food', '19023010', 12.00),
('Amul Butter 500g', 80, 245.00, 'Dairy', 'Butter', '04051000', 12.00),
('Parle-G Biscuits', 200, 5.00, 'Biscuits', 'Glucose', '19053100', 18.00),
('Tata Salt 1kg', 120, 22.00, 'Groceries', 'Condiments', '25010091', 5.00);

-- Insert sample sale
INSERT INTO sales (customer_phone, customer_name, total_amount, payment_mode, items_json, gst_amount) VALUES
('919876543210', 'Rajesh Kumar', 274.00, 'UPI', 
 '[{"name":"Maggi Noodles","quantity":2,"price":12},{"name":"Amul Butter","quantity":1,"price":245}]',
 32.00);
```

---

## 5. API Specification

### 5.1 Base URL

- **Development:** `http://localhost:5000`
- **Production:** `https://api.stockapp.in`

### 5.2 Endpoints

#### **Stock Management**

| Method | Endpoint | Description | Request Body | Response |
|--------|----------|-------------|--------------|----------|
| `POST` | `/api/stock/update` | AI-powered stock update | `{sentence: "Add 50 Maggi"}` | `{success, message}` |
| `GET` | `/api/stock/all` | Get all products | - | `[{id, name, stock, price}]` |
| `GET` | `/api/stock/:id` | Get single product | - | `{id, name, stock, ...}` |
| `PUT` | `/api/stock/:id` | Manual stock update | `{stock_quantity, price}` | `{success}` |
| `DELETE` | `/api/stock/:id` | Remove product | - | `{success}` |

#### **Search & Analytics**

| Method | Endpoint | Description | Query Params | Response |
|--------|----------|-------------|--------------|----------|
| `GET` | `/api/search` | Search products | `?q=maggi` | `[{id, name, stock}]` |
| `GET` | `/api/reports/monthly` | Revenue by month | - | `[{month, revenue}]` |
| `GET` | `/api/reports/top-selling` | Best 10 products | `?limit=10` | `[{name, total_sold}]` |
| `GET` | `/api/reports/low-stock` | Items below threshold | - | `[{name, current_stock}]` |

#### **Sales & Checkout**

| Method | Endpoint | Description | Request Body | Response |
|--------|----------|-------------|--------------|----------|
| `POST` | `/api/checkout` | Create sale + receipt | `{cart, phone, total}` | `{success, waLink}` |
| `GET` | `/api/sales/recent` | Last 50 transactions | `?limit=50` | `[{id, customer, total}]` |
| `GET` | `/api/sales/:id` | Single transaction | - | `{id, items, total}` |

#### **AI Features**

| Method | Endpoint | Description | Request Body | Response |
|--------|----------|-------------|--------------|----------|
| `POST` | `/api/ai/analyze-image` | GPT-4 Vision analysis | `{image: base64, prompt}` | `{items, quantities}` |
| `POST` | `/api/ai/chat` | Natural language query | `{message: "Top seller?"}` | `{answer, sql_query}` |

### 5.3 Request/Response Examples

**Example 1: Stock Update**
```http
POST /api/stock/update
Content-Type: application/json

{
  "sentence": "Remove 20 bottles of Coca Cola 600ml from beverages at 40 rupees each"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Updated Coca Cola 600ml",
  "product": {
    "id": 42,
    "name": "Coca Cola 600ml",
    "stock_quantity": 130,
    "price": 40.00,
    "category": "beverages"
  }
}
```

**Example 2: Image Analysis**
```http
POST /api/ai/analyze-image
Content-Type: application/json

{
  "image": "data:image/jpeg;base64,/9j/4AAQSkZJRg...",
  "prompt": "Count items on shelf and detect low stock"
}
```

**Response:**
```json
{
  "success": true,
  "detected_items": [
    {"name": "Maggi Noodles", "quantity": 12, "confidence": 0.92},
    {"name": "Parle-G", "quantity": 5, "confidence": 0.88, "alert": "LOW_STOCK"}
  ],
  "processing_time_ms": 2340,
  "model_used": "gpt-4-vision-preview"
}
```

---

## 6. AI Integration

### 6.1 OpenRouter (Gemini 2.0 Flash)

**Purpose:** Natural language to structured data extraction

**Model:** `google/gemini-2.0-flash-exp:free`  
**API Endpoint:** `https://openrouter.ai/api/v1/chat/completions`  
**Authentication:** Bearer token in headers

**Use Cases:**
- Convert "Add 50 Maggi at ₹12" → `{action: "ADD", productName: "Maggi", quantity: 50, price: 12}`
- Extract category/subcategory from product descriptions
- Parse voice transcriptions

**Rate Limits:**
- Free tier: 200 requests/day
- Upgrade: $0.001/request for unlimited

### 6.2 OpenAI GPT-4 Vision

**Purpose:** Image analysis for stock counting

**Model:** `gpt-4-vision-preview`  
**API Endpoint:** `https://api.openai.com/v1/chat/completions`

**Prompt Template:**
```javascript
const prompt = `Analyze this retail shelf image:
1. Count each product type visible
2. Identify product names (brand + variant)
3. Detect:
   - Expiry dates (if visible on packaging)
   - Items with quantity < 5 (mark as LOW_STOCK)
   - Empty spaces (mark as OUT_OF_STOCK)

Return JSON only:
{
  "items": [
    {"name": "Product Name", "quantity": 0, "expiry": "YYYY-MM-DD", "alert": "LOW_STOCK"}
  ]
}`;
```

**Cost:** ~$0.01 per image (1024x1024px)

### 6.3 Error Handling

```javascript
try {
  const aiResponse = await openai.chat.completions.create({...});
  const data = JSON.parse(aiResponse.choices[0].message.content);
} catch (error) {
  if (error.code === 'rate_limit_exceeded') {
    return res.status(429).json({ error: 'AI quota exceeded. Try later.' });
  }
  logger.error('AI API Error:', error);
  return res.status(500).json({ error: 'AI processing failed' });
}
```

---

## 7. Mobile & PWA Features

### 7.1 Capacitor Configuration

**File: `capacitor.config.json`**

```json
{
  "appId": "com.stockmanagement.pwa",
  "appName": "Stock Manager Pro",
  "webDir": "dist",
  "server": {
    "androidScheme": "https",
    "cleartext": true,
    "allowNavigation": ["https://api.stockapp.in"]
  },
  "plugins": {
    "Camera": {
      "photoQuality": 90,
      "saveToGallery": false,
      "correctOrientation": true
    },
    "LocalNotifications": {
      "smallIcon": "ic_stat_notification",
      "iconColor": "#488AFF",
      "sound": "notification.wav"
    },
    "SplashScreen": {
      "launchShowDuration": 2000,
      "backgroundColor": "#ffffff",
      "androidScaleType": "CENTER_CROP"
    }
  }
}
```

### 7.2 PWA Manifest

**File: `public/manifest.json`**

```json
{
  "name": "Stock Manager Pro",
  "short_name": "StockApp",
  "description": "AI-powered inventory management for retail shops",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#2563eb",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

### 7.3 Service Worker Strategy

```javascript
// public/service-worker.js
const CACHE_NAME = 'stock-app-v1';
const urlsToCache = [
  '/',
  '/index.css',
  '/manifest.json',
  '/icon-192.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});
```

---

## 8. Development Workflows

### 8.1 Frontend Development

```bash
# Install dependencies
cd frontend
npm install

# Start dev server (http://localhost:5173)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Add shadcn component
npx shadcn@latest add dialog toast table

# Lint code
npm run lint
```

### 8.2 Backend Development

```bash
# Install dependencies
cd backend
npm install

# Start server (nodemon for auto-reload)
npm run dev

# Production mode
npm start

# Database migrations
psql -U postgres -d stock -f db/migrations/001_create_products.sql

# View logs
tail -f logs/combined.log
```

### 8.3 Capacitor Workflows

```bash
# Install Capacitor
cd frontend
npm install @capacitor/core @capacitor/cli

# Initialize Capacitor
npx cap init

# Build web app first
npm run build

# Add platforms
npx cap add android
npx cap add ios

# Sync web code to native projects
npx cap sync

# Open in IDE
npx cap open android   # Opens Android Studio
npx cap open ios       # Opens Xcode (macOS only)

# Run on device
npx cap run android --target=DEVICE_ID
```

### 8.4 Full Stack Dev Server

**Use Vite proxy for API calls:**

```javascript
// vite.config.js
export default {
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  }
}
```

Now frontend can call `/api/stock/update` and Vite forwards to backend.

---

## 9. Security & Authentication

### 9.1 Environment Variables

**Backend `.env`:**
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=santhu
DB_NAME=stock

# API Keys
OPENROUTER_API_KEY=sk-or-v1-75e3480eb6af8...
OPENAI_API_KEY=sk-proj-...

# Server
PORT=5000
NODE_ENV=production
JWT_SECRET=your-256-bit-secret

# Security
ALLOWED_ORIGINS=https://stockapp.in,https://app.stockapp.in
RATE_LIMIT_MAX=100
```

### 9.2 JWT Authentication (Future Implementation)

```javascript
// Middleware: backend/middleware/auth.middleware.js
const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    res.status(403).json({ error: 'Invalid token' });
  }
};
```

### 9.3 Input Validation

```javascript
// Backend validation example
const validateStockUpdate = (req, res, next) => {
  const { sentence } = req.body;
  if (!sentence || sentence.length < 5) {
    return res.status(400).json({ error: 'Invalid input' });
  }
  next();
};

app.post('/api/stock/update', validateStockUpdate, stockController.update);
```

---

## 10. Deployment Strategy

### 10.1 Frontend Deployment (Vercel/Netlify)

**Build command:** `npm run build`  
**Output directory:** `dist`  
**Environment variables:** None (all in backend)

**Redirect rules for SPA (Netlify `_redirects`):**
```
/*    /index.html   200
```

### 10.2 Backend Deployment (Railway/Render/AWS)

**Start command:** `node server.js`  
**Port:** Automatically assigned (use `process.env.PORT`)

**Health check endpoint:**
```javascript
app.get('/health', (req, res) => {
  res.json({ status: 'OK', uptime: process.uptime() });
});
```

### 10.3 Database Hosting

**Options:**
- **Neon.tech** (Free PostgreSQL with 0.5GB storage)
- **Supabase** (PostgreSQL + realtime features)
- **Railway** (Integrated with backend deployment)

**Connection string format:**
```
postgres://user:password@host:5432/dbname?sslmode=require
```

### 10.4 Android APK Distribution

```bash
# Generate signed APK
cd android
./gradlew assembleRelease

# Output: android/app/build/outputs/apk/release/app-release.apk

# Distribute via:
# 1. Google Play Store (official)
# 2. Direct download link (APK hosting)
# 3. Firebase App Distribution (beta testing)
```

---

## 11. Testing & Quality Assurance

### 11.1 Recommended Testing Tools

- **Frontend:** Vitest (unit) + Playwright (E2E)
- **Backend:** Jest + Supertest (API testing)
- **Database:** pgTAP (PostgreSQL testing framework)

### 11.2 Critical Test Cases

1. **Stock Update Flow**
   - AI extracts correct data from 100 sample sentences
   - Database updates correctly for ADD/REMOVE actions
   - Handles negative stock gracefully

2. **Image Analysis**
   - GPT-4 Vision returns valid JSON
   - Handles poor image quality (low light, blur)
   - Falls back gracefully on API failure

3. **Offline Mode**
   - Dexie stores 1000+ products without lag
   - Syncs to server when connection restored
   - Shows appropriate offline indicators

---

## 12. Performance Optimization

### 12.1 Frontend Optimizations

- **Code Splitting:** Lazy load routes (`React.lazy()`)
- **Image Compression:** Use WebP format, max 500KB per image
- **Caching:** Service Worker caches static assets
- **Virtualization:** For long product lists, use `react-window`

### 12.2 Backend Optimizations

- **Database Indexing:** Already added on `products.name`, `sales.created_at`
- **Connection Pooling:** pg pool with max 20 connections
- **Response Compression:** Use `compression` middleware
- **Caching:** Redis for frequent queries (future enhancement)

---

## 📞 Support & Maintenance

**Documentation Owner:** Development Team  
**Last Review:** 2026-01-03  
**Next Review:** 2026-04-01

**For questions, contact:** dev@stockapp.in

---

**End of Document**
