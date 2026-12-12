# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project aims to follow [Semantic Versioning](https://semver.org/) when versioned releases begin.

## [Unreleased]

### Added
- Initial MERN project foundation for Dial-Up Clothes ERP (`client/` + `server/`).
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

### Changed
- Updated `AGENTS.md` and `PLAN.md` to explicitly prioritize a mobile-first UI for phone usage.
- Replaced server dev script from `nodemon` to `node --watch`.

### Notes
- Remaining ERP modules (customers, orders/sales, expenses, reports) are scaffolded but not yet implemented.
- Product images are URL-based for now (no file upload yet).
- Purchase stock updates use Mongo transactions when available; standalone Mongo falls back to non-transactional updates.
- No automated tests are configured yet beyond placeholder script.
