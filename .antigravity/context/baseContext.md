# 📱 Project Context: **Stock Management PWA** - Technical Specification

**Project Type:** Progressive Web App (PWA) Proof of Concept

**Primary Platform:** Mobile-First (Android/iOS via Capacitor)

**Architecture:** React SPA + Node.js Backend + AI Processing

---

## 1. Frontend Architecture & Technology Stack

### 1.1 Core Framework

* **Build Tool:** Vite 7.2.5 (rolldown-vite) for rapid development and optimized production builds
* **Framework:** React 19.2.0 with React Router DOM 7.11.0 for routing
* **Language:** JavaScript (ES Modules)
* **Progressive Web App:** PWA-enabled with service workers, offline support, and app manifest

### 1.2 UI Component System - shadcn/ui

The project uses **shadcn/ui**, a collection of re-usable components built with:

* **Radix UI Primitives:** Unstyled, accessible component primitives
  * `@radix-ui/react-alert-dialog` - Modal dialogs and confirmations
  * `@radix-ui/react-checkbox` - Checkbox inputs
  * `@radix-ui/react-label` - Accessible form labels
  * `@radix-ui/react-separator` - Visual dividers
  * `@radix-ui/react-slot` - Composable component slots
  * `@radix-ui/react-switch` - Toggle switches

* **Styling System:**
  * **Tailwind CSS 4.1.18** - Utility-first CSS framework with JIT compiler
  * `@tailwindcss/vite` - First-class Vite integration
  * `tailwind-merge` - Utility for merging Tailwind classes
  * `class-variance-authority` (CVA) - Type-safe variant handling
  * `clsx` - Conditional class name composer

* **Icon Library:** `lucide-react` 0.562.0 - Modern, consistent icon set

* **Animation:** `framer-motion` 12.23.26 - Production-ready motion library for React

### 1.3 Capacitor Native Integration

**Capacitor 8.0.0** enables native mobile capabilities:

* **Core Platforms:**
  * `@capacitor/core` - Runtime for accessing native APIs
  * `@capacitor/android` - Android platform support
  * `@capacitor/ios` - iOS platform support
  * `@capacitor/cli` (dev) - Build and sync tooling

* **Device Features:**
  * `@capacitor/camera` - Capture photos/scan documents
  * `@capacitor/filesystem` - Store images and PDFs locally
  * `@capacitor/local-notifications` - Alert users on processing completion
  * `@capacitor/preferences` - Persistent key-value storage
  * `@capacitor/screen-orientation` - Lock screen orientation for camera
  * `@capacitor/toast` - Native toast notifications

### 1.4 Data Management

* **IndexedDB via Dexie 4.2.1:**
  * Client-side database for offline-first data storage
  * Stores captured images, analysis history, and user preferences
  * Supports queries, versioning, and migrations

* **AI Integration:**
  * `openai` 6.15.0 - GPT-4 Vision API for image analysis and OCR

---

## 2. Mobile-First PWA Strategy

### 2.1 Target Audience

**Primary Users:** Mobile-first retail owners using Android devices (70-80% of usage expected on mobile)

**Device Profile:**
* Low to mid-range Android smartphones (2GB-6GB RAM)
* Screen sizes: 5.5" - 6.7" (360px - 430px viewport width)
* Network conditions: 3G/4G with intermittent connectivity

### 2.2 PWA Core Features

**Progressive Enhancement Strategy:**

1. **Installability:**
   * Web App Manifest with app icons (512x512, 192x192)
   * "Add to Home Screen" prompt for web users
   * Standalone display mode (hides browser UI)

2. **Offline Support:**
   * Service Worker caching for static assets
   * Dexie IndexedDB for offline data persistence
   * Graceful degradation when API unavailable

3. **Performance Optimization:**
   * Code splitting and lazy loading routes
   * Image optimization and lazy loading
   * Minimal initial bundle size (<200KB gzipped)

4. **Mobile Responsiveness:**
   * Touch-optimized UI (min 44px tap targets)
   * Responsive grid layouts (Tailwind breakpoints)
   * Viewport meta tag for proper scaling
   * Safe area handling for notched devices

### 2.3 Capacitor App Conversion Pipeline

**Build and Deploy Workflow:**

```bash
# Development (Web)
npm run dev              # Vite dev server at localhost:5173

# Production Build
npm run build            # Creates optimized /dist folder

# Capacitor Sync (Copy web build to native projects)
npx cap sync             # Syncs /dist to android/ios directories

# Android Development
npx cap open android     # Opens Android Studio
# Build APK/AAB in Android Studio

# iOS Development (macOS only)
npx cap open ios         # Opens Xcode
# Build IPA in Xcode
```

**Capacitor Configuration (`capacitor.config.json`):**

```json
{
  "appId": "com.stockapp.pwa",
  "appName": "Stock Manager",
  "webDir": "dist",
  "server": {
    "androidScheme": "https"
  },
  "plugins": {
    "Camera": {
      "photoQuality": 90
    },
    "LocalNotifications": {
      "smallIcon": "ic_stat_icon",
      "iconColor": "#488AFF"
    }
  }
}
```

---

## 3. Development Environment & Build Process

### 3.1 Prerequisites

* **Node.js:** v18+ or v20+ (LTS recommended)
* **Package Manager:** npm 9+ or pnpm
* **Android Development:**
  * Android Studio Hedgehog+ (for Gradle 8+)
  * JDK 17
  * Android SDK 33+ (Target API 34)
* **iOS Development (macOS only):**
  * Xcode 15+
  * CocoaPods

### 3.2 Project Structure

```
frontend/
├── public/              # Static assets (favicon, manifest.json)
├── src/
│   ├── assets/         # Images, fonts, icons
│   ├── components/     # Reusable React components
│   │   └── ui/        # shadcn/ui components
│   ├── lib/           # Utilities (Dexie DB, API clients)
│   ├── pages/         # Route components
│   ├── hooks/         # Custom React hooks
│   ├── App.jsx        # Root component
│   ├── main.jsx       # Entry point
│   └── index.css      # Global styles + Tailwind imports
├── android/           # Capacitor Android project (auto-generated)
├── ios/               # Capacitor iOS project (auto-generated)
├── capacitor.config.json
├── vite.config.js
├── tailwind.config.js
└── package.json
```

### 3.3 shadcn/ui Setup & Usage

**Installation (already initialized):**

```bash
npx shadcn@latest init  # ✅ Already done

# Add components on-demand:
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add dialog
```

**Component Customization:**
* Components are copied to `src/components/ui/`
* Fully customizable (not an npm package)
* Theming via CSS variables in `index.css`

**Example Usage:**

```jsx
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

export default function Dashboard() {
  return (
    <Card className="p-4">
      <Button variant="default" size="lg">
        Capture Stock Image
      </Button>
    </Card>
  )
}
```

### 3.4 Build Optimization for Mobile

**Vite Configuration Tweaks (`vite.config.js`):**

```javascript
export default {
  build: {
    target: 'es2015',           // Wider browser support
    cssCodeSplit: true,         // Separate CSS files
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['@radix-ui/react-*']
        }
      }
    }
  },
  server: {
    host: '0.0.0.0',           // Access from mobile devices
    port: 5173
  }
}
```

---

## 4. Backend Architecture (Complementary to Frontend)

### 4.1 Node.js API Server

* **Framework:** Express.js
* **Database:** PostgreSQL (relational) or MongoDB (document store)
* **AI Processing:** OpenAI GPT-4 Vision API for stock image analysis

### 4.2 API Endpoints (Example)

```
POST /api/analyze-image
  - Accepts: multipart/form-data (image file)
  - Returns: { items: [], quantities: [], insights: "" }

GET /api/history
  - Returns: Array of past analyses

POST /api/save-result
  - Stores analysis in database
```

---

## 5. Indian Market Adaptations

### 5.1 Localization

* **Language Support:** English + Hindi (Devanagari script) for UI strings
* **Number Formatting:** Lakh/Crore system (₹1,00,000 not ₹100,000)
* **Currency:** INR (₹) symbol and formatting

### 5.2 Network Resilience

* **Offline Mode:** Critical for areas with poor connectivity
* **Progressive Image Upload:** Retry mechanism for failed uploads
* **Compression:** Compress images before upload (reduce from 4MB to <500KB)

### 5.3 Payment Integration (Future)

* **UPI:** PhonePe/Google Pay/Paytm deep links
* **QR Code Generation:** UPI QR for receiving payments

---

## 6. Security & Performance Best Practices

### 6.1 Security

* **HTTPS Only:** Enforce secure connections (Capacitor default)
* **API Authentication:** JWT tokens stored in `@capacitor/preferences`
* **Data Encryption:** Encrypt sensitive data in IndexedDB
* **Content Security Policy:** Prevent XSS attacks

### 6.2 Performance Metrics

* **Target Lighthouse Scores:**
  * Performance: 90+
  * Accessibility: 95+
  * Best Practices: 100
  * SEO: 90+
* **First Contentful Paint:** <1.5s
* **Time to Interactive:** <3.5s on 3G

---

## 7. Development Workflow

### 7.1 Day-to-Day Development

```bash
# Start dev server
npm run dev

# Run on Android (hot reload via Capacitor)
npx cap run android

# Test PWA features (use Chrome DevTools)
npm run build && npm run preview
```

### 7.2 Testing Strategy

* **Unit Tests:** Vitest (recommend adding)
* **E2E Tests:** Playwright for critical flows
* **Device Testing:** Chrome DevTools device emulation + real Android devices

### 7.3 Deployment

**Web PWA:**
* Deploy `/dist` to Netlify/Vercel/Firebase Hosting
* Configure service worker caching strategy

**Android APK/AAB:**
* Build signed APK in Android Studio
* Distribute via Google Play Store or direct download

**iOS IPA:**
* Build in Xcode
* Distribute via TestFlight/App Store

---

## 8. Next Steps for Building the Project

1. ✅ Initialize Vite + React project
2. ✅ Install and configure shadcn/ui with Tailwind
3. ✅ Add Capacitor and platform dependencies
4. 🔄 Configure Capacitor for Android/iOS
5. ⏳ Build core UI components (Camera, Results, History)
6. ⏳ Implement Dexie database schema
7. ⏳ Integrate OpenAI Vision API
8. ⏳ Add PWA manifest and service worker
9. ⏳ Test on real Android devices
10. ⏳ Build and deploy production app

---

## 9. Key Technical Decisions & Rationale

| Decision | Rationale |
|----------|-----------|
| **React 19 + Vite** | Fast HMR, modern tooling, small bundle sizes |
| **shadcn/ui + Radix** | Accessible, customizable, copy-paste approach |
| **Capacitor over Cordova** | Modern API, better iOS/Android support, active maintenance |
| **Dexie over raw IndexedDB** | Simpler API, promise-based, versioning support |
| **Tailwind CSS 4** | Productivity, consistency, JIT performance |
| **Mobile-First PWA** | Matches 70%+ mobile user base in Indian market |

---

**Document Version:** 2.0  
**Last Updated:** 2026-01-03  
**Maintained By:** Development Team