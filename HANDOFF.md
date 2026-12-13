# HANDOFF

## Current Status

**Phase:** 8 (Reports) + accounting MVP slice complete  
**Date:** 2026-04-04  
**Branch:** `feat/accounting-features` (local working branch for this task)

Core ERP modules are implemented as usable MVP slices (auth, inventory, suppliers, purchases, customers, orders, expenses, dashboard, reports). Accounting-focused reporting was added (summary, receivables/payables, ledger, payment-method breakdown). The app is mobile-first and runnable.

## What Was Completed

### Repository / Setup
- Inspected existing repo state (fresh Vite client + minimal Express server scaffold).
- Confirmed GitHub remote: `origin https://github.com/ceuw/MERP.git` (branch `main`).
- Added/updated project docs: `README.md`, `HANDOFF.md`, `CHANGELOG.md`.
- Added mobile-first UI priority to `AGENTS.md` and `PLAN.md`.

### Backend (`server/`)
- Added Express app structure with `src/` layout.
- Added environment config (`dotenv`) and MongoDB connection (`mongoose`).
- Added centralized error handling and 404 handling.
- Added auth utilities:
  - JWT token generation
  - password hashing via `bcryptjs` (Mongoose pre-save hook)
  - auth middleware (`Bearer` token)
- Added `User` model.
- Added auth routes/controllers:
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `GET /api/auth/me`
  - `PATCH /api/auth/profile`
- Added owner seeding on server startup (creates the two owner accounts if missing).
- Added `GET /api/health` endpoint.
- Updated server scripts: `pnpm dev`, `pnpm start`.

### Frontend (`client/`)
- Configured Tailwind CSS v4 (Vite plugin) and base app styling.
- Added mobile-first layout:
  - bottom navigation on small screens
  - sidebar on desktop
  - "More" menu for secondary nav items on mobile
- Added auth flow:
  - login page
  - auth context
  - protected routes
  - API client with Bearer token interceptor
- Added pages/shell routes:
  - Dashboard (now shows live inventory summary + placeholders for sales/expenses)
  - Inventory (working module)
  - Purchases / Suppliers / Orders / Customers / Expenses / Reports (module placeholders)
  - Settings (profile update form + business info)
  - 404 page
- Added Vite dev proxy (`/api` -> `http://localhost:5000`).

### Inventory (Phase 4 - MVP slice)
- Added `Product` model (`server/src/models/Product.js`) with:
  - name, SKU (unique), category, description, size, color
  - `purchaseCostPaise` / `sellingPricePaise` (integer paise)
  - `stockQuantity`, `lowStockThreshold`, `status` (active/archived), `imageUrl`, notes, timestamps
  - indexes for search/filtering
- Added product API (`/api/products`): list (search/category/status/stock filters + pagination), meta, summary, get, create, update, archive.
- SKU auto-generation when not provided (`DU-...`).
- Inventory screen (`client/src/pages/InventoryPage.jsx`):
  - mobile-first product cards
  - search + filters (category/stock/status)
  - summary cards (products, units, low/out, stock value)
  - add/edit modal (full-screen style on mobile)
  - archive action
- Dashboard now pulls real inventory summary from `/api/products/summary`.

### Suppliers & Purchases (Phase 5 - MVP slice)
- Added `Supplier` model and CRUD API (`/api/suppliers`).
- Added `Purchase` model with line items, paise totals, payment status/method, supplier snapshot, and `stockApplied` flag.
- Added purchase APIs (`/api/purchases`): list/get/meta/create/update-payment.
- Purchase creation computes totals on backend, generates purchase number, applies stock increments (`$inc`) and updates product purchase cost; uses Mongo transaction when supported with a fallback for standalone Mongo.
- Added mobile-first Suppliers and Purchases screens (supplier modal, purchase recording modal with line items, recent purchases on dashboard).

### Customers & Orders (Phase 6 - MVP slice)
- Added `Customer` model + CRUD API (`/api/customers`).
- Added `Order` model with line-item cost/price snapshots, paise totals, channel, order/payment statuses, and `stockDeducted` flag.
- Added order APIs (`/api/orders`): list/get/meta/create/update.
- Order creation computes totals on backend, snapshots product cost at sale time, prevents overselling with conditional stock deduction, and uses transaction when supported.
- Order status update supports Cancelled/Returned with one-time stock restoration; cancelled/returned orders cannot be reopened in MVP.
- Added mobile-first Customers and Orders screens (create order modal, order detail/status/payment update modal).

### Dashboard (MVP)
- Added `/api/dashboard/summary` (backend-authoritative): sales, orders, products, low stock, gross profit (revenue minus COGS), expenses, net profit, receivables/payables, recent orders/purchases.
- Dashboard UI wired to real summary data.

### Expenses (Phase 7 - MVP slice)
- Added `Expense` model + CRUD API (`/api/expenses`, meta, filters, total).
- Added mobile-first Expenses screen (add/edit/delete, category/search filters, total).
- Dashboard now includes operating expenses and net operating profit.

### Accounting (MVP slice)
- Added accounting-focused report endpoints:
  - `GET /api/reports/accounting-summary` (period P&L + cash flow + balance snapshot)
  - `GET /api/reports/receivables` (outstanding customer dues, CSV)
  - `GET /api/reports/payables` (outstanding supplier dues, CSV)
  - `GET /api/reports/ledger` (derived cash-in/cash-out register, CSV)
  - `GET /api/reports/payment-methods` (payment method breakdown, CSV)
- Added mobile-first **Accounting** page (`/accounting`) showing P&L, cash flow, balance snapshot, receivables/payables due lists, and ledger.
- Dashboard summary now includes net cash flow, cash in/out, receivables, and payables.

## Verified

- `server`: `node --check` passed for key entry files/controllers/routes touched in this slice.
- `server`: `node --test` passed (6 pass, 0 fail, 1 skipped DB-backed test without `MONGODB_URI_TEST`).
- `client`: `pnpm run build` succeeds (production build generated).

## Not Implemented Yet (Next Phases)

- Dashboard charts/date-range filtering (reports have date range; dashboard summary is all-time)
- Inventory enhancements: image upload (URL-only now), pagination UI, product detail view
- Purchase enhancements: cancel/reversal with safe stock rollback, supplier history UI
- Order enhancements: edit line items before fulfillment (needs stock reconciliation), returns as separate records, invoice/print view
- UI polish pass (desktop table views, more skeletons, accessibility pass)
- Automated tests for critical workflows (auth, stock deduction/restoration, totals)

## Next Recommended Steps

1. **UI polish:** pagination, better forms/validation, desktop-friendly table views where useful.
2. **More tests:** expand DB-backed coverage when a test MongoDB is available.
3. **Ops:** image upload for products (phone camera) and optional owner password reset script.