# 📜 Agent Rules - Quick Reference

**Purpose:** Fast, actionable rules for AI agents  
**Format:** Concise, scannable, enforceable  
**Update:** 2026-01-03

---

## 🎯 Rule Files (Modular)

### Core Rules
- **[00-critical.md](./00-critical.md)** - Never break these (security, data safety)
- **[01-always.md](./01-always.md)** - Always follow these patterns
- **[02-never.md](./02-never.md)** - Never do these things

### Technology-Specific Rules
- **[frontend.md](./frontend.md)** - React, shadcn/ui, Capacitor
- **[backend.md](./backend.md)** - Express, PostgreSQL, APIs
- **[database.md](./database.md)** - SQL, schema, queries
- **[security.md](./security.md)** - Auth, validation, encryption
- **[mobile.md](./mobile.md)** - PWA, offline, Capacitor plugins

### Standards
- **[naming.md](./naming.md)** - File, variable, function naming
- **[formatting.md](./formatting.md)** - Code style, structure
- **[testing.md](./testing.md)** - Test requirements

---

## 🚀 Quick Start for Agents

**Before any code change:**
1. Read `00-critical.md` (30 seconds)
2. Check relevant tech file (frontend/backend/database)
3. Verify against `01-always.md` and `02-never.md`
4. Code with confidence ✅

---

## 📊 Rule Priority

```
🔴 CRITICAL (00-critical.md)
    ↓
🟡 TECHNOLOGY (frontend.md, backend.md, etc.)
    ↓
🟢 STANDARDS (naming.md, formatting.md)
```

**If conflict:** Higher priority wins.

---

## ✅ Compliance Check

Before submitting code:
- [ ] No violations of `00-critical.md`
- [ ] Follows technology-specific rules
- [ ] Matches naming conventions
- [ ] Passes formatting checks
- [ ] Security validated (if applicable)

---

**All rules are <100 lines each for quick scanning!**
