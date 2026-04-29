# 🚀 Quick Reference Guide - Stock Management PWA

**For:** Developers & AI Agents  
**Project:** Mobile-First PWA for Indian Retail Stock Management

---

## 📦 Tech Stack Overview

### Frontend
- **React 19** + **Vite 7** + **Tailwind CSS 4**
- **shadcn/ui** (50+ components) + **Lucide Icons**
- **Capacitor 8** (iOS/Android native APIs)
- **Dexie** (IndexedDB for offline storage)
- **Framer Motion** (animations)

### Backend
- **Node.js 18+** + **Express 5**
- **PostgreSQL 16** + **pg** driver
- **OpenRouter** (Gemini 2.0 Flash AI)
- **OpenAI** (GPT-4 Vision)
- **Winston** (logging)

---

## ⚡ Quick Commands

### Frontend (React + Capacitor)

```bash
# Development
cd frontend
npm run dev                    # Start Vite dev server (localhost:5173)

# Build & Deploy
npm run build                  # Production build → dist/
npm run preview                # Preview production build

# shadcn/ui
npx shadcn@latest add button   # Add individual components
npx shadcn@latest add dialog card input table

# Capacitor
npm run build                  # Must build first!
npx cap sync                   # Sync web → native projects
npx cap open android           # Open Android Studio
npx cap run android            # Run on device
```

### Backend (Express + PostgreSQL)

```bash
# Development
cd backend
npm install
node server.js                 # Start server on port 5000

# Database
psql -U postgres               # Connect to PostgreSQL
\c stock                       # Use stock database
\dt                            # List tables

# Logs
tail -f logs/combined.log      # Watch logs in real-time
```

---

## 📡 API Endpoints

**Base URL:** `http://localhost:5000/api`

| Method | Endpoint | Description | Body/Params |
|--------|----------|-------------|-------------|
| `POST` | `/stock/update` | AI stock update | `{sentence: "Add 50 Maggi"}` |
| `GET` | `/search?q=maggi` | Search products | Query param: `q` |
| `POST` | `/checkout` | Create sale + WhatsApp receipt | `{cart, phone, total}` |
| `GET` | `/reports/monthly` | Revenue by month | - |

---

## 🗄️ Database Tables

### Products
```sql
id | name | stock_quantity | price | category | subcategory | created_at
```

### Sales
```sql
id | customer_phone | total_amount | items_json | payment_mode | created_at
```

### AI Analyses
```sql
id | image_base64 | detected_items | ai_model | confidence_score | created_at
```

---

## 🎨 shadcn/ui Components Available

**Already Installed (50+):**
- **Forms:** Button, Input, Textarea, Select, Checkbox, Switch, Label
- **Overlays:** Dialog, Alert Dialog, Sheet, Drawer, Popover, Tooltip
- **Navigation:** Tabs, Breadcrumb, Navigation Menu, Menubar
- **Data:** Table, Card, Badge, Avatar, Separator, Progress
- **Feedback:** Alert, Toast (Sonner), Skeleton
- **Advanced:** Calendar, Carousel, Chart, Command, Sidebar

**Usage:**
```jsx
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'

<Button variant="default" size="lg">Click Me</Button>
```

---

## 📱 Capacitor Plugins

```javascript
// Camera
import { Camera } from '@capacitor/camera';
const photo = await Camera.getPhoto({ quality: 90 });

// Notifications
import { LocalNotifications } from '@capacitor/local-notifications';
await LocalNotifications.schedule({...});

// Storage
import { Preferences } from '@capacitor/preferences';
await Preferences.set({ key: 'token', value: 'abc' });

// Filesystem
import { Filesystem, Directory } from '@capacitor/filesystem';
await Filesystem.writeFile({ path: 'file.pdf', data, directory: Directory.Documents });
```

---

## 🔐 Environment Variables

**Backend `.env`:**
```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=santhu
DB_NAME=stock

OPENROUTER_API_KEY=sk-or-v1-...
OPENAI_API_KEY=sk-proj-...

PORT=5000
NODE_ENV=production
```

---

## 🚢 Deployment Checklist

### Frontend (Vercel/Netlify)
- [ ] `npm run build` creates `dist/`
- [ ] Set build command: `npm run build`
- [ ] Set output dir: `dist`
- [ ] Add SPA redirect: `/* /index.html 200`

### Backend (Railway/Render)
- [ ] Set start command: `node server.js`
- [ ] Add all environment variables
- [ ] Database connection string configured
- [ ] CORS origins updated for production domain

### Android APK
- [ ] `npm run build` in frontend
- [ ] `npx cap sync`
- [ ] Open Android Studio: `npx cap open android`
- [ ] Build → Generate Signed Bundle/APK
- [ ] Upload to Google Play Console

---

## 🐛 Common Issues & Fixes

### Frontend

**Issue:** `Module not found: @/components/ui/button`  
**Fix:** Check `vite.config.js` has alias: `alias: { '@': '/src' }`

**Issue:** Tailwind styles not applying  
**Fix:** Ensure `index.css` has:
```css
@import "tailwindcss";
```

### Backend

**Issue:** `Cannot connect to PostgreSQL`  
**Fix:** 
```bash
# Check if PostgreSQL is running
sudo service postgresql status

# Create database
createdb stock -U postgres
```

**Issue:** `CORS error from frontend`  
**Fix:** Add to `server.js`:
```javascript
app.use(cors({ origin: 'http://localhost:5173' }));
```

### Capacitor

**Issue:** Camera not working on Android  
**Fix:** Add to `AndroidManifest.xml`:
```xml
<uses-permission android:name="android.permission.CAMERA" />
```

---

## 📚 File Structure Quick Reference

```
stock/
├── frontend/
│   ├── src/
│   │   ├── components/ui/    # shadcn components
│   │   ├── pages/            # Route components
│   │   ├── lib/              # utils.js, db.js, api.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── android/              # Native Android project
│   ├── capacitor.config.json
│   └── package.json
│
├── backend/
│   ├── server.js             # Main entry point
│   ├── db.js                 # PostgreSQL connection
│   ├── .env                  # Environment variables
│   └── package.json
│
├── baseContext.md            # PWA technical docs
├── AGENT_CONTEXT.md          # Full system specification
└── QUICK_REFERENCE.md        # This file!
```

---

## 🎯 Key Features Implementation Status

- [x] React + Vite setup
- [x] shadcn/ui configured (50+ components)
- [x] Capacitor installed
- [x] PostgreSQL database setup
- [x] AI stock update API (Gemini 2.0)
- [x] WhatsApp receipt generation
- [ ] Camera capture UI
- [ ] Dexie offline storage
- [ ] GPT-4 Vision image analysis
- [ ] PWA manifest & service worker
- [ ] Android APK build
- [ ] Production deployment

---

## 💡 Best Practices

### Frontend
- Use `shadcn` components (don't reinvent the wheel)
- Keep components in `src/components/features/` for complex logic
- Use Tailwind utilities, avoid custom CSS
- Lazy load routes: `const Home = lazy(() => import('./pages/Home'))`

### Backend
- Always validate input before AI calls
- Use parameterized queries to prevent SQL injection
- Log all AI API calls with Winston
- Wrap database queries in try-catch

### Mobile
- Test on real Android device (not just emulator)
- Compress images before upload (max 500KB)
- Handle offline mode gracefully
- Use Capacitor Preferences for auth tokens (not localStorage)

---

## 📞 Quick Help

**Full Documentation:** `AGENT_CONTEXT.md` (30+ pages)  
**Project Context:** `baseContext.md` (PWA specifics)

**Common Tasks:**
- Add new API route → `backend/server.js`
- Add new page → `frontend/src/pages/PageName.jsx`
- Add shadcn component → `npx shadcn@latest add [name]`
- Update database → Edit SQL in `backend/db.js` or migrations

---

**Last Updated:** 2026-01-03
