# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project aims to follow [Semantic Versioning](https://semver.org/) when versioned releases begin.

## [Unreleased]

### Added
- Initial MERN project foundation for Dial-Up Closet ERP (`client/` + `server/`).
- Server configuration with Express, MongoDB/Mongoose connection, environment variable support, and centralized error handling.
- JWT authentication API (`login`, `logout`, `me`, `profile` update) with protected route middleware.
- `User` model with bcrypt password hashing and owner-role support.
- Owner account seeding on server startup (idempotent).
- Mobile-first React app shell with Tailwind CSS, routing, auth context, and protected routes.
- Login page, dashboard placeholder, settings/profile page, and placeholder pages for inventory, purchases, suppliers, orders, customers, expenses, and reports.
- Project documentation: `README.md`, `HANDOFF.md`, and initial `CHANGELOG.md`.
- Inventory module MVP:
  - `Product` model (SKU, category, paise-based pricing, stock, low-stock threshold, status, image URL).
  - Product API endpoints (`/api/products`, meta, summary, CRUD, archive).
  - Mobile-first inventory UI with search/filters, summary cards, and add/edit/archive flow.
  - Dashboard inventory summary wired to live product data.
- Suppliers & Purchases MVP:
  - `Supplier` model and CRUD API.
  - `Purchase` model/API with line items, paise totals, payment tracking, and purchase number generation.
  - Purchase creation applies inventory stock increments and updates latest product purchase cost (transaction when supported).
  - Mobile-first Suppliers and Purchases screens, including purchase recording modal and recent purchases on dashboard.
- Customers & Orders MVP:
  - `Customer` model and CRUD API.
  - `Order` model/API with cost/price snapshots, paise totals, channel, status/payment tracking, and `stockDeducted` flag.
  - Order creation deducts stock safely (oversell guard) and computes totals on backend.
  - Cancelled/Returned orders restore stock once; cancelled/returned orders cannot be reopened in MVP.
  - Mobile-first Customers and Orders screens with create/detail/update flows.
- Dashboard summary MVP:
  - Backend `/api/dashboard/summary` endpoint (sales, orders, products, low stock, gross profit, receivables/payables, recent records).
  - Dashboard UI wired to real backend summary.
- Expenses MVP:
  - `Expense` model + CRUD API with category/date filters and totals.
  - Mobile-first Expenses screen (add/edit/delete).
  - Dashboard wired for operating expenses and net operating profit.
- Purchase safety hardening:
  - Purchase cancel endpoint/UI with stock reversal guard (prevents negative stock / double reversal).
  - Cancelled purchases excluded from dashboard payables.
- Capital tracking:
  - Capital in/out entries (owner investment/withdrawal) with list/create/delete API and UI page.
  - Cash flow report now includes capital in/out.
- Cash flow report:
  - Cash in/out/net cash flow based on order payments, purchase payments, and expenses (with CSV export).
- Reports MVP:
  - Report endpoints for profit overview, sales by date/channel, best sellers, inventory valuation, and expenses by category.
  - CSV export (`format=csv`) for report endpoints.
  - Mobile-first Reports page with date range filter and CSV downloads.
- UI:
  - Mobile navbar uses a liquid-glass style floating bar.
- Theme & settings:
  - Dark/light theme toggle (dark default), persisted locally.
  - Business settings (name/location/currency) editable in Settings and shown across app.
- Dashboard refinement:
  - Date-range filter for dashboard summary.
  - Sales-by-day chart (Recharts) on dashboard.
- Accounting features:
  - Accounting summary report API (`/api/reports/accounting-summary`) combining P&L, cash flow, receivables/payables, inventory value, and owner capital for a selected period.
  - Receivables report/API (`/api/reports/receivables`) listing orders with outstanding customer dues (CSV export).
  - Payables report/API (`/api/reports/payables`) listing purchases with outstanding supplier dues (CSV export).
  - Ledger report/API (`/api/reports/ledger`) with unified cash-in/cash-out transaction register derived from orders, purchases, expenses, and capital entries (CSV export).
  - Payment method breakdown report/API (`/api/reports/payment-methods`) for order payments, purchase payments, and expenses (CSV export).
  - Mobile-first Accounting page with P&L, cash flow, balance snapshot, outstanding dues lists, and ledger view.
  - Dashboard now includes net cash flow, receivables, and payables summary cards.

### Changed
- Updated `AGENTS.md` and `PLAN.md` to explicitly prioritize a mobile-first UI for phone usage.
- Replaced server dev script from `nodemon` to `node --watch`.
- Renamed business branding to Dial-Up Closet.

### Notes
- Remaining: dashboard chart/date-range refinement, safety hardening, UI polish, and automated tests.
- Product images are URL-based for now (no file upload yet).
- Stock-affecting operations use Mongo transactions when available; standalone Mongo falls back to non-transactional updates.
- No automated tests are configured yet beyond placeholder script.
