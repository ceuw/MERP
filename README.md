# Dial-Up Closet ERP

A minimal, mobile-first ERP web application for **Dial-Up Closet**, a thrift and curated fashion retail business based in Bongaigaon, Assam, India.

The system is being built to help the owners manage inventory, purchases, suppliers, sales, customers, expenses, and basic business reports from one place.

## Current Status

This repository contains the initial ERP foundation and working core business modules:

- MERN project structure (`client/` + `server/`)
- Express API with MongoDB/Mongoose connection
- JWT authentication (login, protected routes, profile update)
- Initial owner account seeding on first server start
- Mobile-first React UI shell with bottom navigation on phones and sidebar on desktop
- **Inventory (MVP)**: product CRUD + mobile-first inventory screen (search/filter, add/edit/archive, stock/value summary)
- **Suppliers (MVP)**: supplier directory CRUD
- **Purchases (MVP)**: record supplier purchases with line items, payment status/method, and automatic stock updates
- **Customers (MVP)**: customer directory CRUD (guest sales still supported)
- **Orders/Sales (MVP)**: create orders with backend totals, cost snapshots, stock deduction, status/payment updates, cancel/return stock restoration
- **Expenses (MVP)**: record operating expenses with category/date filters and totals
- **Dashboard (MVP)**: backend summary for sales/orders/products/low stock/expenses/net profit + recent orders/purchases
- **Reports (MVP)**: profit overview, sales by channel, best sellers, expenses by category, inventory valuation + CSV export
- **Accounting (MVP)**: accounting summary (P&L/cash/balances), receivables & payables due lists, ledger (cash in/out register), payment-method breakdown + CSV exports

Remaining: deeper UI polish/testing, charts/date-range dashboard refinements, and a few safety hardening flows.

## Tech Stack

### Frontend
- React (Vite)
- Tailwind CSS
- React Router
- Axios
- Lucide React icons
- Recharts (installed for upcoming dashboard/report charts)

### Backend
- Node.js
- Express
- MongoDB + Mongoose
- JWT (`jsonwebtoken`)
- Password hashing (`bcryptjs`)
- `dotenv`, `cors`, `morgan`

## Project Structure

```text
MERP/
  client/                 # React frontend (Vite)
    src/
      api/                # Axios client
      components/         # Reusable UI components
      context/            # Auth context
      layouts/            # App layout (mobile-first)
      pages/              # Route pages
  server/                 # Express API
    src/
      config/             # Env and DB config
      controllers/        # Route handlers
      middleware/         # Auth and error handling
      models/             # Mongoose models
      routes/             # API routes
      utils/              # Helpers (token, seeding, errors)
  AGENTS.md               # Project instructions for agents
  PLAN.md                 # Development roadmap
  README.md
  HANDOFF.md
  CHANGELOG.md
```

## Getting Started

### Prerequisites

- Node.js 20+ (tested with Node 26)
- pnpm
- MongoDB running locally (or a MongoDB connection string)

### 1. Install dependencies

```bash
cd server
pnpm install

cd ../client
pnpm install
```

### 2. Configure environment variables

Create `server/.env` from the example:

```bash
cp server/.env.example server/.env
```

On Windows PowerShell:

```powershell
Copy-Item server\.env.example server\.env
```

Review the values in `server/.env`:

- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - set a long random secret
- `CLIENT_URL` - frontend URL (default `http://localhost:5173`)
- `OWNER_1_*` / `OWNER_2_*` - initial owner accounts seeded on first run

Optional client env (`client/.env`):

```env
# VITE_API_URL=http://localhost:5000/api
```

The Vite dev server proxies `/api` to `http://localhost:5000` by default.

### 3. Run the app (development)

Start the API:

```bash
cd server
pnpm dev
```

Start the frontend (in another terminal):

```bash
cd client
pnpm dev
```

Then open:

- Frontend: http://localhost:5173
- API health check: http://localhost:5000/api/health

### 4. Default owner login (development seed)

On first startup, the server seeds two owner accounts if they do not already exist (using values from `server/.env` / defaults):

- `sidhartha@dialupcloset.com` / `ChangeMe123!`
- `prithis@dialupcloset.com` / `ChangeMe123!`

**Change these passwords immediately** in Settings or by setting secure values in `server/.env` before first run.

## Available Scripts

### Server (`server/`)

- `pnpm dev` - start API with Node watch mode
- `pnpm start` - start API with Node
- `pnpm test` - run Node built-in tests (`node --test`)
  - DB-backed integration tests run only when `MONGODB_URI_TEST` is set (use a separate test database).

### Client (`client/`)

- `pnpm dev` - start Vite dev server
- `pnpm build` - production build
- `pnpm preview` - preview production build
- `pnpm lint` - run oxlint

## API Overview (Current)

Base URL: `/api`

### Auth
- `POST /api/auth/login` - login and receive JWT
- `POST /api/auth/logout` - logout (requires auth)
- `GET /api/auth/me` - current user (requires auth)
- `PATCH /api/auth/profile` - update profile/password (requires auth)

### Settings
- `GET /api/settings/business` - get business settings
- `PATCH /api/settings/business` - update business name/location/currency (requires auth)

### Products / Inventory
- `GET /api/products` - list products (search, category, status, stock filters, pagination)
- `GET /api/products/meta` - product categories/statuses
- `GET /api/products/summary` - inventory summary (counts, stock value)
- `GET /api/products/:id` - get product
- `POST /api/products` - create product (auth required)
- `PATCH /api/products/:id` - update product (auth required)
- `DELETE /api/products/:id` - archive product (auth required)

### Suppliers
- `GET /api/suppliers` - list/search suppliers
- `POST /api/suppliers` - create supplier
- `GET /api/suppliers/:id` - supplier details + recent purchases
- `PATCH /api/suppliers/:id` - update supplier

### Purchases
- `GET /api/purchases/meta` - payment statuses/methods
- `GET /api/purchases` - list purchases
- `POST /api/purchases` - create purchase (computes totals, updates stock)
- `GET /api/purchases/:id` - purchase details
- `PATCH /api/purchases/:id` - update payment/notes
- `POST /api/purchases/:id/cancel` - cancel purchase and reverse stock (safe guard)

### Customers
- `GET /api/customers` - list/search customers
- `POST /api/customers` - create customer
- `GET /api/customers/:id` - customer details + recent orders/stats
- `PATCH /api/customers/:id` - update customer

### Orders / Sales
- `GET /api/orders/meta` - statuses/channels/payment options
- `GET /api/orders` - list orders
- `POST /api/orders` - create order (backend totals, stock deduction, cost snapshot)
- `GET /api/orders/:id` - order details
- `PATCH /api/orders/:id` - update status/payment/notes (cancel/return restores stock)

### Expenses
- `GET /api/expenses/meta` - categories/payment methods
- `GET /api/expenses` - list expenses (filters + total)
- `POST /api/expenses` - create expense
- `GET /api/expenses/:id` - expense details
- `PATCH /api/expenses/:id` - update expense
- `DELETE /api/expenses/:id` - delete expense

### Dashboard
- `GET /api/dashboard/summary` - business summary + recent orders/purchases

### Capital
- `GET /api/capital` - list capital entries (filters: type, from, to)
- `POST /api/capital` - create capital entry
- `DELETE /api/capital/:id` - delete capital entry

### Reports
- \GET /api/reports/profit-overview\ - revenue/COGS/gross/net profit (supports \rom\, \	o\, \ormat=csv\)
- \GET /api/reports/sales-by-date\ - sales totals by day
- \GET /api/reports/sales-by-channel\ - sales totals by channel
- \GET /api/reports/best-sellers\ - top products by quantity/revenue
- \GET /api/reports/inventory-valuation\ - current active inventory cost/retail value
- \GET /api/reports/expenses-by-category\ - expense totals by category
- \GET /api/reports/cash-flow\ - cash in/out/net cash flow (includes capital; CSV)
- \GET /api/reports/accounting-summary\ - combined P&L, cash flow, and balance snapshot (CSV)
- \GET /api/reports/receivables\ - outstanding customer dues (CSV)
- \GET /api/reports/payables\ - outstanding supplier dues (CSV)
- \GET /api/reports/ledger\ - derived cash ledger / transaction register (CSV)
- \GET /api/reports/payment-methods\ - payment method breakdown (CSV)

### System
- \GET /api/health\ - API health status

Planned next: more UI polish/tests, charting/date-range dashboard refinements, and purchase/order safety hardening.

## Design Notes

- **Mobile-first UI**: the app is designed primarily for phone use, with touch-friendly controls and a bottom navigation on small screens.
- Desktop layout uses a sidebar and scales up cleanly.
- Monetary values will be stored as integer paise (INR) in business modules (per project rules).

## Documentation

- `AGENTS.md` - working rules and product/engineering constraints
- `PLAN.md` - phased development roadmap
- `HANDOFF.md` - current implementation state and next steps
- `CHANGELOG.md` - chronological change history

## Cloudflare Tunnel (dev)

The Vite dev server proxies /api to the backend, so you can expose one tunnel for the frontend.

1. Start backend: cd server && pnpm run dev
2. Start frontend: cd client && pnpm run dev
3. In another terminal: cloudflared tunnel --url http://localhost:5173

Open the generated https://*.trycloudflare.com URL on your phone.

## Deploy on Render

Deploy as **two services**: a backend Web Service and a frontend Static Site.

### 1) Backend (Web Service)
- **Root Directory:** server
- **Build Command:** pnpm install
- **Start Command:** pnpm start
- **Environment Variables:**
  - NODE_ENV=production
  - MONGODB_URI=<your MongoDB Atlas URI>
  - JWT_SECRET=<long random secret>
  - JWT_EXPIRES_IN=7d
  - CLIENT_URL=https://<your-frontend>.onrender.com
  - OWNER_1_NAME=...
  - OWNER_1_EMAIL=...
  - OWNER_1_PASSWORD=... (min 8 chars)
  - OWNER_2_NAME=...
  - OWNER_2_EMAIL=...
  - OWNER_2_PASSWORD=... (min 8 chars)

> Do not set PORT manually on Render (Render provides it).

### 2) Frontend (Static Site)
- **Root Directory:** client
- **Build Command:** pnpm install && pnpm run build
- **Publish Directory:** dist
- **Environment Variable:**
  - VITE_API_URL=https://<your-backend>.onrender.com/api

After changing frontend env vars, rebuild the static site.

### 3) SPA rewrite (fix refresh 404)
In the frontend Static Site on Render, add a Redirect/Rewrite rule:
- **Source:** /*
- **Destination:** /index.html
- **Action:** Rewrite

This prevents "Not Found" when refreshing routes like /inventory.

### 4) MongoDB Atlas
Render uses dynamic outbound IPs. In Atlas **Network Access**, allow  .0.0.0/0 (or configure appropriate access) so the Render backend can connect.
