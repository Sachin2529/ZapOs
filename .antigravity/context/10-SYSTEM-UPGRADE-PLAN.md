# 🚀 Billing & Stock Management Upgrade Plan

## 🎯 Objective
Transform the current basic system into a fast, professional, and efficient tool for retail business operations. Focus on data integrity, speed of transaction, and actionable profit/loss insights.

## 🏗️ Phase 1: Database & Data Integrity
Currently, sales items are stored as JSON strings in the `sales` table. This prevents deep analytics.

### 1.1 Schema Changes
- **`products` table updates**:
    - `barcode`: `VARCHAR(255) UNIQUE` (For quick scanning).
    - `cost_price`: `DECIMAL(12,2)` (To calculate profit).
    - `unit`: `VARCHAR(50) DEFAULT 'pcs'` (e.g., 'pcs', 'kg', 'box').
- **New `sale_items` table**:
    - Relational link between sales and products.
    - Columns: `id`, `sale_id`, `product_id`, `quantity`, `unit_price`, `total_price`.
- **New `stock_logs` table**:
    - Tracks every single stock movement for auditing.
    - Columns: `id`, `product_id`, `change_amount`, `reason` (Sale, Purchase, Damage, Adjustment), `created_at`.

## ⚙️ Phase 2: Backend APIs & Logic
### 2.1 Transactional Checkout
- Implement **SQL Transactions** to ensure data consistency.
- The checkout process must:
    1. Create `sale` record.
    2. Create multiple `sale_items` records.
    3. Decrement `stock_quantity` in `products` table.
    4. Log stock changes in `stock_logs`.
- All steps must succeed or all must fail (Atomic).

### 2.2 Advanced Analytics
- New endpoints for business intelligence:
    - `/api/analytics/profit`: Calculate net profit (Sale Price - Cost Price).
    - `/api/analytics/fast-moving`: Products with high turnover.
    - `/api/analytics/low-stock`: Critical reorder list.

## 🎨 Phase 3: Frontend (UX for Speed)
### 3.1 High-Speed Billing Interface (`Checkout.jsx`)
- **Dual-Pane Layout**:
    - **Left Side**: Product search & quick-add tiles. Category-based filtering.
    - **Right Side**: Persistent Cart with instant tax/discount calculation.
- **Keyboard Optimization**:
    - Focus search with `F2`.
    - Submit sale with `F9` or `Ctrl+Enter`.
- **Barcode Integration**: Native support for scanner input directly into the search field.

### 3.2 Pro Inventory Management (`Inventory.jsx`)
- **Bulk Edit Mode**: Ability to update multiple product prices/stocks in a tabular view.
- **Image Support**: Optional product thumbnails for visual selection.

## 📜 Phase 4: Professional Outputs
- **Thermal Receipt Support**: Optimize the receipt for 58mm/80mm thermal printers.
- **PDF Invoices**: A4 professional invoice generation.
- **Payment Mode Tracking**: Capture whether payment was Cash, UPI, or Card.

---
**Status:** 📝 Planning  
**Last Updated:** 2026-01-04  
**Primary Developer:** Antigravity AI  
