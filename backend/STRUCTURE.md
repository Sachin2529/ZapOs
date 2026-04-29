# Backend Directory Structure

```
backend/
│
├── 📁 config/                      # Configuration layer
│   ├── database.js                 # PGlite initialization + schema
│   └── env.js                      # Environment variables
│
├── 📁 models/                      # Data access layer
│   ├── product.model.js            # Product CRUD operations
│   └── sale.model.js               # Sales CRUD operations
│
├── 📁 services/                    # Business logic layer
│   ├── ai.service.js               # OpenRouter + OpenAI integrations
│   └── whatsapp.service.js         # Receipt generation
│
├── 📁 controllers/                 # Request handling layer
│   ├── stock.controller.js         # Stock management endpoints
│   ├── sales.controller.js         # Checkout + sales history
│   ├── analytics.controller.js     # Reports + dashboards
│   └── ai.controller.js            # AI features
│
├── 📁 routes/                      # Routing layer
│   ├── stock.routes.js             # /api/stock/*
│   ├── sales.routes.js             # /api/sales/*
│   ├── analytics.routes.js         # /api/reports/*
│   ├── ai.routes.js                # /api/ai/*
│   └── search.routes.js            # /api/search
│
├── 📁 middleware/                  # Cross-cutting concerns
│   ├── error.middleware.js         # Global error handler
│   └── logger.middleware.js        # Request logger
│
├── 📁 data/                        # PGlite database files (auto-generated)
│   └── ... (994 files - binary)
│
├── 📄 server.js                    # Application entry point
├── 📄 db.js                        # Legacy compatibility wrapper
├── 📄 package.json                 # Dependencies
├── 📄 .gitignore                   # Git ignore rules
│
├── 📋 ARCHITECTURE.md              # Architecture documentation
└── 📋 REFACTOR-SUMMARY.md          # Refactor summary

Total: 20 code files + 2 docs + PGlite data
```

## Request Flow Diagram

```
Client Request
     │
     ▼
┌─────────────────┐
│   server.js     │  ← Entry point + middleware setup
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Middleware     │
│  - CORS         │  ← Request validation
│  - JSON parser  │
│  - Logger       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Routes        │  ← Match endpoint
│  (router)       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Controller     │  ← Business logic
│  - Validate     │
│  - Coordinate   │
└────────┬────────┘
         │
         ├──────────────────┐
         │                  │
         ▼                  ▼
┌─────────────────┐  ┌─────────────────┐
│   Service       │  │    Model        │
│  - AI calls     │  │  - DB queries   │
│  - WhatsApp     │  │  - CRUD ops     │
└─────────────────┘  └────────┬────────┘
                              │
                              ▼
                      ┌─────────────────┐
                      │   PGlite DB     │
                      │  (Embedded)     │
                      └─────────────────┘
```

## Layer Responsibilities

### 1. **Config Layer**
```
Purpose: Application configuration
Files: 2
Responsibilities:
  - Environment variable management
  - Database initialization
  - Schema creation
  - Sample data loading
```

### 2. **Model Layer**
```
Purpose: Data access abstraction
Files: 2
Responsibilities:
  - SQL query execution
  - Data validation
  - CRUD operations
  - Complex queries (joins, aggregations)
```

### 3. **Service Layer**
```
Purpose: External integrations & business logic
Files: 2
Responsibilities:
  - API calls (OpenRouter, OpenAI)
  - Receipt formatting
  - Invoice generation
  - Complex calculations
```

### 4. **Controller Layer**
```
Purpose: HTTP request/response handling
Files: 4
Responsibilities:
  - Input validation
  - Coordinate models + services
  - Error handling
  - Response formatting
```

### 5. **Routes Layer**
```
Purpose: Endpoint definitions
Files: 5
Responsibilities:
  - Map URLs to controllers
  - HTTP method specification
  - Route organization
```

### 6. **Middleware Layer**
```
Purpose: Cross-cutting concerns
Files: 2
Responsibilities:
  - Request logging
  - Error handling
  - Authentication (future)
  - Rate limiting (future)
```

## Data Flow Examples

### Example 1: AI Stock Update
```
POST /api/stock/update
     │
     ├─ routes/stock.routes.js
     │    └─> StockController.updateWithAI()
     │
     ├─ controllers/stock.controller.js
     │    ├─> AIService.extractStockUpdate()
     │    │       └─> OpenRouter API call
     │    │
     │    └─> ProductModel.upsert()
     │            └─> PGlite query
     │
     └─ Response: { success: true, data: product }
```

### Example 2: Checkout Flow
```
POST /api/sales
     │
     ├─ routes/sales.routes.js
     │    └─> SalesController.checkout()
     │
     ├─ controllers/sales.controller.js
     │    ├─> SaleModel.create()
     │    │       └─> PGlite INSERT
     │    │
     │    ├─> WhatsAppService.generateReceipt()
     │    │       └─> Format text
     │    │
     │    └─> WhatsAppService.generateLink()
     │            └─> Create wa.me URL
     │
     └─ Response: { success: true, data: { sale, waLink } }
```

### Example 3: Analytics
```
GET /api/reports/monthly
     │
     ├─ routes/analytics.routes.js
     │    └─> AnalyticsController.getMonthlyRevenue()
     │
     ├─ controllers/analytics.controller.js
     │    └─> SaleModel.getMonthlyRevenue()
     │            └─> PGlite aggregation query
     │
     └─ Response: { success: true, data: [...] }
```

## File Dependencies

```
server.js
  ├─ requires: config/env.js
  ├─ requires: config/database.js
  ├─ requires: middleware/*.js
  └─ requires: routes/*.js

routes/*.js
  └─ requires: controllers/*.js

controllers/*.js
  ├─ requires: models/*.js
  └─ requires: services/*.js

services/*.js
  └─ requires: config/env.js

models/*.js
  └─ requires: config/database.js
```

## Testing Structure (Future)

```
backend/
├── __tests__/
│   ├── unit/
│   │   ├── models/
│   │   │   ├── product.model.test.js
│   │   │   └── sale.model.test.js
│   │   ├── services/
│   │   │   ├── ai.service.test.js
│   │   │   └── whatsapp.service.test.js
│   │   └── controllers/
│   │       └── stock.controller.test.js
│   │
│   ├── integration/
│   │   ├── stock.routes.test.js
│   │   └── sales.routes.test.js
│   │
│   └── e2e/
│       └── api.test.js
│
└── jest.config.js
```

## Environment Configuration

```
Development:
  - NODE_ENV=development
  - Local PGlite database
  - Detailed error messages
  - Console logging

Production:
  - NODE_ENV=production
  - PGlite or external Postgres
  - Generic error messages
  - File/service logging
```

---

**Clean, Modular, Professional Architecture** ✨
