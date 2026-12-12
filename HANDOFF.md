# HANDOFF

## Current Status

**Phase:** 0-2 (Foundation + Authentication) partially complete, app shell runnable  
**Date:** 2026-04-04

The repository has moved from an empty scaffold to a working MERN foundation with authentication and a mobile-first UI shell.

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
  - Dashboard (placeholder metrics/cards)
  - Inventory / Purchases / Suppliers / Orders / Customers / Expenses / Reports (module placeholders)
  - Settings (profile update form + business info)
  - 404 page
- Added Vite dev proxy (`/api` -> `http://localhost:5000`).

## Verified

- `server`: `node --check` passed for key entry files.
- `client`: `pnpm run build` succeeds (production build generated).

## Not Implemented Yet (Next Phases)

- Dashboard real metrics/API (Phase 3)
- Inventory/products module (Phase 4)
- Suppliers + purchases module (Phase 5)
- Customers + sales/orders module (Phase 6)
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

1. **Phase 3/4 start (Inventory first, per PLAN priority):**
   - Create `Product` model (SKU, category, cost/sell price in paise, stock qty, low-stock threshold, status, image URL/path).
   - Build product CRUD API + validation.
   - Build mobile-first inventory screen (card list on mobile, search/filter, add/edit form).
2. **Add shared backend patterns** for pagination/filtering and consistent API responses.
3. **Add image upload strategy** (local uploads for MVP or cloud storage) before/with inventory UI.
4. **Add basic tests** for auth and upcoming inventory/order stock logic as modules are implemented.
5. **Wire dashboard metrics** to real data once products/orders/expenses exist (or incrementally as modules land).
