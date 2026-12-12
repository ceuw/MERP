# HANDOFF

## Current Status

**Phase:** 5 (Suppliers & Purchasing) MVP slice complete  
**Date:** 2026-04-04

The repository has a working MERN foundation with authentication and a mobile-first UI shell. Inventory, Suppliers, and Purchases are implemented as usable MVP slices.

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

## Verified

- `server`: `node --check` passed for key entry files.
- `client`: `pnpm run build` succeeds (production build generated).

## Not Implemented Yet (Next Phases)

- Inventory enhancements: image upload (currently URL-only), pagination UI, bulk actions, product detail view
- Purchase enhancements: edit/cancel purchase with safe stock reversal, supplier purchase history view, attachments
- Customers + sales/orders module (Phase 6)
- Dashboard real sales/expense/profit metrics (Phase 3/8)
- Expenses module (Phase 7)
- Reports/finance calculations + CSV export (Phase 8)
- UI polish pass beyond foundation (Phase 9)
- Automated tests for critical workflows (Phase 9)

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

1. **Phase 6 (Customers + Sales/Orders):**
   - Create `Customer` and `Order` models (line items with price/cost snapshots, paise totals, channel, order/payment status).
   - Implement order creation with backend total calculation and stock deduction (prevent overselling/double deduction).
   - Support order status updates, cancellations/returns with stock restoration rules.
   - Build mobile-first Customers and Orders screens.
2. **Add purchase cancel/reversal flow** (safe stock rollback) before scaling usage.
3. **Add image upload support** for product photos from phone.
4. **Add basic automated tests** for product/purchase/order stock logic.
5. **Wire dashboard metrics** incrementally as sales/expenses modules land.
