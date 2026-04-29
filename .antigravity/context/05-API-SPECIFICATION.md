# 📡 API Specification

**Project:** Stock Management PWA  
**Document:** Complete REST API Reference  
**Last Updated:** 2026-01-03

---

## 1. Base Configuration

### 1.1 Base URLs

| Environment | URL | Usage |
|-------------|-----|-------|
| **Development** | `http://localhost:5000` | Local testing |
| **Staging** | `https://api-staging.stockapp.in` | Pre-production |
| **Production** | `https://api.stockapp.in` | Live environment |

### 1.2 Standard Headers

```http
Content-Type: application/json
Accept: application/json
Authorization: Bearer {JWT_TOKEN}  # Future implementation
X-API-Version: 1.0
```

### 1.3 Response Format

**Success Response:**
```json
{
  "success": true,
  "data": {...},
  "message": "Operation successful",
  "timestamp": "2026-01-03T13:45:00Z"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input parameters",
    "details": ["Quantity must be positive"]
  },
  "timestamp": "2026-01-03T13:45:00Z"
}
```

---

## 2. Stock Management Endpoints

### 2.1 AI-Powered Stock Update

**Endpoint:** `POST /api/stock/update`

**Description:** Uses AI to extract structured data from natural language and update inventory

**Request:**
```json
{
  "sentence": "Add 50 Maggi noodles at 12 rupees each in groceries category"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Updated Maggi noodles",
  "product": {
    "id": 1,
    "name": "Maggi noodles",
    "stock_quantity": 200,
    "price": 12.00,
    "category": "groceries",
    "updated_at": "2026-01-03T13:45:00Z"
  }
}
```

**Errors:**
- `400 Bad Request` - Invalid sentence format
- `500 Internal Server Error` - AI API failure or database error

**Example cURL:**
```bash
curl -X POST http://localhost:5000/api/stock/update \
  -H "Content-Type: application/json" \
  -d '{"sentence": "Remove 10 Coca Cola bottles"}'
```

---

### 2.2 Get All Products

**Endpoint:** `GET /api/stock/all`

**Description:** Retrieve all products with optional filtering

**Query Parameters:**
- `category` (optional) - Filter by category
- `low_stock` (optional, boolean) - Only show items below threshold
- `active` (optional, boolean, default: true) - Show only active products
- `limit` (optional, default: 100) - Max results
- `offset` (optional, default: 0) - Pagination offset

**Request:**
```http
GET /api/stock/all?category=groceries&limit=20
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Maggi 2-Minute Noodles",
      "stock_quantity": 150,
      "price": 12.00,
      "cost_price": 10.00,
      "category": "Groceries",
      "gst_rate": 12.00,
      "min_stock_threshold": 20
    }
  ],
  "pagination": {
    "total": 45,
    "limit": 20,
    "offset": 0,
    "has_more": true
  }
}
```

---

### 2.3 Get Single Product

**Endpoint:** `GET /api/stock/:id`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Maggi 2-Minute Noodles",
    "stock_quantity": 150,
    "price": 12.00,
    "cost_price": 10.00,
    "category": "Groceries",
    "subcategory": "Instant Food",
    "barcode": "8901234567890",
    "hsn_code": "19023010",
    "gst_rate": 12.00,
    "created_at": "2026-01-01T10:00:00Z",
    "updated_at": "2026-01-03T13:45:00Z"
  }
}
```

**Errors:**
- `404 Not Found` - Product doesn't exist

---

### 2.4 Manual Stock Update

**Endpoint:** `PUT /api/stock/:id`

**Request:**
```json
{
  "stock_quantity": 200,
  "price": 13.50,
  "min_stock_threshold": 25
}
```

**Response:**
```json
{
  "success": true,
  "message": "Product updated successfully",
  "data": {...}
}
```

---

### 2.5 Delete Product

**Endpoint:** `DELETE /api/stock/:id`

**Description:** Soft delete (sets is_active = false)

**Response:**
```json
{
  "success": true,
  "message": "Product deleted successfully"
}
```

---

## 3. Search & Analytics Endpoints

### 3.1 Search Products

**Endpoint:** `GET /api/search`

**Query Parameters:**
- `q` (required) - Search query
- `limit` (optional, default: 10) - Max results

**Request:**
```http
GET /api/search?q=maggi&limit=5
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Maggi 2-Minute Noodles",
      "stock_quantity": 150,
      "price": 12.00,
      "category": "Groceries",
      "relevance_score": 0.95
    }
  ],
  "query": "maggi",
  "total_results": 3
}
```

---

### 3.2 Monthly Revenue Report

**Endpoint:** `GET /api/reports/monthly`

**Query Parameters:**
- `months` (optional, default: 12) - Number of months to include

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "month": "Jan 2026",
      "total_sales": 145,
      "revenue": 45670.50,
      "avg_sale_value": 315.00,
      "total_gst": 5480.46,
      "total_discounts": 1200.00
    },
    {
      "month": "Dec 2025",
      "total_sales": 132,
      "revenue": 41230.00,
      "avg_sale_value": 312.35,
      "total_gst": 4947.60,
      "total_discounts": 800.00
    }
  ],
  "period": "Last 12 months"
}
```

---

### 3.3 Top Selling Products

**Endpoint:** `GET /api/reports/top-selling`

**Query Parameters:**
- `limit` (optional, default: 10)
- `days` (optional, default: 30)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "product_name": "Maggi 2-Minute Noodles",
      "total_quantity": 450,
      "total_revenue": 5400.00,
      "number_of_sales": 78,
      "avg_quantity_per_sale": 5.8
    }
  ],
  "period": "Last 30 days"
}
```

---

### 3.4 Low Stock Alert

**Endpoint:** `GET /api/reports/low-stock`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 5,
      "name": "Fortune Sunflower Oil 1L",
      "stock_quantity": 8,
      "min_stock_threshold": 10,
      "shortage": 2,
      "category": "Groceries"
    }
  ],
  "total_alerts": 3
}
```

---

### 3.5 Payment Mode Distribution

**Endpoint:** `GET /api/reports/payment-distribution`

**Query Parameters:**
- `days` (optional, default: 7)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "payment_mode": "UPI",
      "transaction_count": 85,
      "total_amount": 28450.00,
      "percentage": 62.5
    },
    {
      "payment_mode": "CASH",
      "transaction_count": 42,
      "total_amount": 14200.00,
      "percentage": 31.2
    },
    {
      "payment_mode": "CARD",
      "transaction_count": 8,
      "total_amount": 2850.00,
      "percentage": 6.3
    }
  ],
  "period": "Last 7 days"
}
```

---

## 4. Sales & Checkout Endpoints

### 4.1 Create Sale (Checkout)

**Endpoint:** `POST /api/checkout`

**Request:**
```json
{
  "cart": [
    {
      "name": "Maggi 2-Minute Noodles",
      "quantity": 2,
      "price": 12.00,
      "gst": 12
    },
    {
      "name": "Amul Butter 500g",
      "quantity": 1,
      "price": 245.00,
      "gst": 12
    }
  ],
  "phone": "919876543210",
  "customerName": "Rajesh Kumar",
  "paymentMode": "UPI",
  "discount": 10.00
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "sale_id": 123,
    "invoice_number": "INV-20260103-0045",
    "total_amount": 264.00,
    "gst_amount": 31.68,
    "discount_amount": 10.00,
    "whatsapp_link": "https://wa.me/919876543210?text=..."
  },
  "message": "Sale created successfully"
}
```

---

### 4.2 Get Recent Sales

**Endpoint:** `GET /api/sales/recent`

**Query Parameters:**
- `limit` (optional, default: 50)
- `offset` (optional, default: 0)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 123,
      "invoice_number": "INV-20260103-0045",
      "customer_phone": "919876543210",
      "customer_name": "Rajesh Kumar",
      "total_amount": 264.00,
      "payment_mode": "UPI",
      "created_at": "2026-01-03T13:30:00Z"
    }
  ],
  "pagination": {...}
}
```

---

### 4.3 Get Sale by ID

**Endpoint:** `GET /api/sales/:id`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 123,
    "invoice_number": "INV-20260103-0045",
    "customer_phone": "919876543210",
    "customer_name": "Rajesh Kumar",
    "total_amount": 264.00,
    "payment_mode": "UPI",
    "items": [
      {
        "name": "Maggi 2-Minute Noodles",
        "quantity": 2,
        "price": 12.00,
        "gst": 12,
        "subtotal": 24.00
      }
    ],
    "gst_amount": 31.68,
    "discount_amount": 10.00,
    "created_at": "2026-01-03T13:30:00Z"
  }
}
```

---

## 5. AI Integration Endpoints

### 5.1 Analyze Image (GPT-4 Vision)

**Endpoint:** `POST /api/ai/analyze-image`

**Request:**
```json
{
  "image": "data:image/jpeg;base64,/9j/4AAQ...",
  "prompt": "Count items on shelf and detect low stock items"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "detected_items": [
      {
        "name": "Maggi Noodles",
        "quantity": 12,
        "confidence": 0.92,
        "alert": null
      },
      {
        "name": "Parle-G Biscuits",
        "quantity": 4,
        "confidence": 0.88,
        "alert": "LOW_STOCK"
      }
    ],
    "processing_time_ms": 2340,
    "model_used": "gpt-4-vision-preview",
    "tokens_used": 1250,
    "cost": 0.0125
  }
}
```

**Errors:**
- `400 Bad Request` - Invalid image format
- `413 Payload Too Large` - Image exceeds 5MB
- `429 Too Many Requests` - API rate limit exceeded
- `500 Internal Server Error` - AI API failure

---

### 5.2 Natural Language Chat

**Endpoint:** `POST /api/ai/chat`

**Request:**
```json
{
  "message": "What was my best-selling product last month?"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "answer": "Your best-selling product last month was Maggi 2-Minute Noodles with 450 units sold, generating ₹5,400 in revenue.",
    "sql_query": "SELECT ... FROM sales WHERE ...",
    "confidence": 0.95,
    "model_used": "google/gemini-2.0-flash"
  }
}
```

---

### 5.3 Get AI Analysis History

**Endpoint:** `GET /api/ai/history`

**Query Parameters:**
- `limit` (optional, default: 20)
- `model` (optional) - Filter by AI model

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 45,
      "image_url": "https://...",
      "detected_items": [...],
      "confidence_score": 0.89,
      "ai_model": "gpt-4-vision-preview",
      "processing_time_ms": 2100,
      "created_at": "2026-01-03T12:30:00Z"
    }
  ],
  "total_cost_today": 0.45
}
```

---

## 6. Error Codes Reference

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Invalid request parameters |
| `UNAUTHORIZED` | 401 | Missing or invalid token |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource doesn't exist |
| `CONFLICT` | 409 | Duplicate entry (e.g., barcode exists) |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_SERVER_ERROR` | 500 | Server-side error |
| `AI_API_ERROR` | 503 | External AI service unavailable |
| `DATABASE_ERROR` | 503 | Database connection issue |

---

## 7. Rate Limiting

### 7.1 Current Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| `/api/stock/*` | 100 req/min | Per IP |
| `/api/ai/*` | 20 req/min | Per IP |
| `/api/checkout` | 50 req/min | Per IP |
| All others | 200 req/min | Per IP |

### 7.2 Rate Limit Headers

```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1641216600
```

---

## 8. Webhooks (Future Feature)

### 8.1 Low Stock Webhook

**Event:** `stock.low`

**Payload:**
```json
{
  "event": "stock.low",
  "timestamp": "2026-01-03T13:45:00Z",
  "data": {
    "product_id": 5,
    "product_name": "Fortune Oil 1L",
    "current_stock": 8,
    "threshold": 10
  }
}
```

---

## 9. Authentication (Future Implementation)

### 9.1 Login

**Endpoint:** `POST /api/auth/login`

**Request:**
```json
{
  "email": "owner@shop.com",
  "password": "secure123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "...",
    "expires_in": 3600,
    "user": {
      "id": 1,
      "email": "owner@shop.com",
      "shop_name": "Kumar Store"
    }
  }
}
```

---

## 10. Testing the API

### 10.1 Postman Collection

Import this collection to test all endpoints:

```json
{
  "info": {
    "name": "Stock Management API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [...]
}
```

### 10.2 Example Integration (Frontend)

```javascript
// src/lib/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add request interceptor for auth
api.interceptors.request.use(async (config) => {
  const token = await Preferences.get({ key: 'authToken' });
  if (token.value) {
    config.headers.Authorization = `Bearer ${token.value}`;
  }
  return config;
});

// Stock API
export const stockAPI = {
  updateWithAI: (sentence) => api.post('/api/stock/update', { sentence }),
  getAll: (params) => api.get('/api/stock/all', { params }),
  getById: (id) => api.get(`/api/stock/${id}`),
  search: (query) => api.get('/api/search', { params: { q: query } })
};

// Sales API
export const salesAPI = {
  checkout: (data) => api.post('/api/checkout', data),
  getRecent: (limit) => api.get('/api/sales/recent', { params: { limit } })
};

// AI API
export const aiAPI = {
  analyzeImage: (imageBase64, prompt) => 
    api.post('/api/ai/analyze-image', { image: imageBase64, prompt })
};
```

---

**Document Version:** 1.0  
**API Version:** 1.0  
**Last Updated:** 2026-01-03
