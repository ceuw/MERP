# HANDOFF

## Current Status

**Phase:** 6 (Customers & Sales/Orders) MVP slice complete + dashboard summary wired  
**Date:** 2026-04-04

The repository has a working MERN foundation with authentication and a mobile-first UI shell. Core modules (Inventory, Suppliers, Purchases, Customers, Orders) are implemented as usable MVP slices. Dashboard now shows real backend-calculated sales/order/profit summary.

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
- Added `/api/dashboard/summary` (backend-authoritative): sales, orders, products, low stock, gross profit (revenue minus COGS), receivables/payables, recent orders/purchases.
- Dashboard UI wired to real summary data.

## Verified

- `server`: `node --check` passed for key entry files.
- `client`: `pnpm run build` succeeds (production build generated).

## Not Implemented Yet (Next Phases)

- Expenses module (Phase 7)
- Reports/finance calculations + CSV export (Phase 8)
- Dashboard charts/date-range filtering and expense/profit refinement (include operating expenses in net profit)
- Inventory enhancements: image upload (URL-only now), pagination UI, product detail view
- Purchase enhancements: cancel/reversal with safe stock rollback, supplier history UI
- Order enhancements: edit line items before fulfillment (needs stock reconciliation), returns as separate records, invoice/print view
- UI polish pass (skeletons, better empty/loading/error states, desktop table views)
- Automated tests for critical workflows (auth, stock deduction/restoration, totals)

## Known Issues / Notes

- MongoDB must be running and reachable via `MONGODB_URI` for the server to start.
- No automated backend/frontend tests are configured yet.
- Default seeded owner passwords are development placeholders (`ChangeMe123!`) unless overridden in `server/.env` before first run.
- Auth uses localStorage + Bearer token (simple for internal ERP); can be revisited if requirements change.
- `cookie-parser` is installed on the server but not currently used.
- Client bundle is a single chunk (no code-splitting yet); acceptable for current foundation size.

## Important Architecture Decisions

- **Mobile-first UI** is the primary design target.
- Monetary values for future business modules must be stored as **integer paise** (INR), not floating-point rupees.
- Backend calculations are authoritative; frontend must not be trusted for totals.
- JWT-based auth with protected API routes; role-ready user model (`owner` role for now).
- Owner accounts are seeded on startup when missing (idempotent by email).

## Next Recommended Steps

1. **Phase 7 (Expenses):** expense model/API + mobile-first expense screen (category/date filters, totals).
2. **Phase 8 (Reports):** backend report endpoints (sales by date/channel, best sellers, inventory valuation, expenses by category, profit overview) + CSV export.
3. **Dashboard refinement:** date-range filter, include operating expenses for net profit, add simple chart.
4. **Safety hardening:** purchase cancel/reversal flow, tests for oversell/cancel/return/partial payments.
5. **UI polish:** pagination, better forms/validation, desktop-friendly table views where useful.