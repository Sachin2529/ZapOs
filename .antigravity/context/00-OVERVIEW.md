# 📋 Project Context - Table of Contents

**Project:** Stock Management PWA  
**Type:** Progressive Web App POC  
**Target:** Indian MSME Retail Sector  
**Last Updated:** 2026-01-03

---

## 📚 Context Documentation Structure

This folder contains comprehensive context for AI agents and developers to understand and build the Stock Management PWA system.

### Core Documents

1. **[00-OVERVIEW.md](./00-OVERVIEW.md)** (This file)
   - Navigation guide to all context documents

2. **[01-SYSTEM-ARCHITECTURE.md](./01-SYSTEM-ARCHITECTURE.md)**
   - High-level system overview
   - Technology stack decisions
   - Architecture diagrams
   - Component relationships

3. **[02-FRONTEND-GUIDE.md](./02-FRONTEND-GUIDE.md)**
   - React + Vite setup
   - shadcn/ui component system
   - Capacitor native integration
   - Mobile-first PWA strategy

4. **[03-BACKEND-GUIDE.md](./03-BACKEND-GUIDE.md)**
   - Node.js + Express architecture
   - API endpoint specifications
   - Database schema & queries
   - AI service integration

5. **[04-DATABASE-SCHEMA.md](./04-DATABASE-SCHEMA.md)**
   - PostgreSQL table structures
   - Relationships & indexes
   - Sample data & migrations
   - Query patterns

6. **[05-API-SPECIFICATION.md](./05-API-SPECIFICATION.md)**
   - Complete REST API reference
   - Request/response examples
   - Error handling patterns
   - Authentication flows

7. **[06-AI-INTEGRATION.md](./06-AI-INTEGRATION.md)**
   - OpenRouter (Gemini) setup
   - OpenAI GPT-4 Vision
   - Prompt engineering
   - Error handling & rate limits

8. **[07-MOBILE-PWA.md](./07-MOBILE-PWA.md)**
   - Capacitor configuration
   - PWA manifest & service workers
   - Native plugin usage
   - Android/iOS build process

9. **[08-DEVELOPMENT-WORKFLOWS.md](./08-DEVELOPMENT-WORKFLOWS.md)**
   - Development setup
   - Build & deployment commands
   - Testing strategies
   - Common troubleshooting

10. **[09-QUICK-REFERENCE.md](./09-QUICK-REFERENCE.md)**
    - Quick command cheatsheet
    - Common tasks
    - File structure reference

11. **[10-SYSTEM-UPGRADE-PLAN.md](./10-SYSTEM-UPGRADE-PLAN.md)**
    - Roadmap for billing & stock system improvements
    - Database migration and API refactor details

12. **[baseContext.md](./baseContext.md)** (Already exists)
    - Original technical specification

---

## 🎯 Quick Navigation by Role

### For AI Agents
**Start here:**
1. [01-SYSTEM-ARCHITECTURE.md](./01-SYSTEM-ARCHITECTURE.md) - Understand the big picture
2. [02-FRONTEND-GUIDE.md](./02-FRONTEND-GUIDE.md) - Frontend implementation details
3. [03-BACKEND-GUIDE.md](./03-BACKEND-GUIDE.md) - Backend implementation details

### For New Developers
**Start here:**
1. [08-DEVELOPMENT-WORKFLOWS.md](./08-DEVELOPMENT-WORKFLOWS.md) - Get started quickly
2. [09-QUICK-REFERENCE.md](./09-QUICK-REFERENCE.md) - Essential commands
3. [01-SYSTEM-ARCHITECTURE.md](./01-SYSTEM-ARCHITECTURE.md) - Understand the system

### For Frontend Developers
**Focus on:**
- [02-FRONTEND-GUIDE.md](./02-FRONTEND-GUIDE.md)
- [07-MOBILE-PWA.md](./07-MOBILE-PWA.md)
- [05-API-SPECIFICATION.md](./05-API-SPECIFICATION.md)

### For Backend Developers
**Focus on:**
- [03-BACKEND-GUIDE.md](./03-BACKEND-GUIDE.md)
- [04-DATABASE-SCHEMA.md](./04-DATABASE-SCHEMA.md)
- [06-AI-INTEGRATION.md](./06-AI-INTEGRATION.md)

---

## 🚀 Project Status

### Completed ✅
- [x] React 19 + Vite 7 project initialization
- [x] shadcn/ui setup (50+ components installed)
- [x] Capacitor 8 integration
- [x] Tailwind CSS 4 configuration
- [x] PostgreSQL database setup
- [x] Basic Express server with AI stock update
- [x] WhatsApp receipt generation
- [x] Search and analytics endpoints

### In Progress 🔄
- [ ] Camera capture UI component
- [ ] Dexie offline storage implementation
- [ ] GPT-4 Vision image analysis integration
- [ ] PWA manifest and service worker

### Planned ⏳
- [ ] Relational Sale Items DB migration (`sale_items` table)
- [ ] Transactional Checkout Logic (Backend)
- [ ] Dual-Pane High-Speed Billing UI
- [ ] Cost Price & Profit Analytics
- [ ] Authentication system (JWT)
- [ ] Low stock alerts & Bulk inventory edit
- [ ] Android APK production build
- [ ] Cloud deployment

---

## 📦 Technology Stack Summary

### Frontend
- React 19.2.0 + Vite 7.2.5
- Tailwind CSS 4.1.18
- shadcn/ui (Radix UI primitives)
- Capacitor 8.0.0
- Dexie 4.2.1 (IndexedDB)
- OpenAI SDK 6.15.0
- Framer Motion 12.23.26

### Backend
- Node.js 18+
- Express 5.2.1
- PostgreSQL 16
- pg 8.16.3
- Axios 1.13.2
- Winston 3.19.0

### AI Services
- OpenRouter (Gemini 2.0 Flash) - Natural language processing
- OpenAI GPT-4 Vision - Image analysis

---

## 🔗 External Resources

- [React Documentation](https://react.dev)
- [Vite Guide](https://vitejs.dev)
- [shadcn/ui Components](https://ui.shadcn.com)
- [Capacitor Documentation](https://capacitorjs.com)
- [Tailwind CSS](https://tailwindcss.com)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)

---

## 📝 Naming Conventions

### Files
- Context docs: `XX-TITLE-IN-CAPS.md`
- Components: `PascalCase.jsx`
- Utilities: `camelCase.js`
- Database: `snake_case`

### Code
- React components: `PascalCase`
- Functions: `camelCase`
- Constants: `UPPER_SNAKE_CASE`
- CSS classes: `kebab-case` or Tailwind utilities

---

## 🎓 Learning Path for AI Agents

To effectively work on this project, understand:

1. **React 19 Fundamentals**
   - Hooks (useState, useEffect, useCallback)
   - Component composition
   - React Router DOM

2. **shadcn/ui Architecture**
   - Radix UI primitives
   - Tailwind styling integration
   - Component customization patterns

3. **Capacitor Concepts**
   - Web-to-native bridge
   - Plugin system
   - Platform-specific considerations

4. **PostgreSQL Best Practices**
   - Indexing strategies
   - Query optimization
   - Migration patterns

5. **AI API Integration**
   - Prompt engineering
   - Error handling
   - Rate limiting

---

## 📞 Support

**For questions about:**
- Architecture decisions → See [01-SYSTEM-ARCHITECTURE.md](./01-SYSTEM-ARCHITECTURE.md)
- Implementation details → See specific guide (02-09)
- Quick answers → See [09-QUICK-REFERENCE.md](./09-QUICK-REFERENCE.md)

---

**Document maintained by:** Development Team  
**Next review:** 2026-04-01
