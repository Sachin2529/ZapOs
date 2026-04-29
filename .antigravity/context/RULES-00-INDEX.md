# 📜 Project Rules & Guidelines

**Project:** Stock Management PWA  
**Document:** Master Rules Index  
**Last Updated:** 2026-01-03

---

## About These Rules

These rules ensure consistency, quality, and best practices across the codebase. All AI agents and developers **MUST** follow these guidelines when contributing to the project.

---

## Rule Categories

### 1. [RULES-CODING-STANDARDS.md](./RULES-CODING-STANDARDS.md)
- Code formatting and style
- Naming conventions
- File organization
- Comment and documentation requirements

### 2. [RULES-ARCHITECTURE.md](./RULES-ARCHITECTURE.md)
- Component structure
- Data flow patterns
- API design principles
- Database interaction rules

### 3. [RULES-SECURITY.md](./RULES-SECURITY.md)
- Authentication and authorization
- Data validation
- API security
- Secrets management

### 4. [RULES-MOBILE-PWA.md](./RULES-MOBILE-PWA.md)
- Capacitor plugin usage
- Offline-first patterns
- Performance optimization
- Mobile UX guidelines

### 5. [RULES-TESTING.md](./RULES-TESTING.md)
- Testing requirements
- Test coverage expectations
- E2E testing patterns
- Quality assurance

### 6. [RULES-GIT-WORKFLOW.md](./RULES-GIT-WORKFLOW.md)
- Commit message format
- Branch naming
- Pull request process
- Code review guidelines

---

## Critical Rules Summary

### ❌ NEVER DO

1. **Never commit API keys or secrets to Git**
2. **Never use `SELECT *` in production queries**
3. **Never trust user input** - always validate and sanitize
4. **Never deploy without testing on real devices**
5. **Never modify database schema without migration**
6. **Never ignore TypeScript/ESLint errors**
7. **Never use inline styles** - always use Tailwind utilities
8. **Never fetch all data at once** - implement pagination
9. **Never store sensitive data in localStorage** - use Capacitor Preferences
10. **Never skip offline mode testing**

### ✅ ALWAYS DO

1. **Always use parameterized queries** for SQL
2. **Always handle errors gracefully** with user-friendly messages
3. **Always validate input** on both frontend and backend
4. **Always use environment variables** for configuration
5. **Always write meaningful commit messages**
6. **Always test on low-end Android devices**
7. **Always implement loading and error states**
8. **Always use shadcn/ui components** before creating custom ones
9. **Always optimize images** before upload
10. **Always update documentation** when changing APIs

---

## Enforcement Levels

### 🔴 CRITICAL (Must Follow)
Breaking these rules will cause security issues, data loss, or system failure.

### 🟡 IMPORTANT (Should Follow)
Not following these rules will lead to technical debt or poor UX.

### 🟢 RECOMMENDED (Nice to Have)
Following these improves code quality and maintainability.

---

## Rule Compliance Checklist

Before submitting code, verify:

- [ ] Follows coding standards (formatting, naming)
- [ ] No hardcoded credentials or API keys
- [ ] All user inputs are validated
- [ ] Error handling is implemented
- [ ] Responsive design works on mobile
- [ ] Offline mode is considered
- [ ] Database queries are optimized
- [ ] API responses follow standard format
- [ ] Tests are written (if applicable)
- [ ] Documentation is updated

---

## Quick Reference by Technology

### React Components
- Use functional components with hooks
- PascalCase naming (`ProductCard.jsx`)
- Keep components under 250 lines
- Extract logic to custom hooks
- Use `React.memo()` for expensive renders

### API Endpoints
- RESTful naming conventions
- POST for create, PUT for update
- Always return consistent JSON structure
- Include pagination for list endpoints
- Implement rate limiting

### Database
- Use snake_case for table/column names
- Always add indexes for foreign keys
- Use transactions for multi-step operations
- Implement soft deletes (is_active flag)
- Add timestamps (created_at, updated_at)

### Styling
- Tailwind utilities only (no custom CSS)
- Mobile-first breakpoints
- Use CSS variables from index.css
- Consistent spacing (4px grid system)
- Dark mode support via CSS variables

---

## Getting Help

**Unclear about a rule?** Check the detailed rule document.

**Rule conflicts?** Architecture rules > Technology-specific rules.

**Need exception?** Document why in code comments and PR description.

---

**Next:** Read [RULES-CODING-STANDARDS.md](./RULES-CODING-STANDARDS.md)
