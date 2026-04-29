# 🏗️ System Architecture

**Project:** Stock Management PWA  
**Document:** Architecture Overview  
**Last Updated:** 2026-01-03

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    MOBILE CLIENTS                                │
│         (Android/iOS via Capacitor + Web Browsers)              │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           │ HTTPS/REST (JSON)
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                    FRONTEND LAYER                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   React 19   │  │  shadcn/ui   │  │  Capacitor   │          │
│  │   + Vite 7   │  │  Components  │  │   Plugins    │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Dexie DB   │  │   Framer     │  │  Tailwind    │          │
│  │  (IndexedDB) │  │   Motion     │  │    CSS 4     │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           │ API Calls
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                    BACKEND LAYER                                 │
│  ┌──────────────────────────────────────────────────┐           │
│  │            Express.js 5 REST API                 │           │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────┐ │           │
│  │  │   Stock     │  │   Sales     │  │    AI    │ │           │
│  │  │   Routes    │  │   Routes    │  │  Routes  │ │           │
│  │  └─────────────┘  └─────────────┘  └──────────┘ │           │
│  └──────────────────────────────────────────────────┘           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Winston    │  │    CORS      │  │   Body       │          │
│  │   Logger     │  │  Middleware  │  │   Parser     │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└──────────┬────────────────────┬─────────────────────────────────┘
           │                    │
           │                    │ External API Calls
           │                    │
           │                    ▼
           │         ┌─────────────────────────────┐
           │         │    AI SERVICES              │
           │         │  ┌────────────────────────┐ │
           │         │  │ OpenRouter (Gemini)    │ │
           │         │  │ - NLP extraction       │ │
           │         │  └────────────────────────┘ │
           │         │  ┌────────────────────────┐ │
           │         │  │ OpenAI GPT-4 Vision    │ │
           │         │  │ - Image analysis       │ │
           │         │  └────────────────────────┘ │
           │         └─────────────────────────────┘
           │
           │ SQL Queries
           │
           ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DATA LAYER                                    │
│  ┌──────────────────────────────────────────────────┐           │
│  │           PostgreSQL 16 Database                 │           │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────┐ │           │
│  │  │  products   │  │    sales    │  │    ai_   │ │           │
│  │  │   table     │  │    table    │  │ analyses │ │           │
│  │  └─────────────┘  └─────────────┘  └──────────┘ │           │
│  └──────────────────────────────────────────────────┘           │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Technology Stack Decisions

### 2.1 Frontend: React + Vite

**Decision:** React 19 with Vite 7 (rolldown)

**Rationale:**
- ✅ React 19: Latest features (Server Components compatible in future)
- ✅ Vite 7: Fastest HMR, optimized production builds
- ✅ rolldown-vite: Rust-based bundler (10x faster than Webpack)
- ✅ Strong ecosystem for PWA and mobile development

**Alternatives Considered:**
- ❌ Next.js: Overkill for SPA, requires Node.js server
- ❌ Vue/Svelte: Smaller ecosystem for mobile-first PWA

### 2.2 UI Framework: shadcn/ui + Tailwind

**Decision:** shadcn/ui components with Tailwind CSS 4

**Rationale:**
- ✅ Copy-paste components (not npm dependency) = full control
- ✅ Built on Radix UI = accessibility WCAG 2.1 compliant
- ✅ Tailwind 4: JIT compiler, smallest bundle size
- ✅ Consistent design system out of the box

**Alternatives Considered:**
- ❌ Material UI: Heavy bundle size (400KB+)
- ❌ Ant Design: Not mobile-optimized
- ❌ Chakra UI: Runtime CSS-in-JS overhead

### 2.3 Mobile Bridge: Capacitor

**Decision:** Capacitor 8.0.0

**Rationale:**
- ✅ Modern API, TypeScript-first
- ✅ Maintained by Ionic (strong support)
- ✅ Better iOS integration than Cordova
- ✅ Web-first approach (works as PWA without build)

**Alternatives Considered:**
- ❌ Cordova: Legacy, maintenance mode
- ❌ React Native: Complete rewrite, different paradigm
- ❌ Flutter: Different language (Dart)

### 2.4 Backend: Node.js + Express

**Decision:** Express 5.2.1 on Node.js 18+

**Rationale:**
- ✅ JavaScript across stack (shared types with frontend)
- ✅ Express: Battle-tested, minimal overhead
- ✅ Large middleware ecosystem
- ✅ Easy deployment (Vercel, Railway, AWS Lambda)

**Alternatives Considered:**
- ❌ Fastify: Less mature ecosystem
- ❌ Python (Flask/FastAPI): Different language barrier
- ❌ NestJS: Over-engineered for simple REST API

### 2.5 Database: PostgreSQL

**Decision:** PostgreSQL 16

**Rationale:**
- ✅ ACID compliance (critical for sales data)
- ✅ JSONB support (flexible for AI responses)
- ✅ Advanced indexing (B-tree, GIN for full-text search)
- ✅ Free tier hosting (Neon, Supabase)

**Alternatives Considered:**
- ❌ MongoDB: No transactions, schema-less risks
- ❌ MySQL: Weaker JSON support
- ❌ SQLite: Not suitable for concurrent writes

### 2.6 AI Services

**Decision:** OpenRouter (Gemini) + OpenAI (GPT-4 Vision)

**Rationale:**
- ✅ OpenRouter: Free tier, fast, structured output
- ✅ Gemini 2.0 Flash: Best for NLP extraction
- ✅ GPT-4 Vision: Industry-leading image analysis
- ✅ Separate services = failover capability

**Alternatives Considered:**
- ❌ Anthropic Claude: No image analysis API yet
- ❌ Llama (local): Too resource-intensive
- ❌ Google Vertex AI: More expensive, complex setup

---

## 3. Component Interaction Flows

### 3.1 Stock Update Flow (Natural Language)

```
User Input: "Add 50 Maggi at ₹12 in groceries"
     │
     ▼
┌─────────────────────────┐
│  Frontend (React)       │
│  - Capture voice/text   │
│  - POST /api/stock/update│
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  Backend (Express)      │
│  - Validate request     │
│  - Call OpenRouter API  │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  OpenRouter (Gemini)    │
│  - Extract structured   │
│    data from text       │
│  Returns: {action, qty, │
│   product, price, cat}  │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  Backend (Express)      │
│  - Upsert PostgreSQL    │
│  - Return confirmation  │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  Frontend (React)       │
│  - Show success toast   │
│  - Update local cache   │
└─────────────────────────┘
```

### 3.2 Image Analysis Flow

```
User: Captures shelf photo
     │
     ▼
┌─────────────────────────┐
│  Capacitor Camera       │
│  - getPhoto()           │
│  - Returns base64       │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  Frontend (React)       │
│  - Store in Dexie       │
│  - POST /api/ai/analyze │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  Backend (Express)      │
│  - Validate image       │
│  - Call OpenAI Vision   │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  OpenAI GPT-4 Vision    │
│  - Analyze image        │
│  Returns: [{item, qty,  │
│   expiry, alerts}]      │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  Backend (Express)      │
│  - Save to PostgreSQL   │
│  - Return results       │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  Frontend (React)       │
│  - Show results card    │
│  - Trigger notification │
│  - Update Dexie cache   │
└─────────────────────────┘
```

### 3.3 WhatsApp Receipt Flow

```
User: Completes checkout
     │
     ▼
┌─────────────────────────┐
│  Frontend (React)       │
│  - Collect cart items   │
│  - POST /api/checkout   │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  Backend (Express)      │
│  - Save to sales table  │
│  - Format receipt text  │
│  - Generate WA link     │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  Frontend (React)       │
│  - Open WhatsApp deep   │
│    link (wa.me/...)     │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│  WhatsApp App           │
│  - Pre-filled message   │
│  - User sends to        │
│    customer             │
└─────────────────────────┘
```

---

## 4. Data Flow Architecture

### 4.1 Online Mode

```
Frontend ──API──> Backend ──SQL──> PostgreSQL
   │                                    │
   └─────────── Sync Results ──────────┘
```

### 4.2 Offline Mode

```
Frontend ──Store──> Dexie (IndexedDB)
   │
   └──> Queue for sync when online
```

### 4.3 Hybrid Mode (Progressive Enhancement)

```
                ┌─> Check Network
                │
         Online │         │ Offline
                │         │
          API Call    Dexie Query
                │         │
                └─────┬───┘
                      │
               Display to User
```

---

## 5. Security Architecture

### 5.1 Authentication Flow (Future)

```
User Login
     │
     ▼
Backend validates credentials
     │
     ▼
Generate JWT token
     │
     ▼
Frontend stores in Capacitor Preferences
     │
     ▼
Include token in all API requests (Authorization header)
     │
     ▼
Backend validates token on each request
```

### 5.2 Data Security Layers

| Layer | Protection Method |
|-------|-------------------|
| **Transport** | HTTPS/TLS 1.3 |
| **API** | JWT tokens, rate limiting |
| **Database** | Parameterized queries (SQL injection prevention) |
| **Client** | Encrypted Capacitor Preferences storage |
| **Backups** | Encrypted PostgreSQL dumps |

---

## 6. Scalability Considerations

### 6.1 Current Capacity

- **Users:** 1-100 shop owners
- **Concurrent requests:** 50/second
- **Database size:** <1GB
- **Image storage:** Client-side (IndexedDB)

### 6.2 Future Scaling Path

**Stage 1 (100-1000 users):**
- Add Redis caching for frequent queries
- Implement CDN for static assets
- Database connection pooling (already using)

**Stage 2 (1000-10000 users):**
- Horizontal scaling with load balancer
- Read replicas for PostgreSQL
- S3/Cloud Storage for images
- Queue system (BullMQ) for AI processing

**Stage 3 (10000+ users):**
- Microservices architecture
- Kubernetes orchestration
- Multi-region deployment
- Advanced monitoring (Datadog, New Relic)

---

## 7. Performance Targets

| Metric | Target | Current |
|--------|--------|---------|
| **First Contentful Paint** | <1.5s | TBD |
| **Time to Interactive** | <3.5s | TBD |
| **API Response Time** | <200ms | ~150ms |
| **AI Processing Time** | <3s | ~2.3s |
| **Offline Mode Latency** | <50ms | TBD |
| **Bundle Size (gzipped)** | <200KB | TBD |

---

## 8. Deployment Architecture

### 8.1 Development

```
Developer Machine
├── Frontend: localhost:5173 (Vite dev server)
├── Backend: localhost:5000 (Express)
└── Database: localhost:5432 (PostgreSQL)
```

### 8.2 Production

```
┌─────────────────────────────────────────┐
│  CDN (Cloudflare/Vercel Edge)          │
│  ├── Static assets cached              │
│  └── Frontend SPA (dist/)               │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│  Backend (Railway/Render)               │
│  ├── Express API                        │
│  ├── Environment variables              │
│  └── Winston logs                       │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│  Database (Neon/Supabase)               │
│  ├── PostgreSQL 16                      │
│  ├── Automated backups                  │
│  └── Connection pooling                 │
└─────────────────────────────────────────┘
```

---

## 9. Monitoring & Observability

### 9.1 Logging Strategy

- **Frontend:** Console errors sent to backend `/api/logs`
- **Backend:** Winston structured logs (JSON format)
- **Database:** PostgreSQL slow query log

### 9.2 Key Metrics to Track

- API endpoint response times
- AI service success/failure rates
- Database query performance
- User session duration
- PWA installation rate
- Crash reports (Sentry recommended)

---

## 10. Disaster Recovery

### 10.1 Backup Strategy

- **Database:** Daily automated backups (7-day retention)
- **Code:** Git version control (GitHub)
- **Environment configs:** Encrypted in 1Password/Vault

### 10.2 Failover Plan

1. **AI Services Failure:**
   - Retry with exponential backoff
   - Fallback to manual entry UI
   - Show user-friendly error message

2. **Database Failure:**
   - Frontend continues in offline mode
   - Queue operations for sync
   - Alert admin via email/SMS

3. **Server Crash:**
   - Auto-restart via PM2/Render
   - Health check pings every 30s
   - Rollback to previous deployment if needed

---

**Document Version:** 1.0  
**Next Review:** 2026-04-01
