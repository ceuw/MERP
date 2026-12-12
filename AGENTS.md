
# AGENTS.md

# Dial-Up Clothes — ERP System

## 1. Project Overview

Build a modern, minimalistic ERP (Enterprise Resource Planning) web application for **Dial-Up Clothes**, a small thrift and curated fashion retail business.

The application must be practical, lightweight, maintainable, and easy to use. Avoid unnecessary enterprise-level complexity.

### Business Information

- Business Name: Dial-Up Clothes
- Owners: Sidhartha Sutradhar & Prithis Banik
- Business Structure: Partnership
- Business Model: B2C E-commerce
- Future Expansion: Brick-and-Click Retail and B2B Wholesale
- Location: Bongaigaon, Assam, India
- Industry: Thrift, Vintage and Curated Fashion
- Products: Vintage, Y2K, second-hand and curated fashion items
- Procurement: Purchase inventory from wholesalers and resell to retail customers.
- Marketing Channels: Instagram and Word of Mouth.

## 2. Primary Objective

Create a centralized business management system that allows the owners to manage:

1. Products and inventory.
2. Purchases and suppliers.
3. Sales and customers.
4. Expenses.
5. Basic business finances.
6. Business performance and reports.

The ERP should initially serve the internal business operations of Dial-Up Clothes.

Do not build a customer-facing e-commerce storefront in this phase.

## 3. Technology Stack

Use the MERN stack:

### Frontend
- React.js
- Vite
- Tailwind CSS
- React Router
- Axios
- Lucide React icons
- Recharts for charts where needed.

### Backend
- Node.js
- Express.js
- REST API architecture.
- JWT authentication.
- bcrypt for password hashing.

### Database
- MongoDB
- Mongoose ODM.

### Development
- Git and GitHub.
- Environment variables using dotenv.
- ESLint and Prettier where appropriate.

Use JavaScript consistently unless the existing repository already establishes TypeScript conventions.

## 4. Design Philosophy

The ERP should look like a modern SaaS dashboard.

**Primary design target: mobile phones.** The owners will mostly use this ERP on their phones, so every screen must be designed mobile-first and feel natural on small touch screens. Desktop should still work well, but mobile usability is the priority.

Design characteristics:

- Mobile-first layout and interactions.
- Minimalistic and clean.
- Modern typography.
- Excellent whitespace.
- Neutral color palette.
- Consistent spacing and sizing.
- Subtle borders and shadows.
- Rounded corners used moderately.
- Responsive layout that scales up to tablet/desktop.
- Clear navigation optimized for thumb use (bottom nav or easy-to-reach controls where appropriate).
- Fast and intuitive interactions.
- Touch-friendly tap targets (minimum ~44px).
- Avoid dense tables on small screens; prefer cards/lists on mobile with table views for larger screens where helpful.

Suggested visual direction:

- Background: Off-white / light grey.
- Primary: Black / charcoal.
- Accent: Muted orange or warm beige.
- Cards: White.
- Typography: Inter or a similar modern sans-serif.

Avoid:
- Excessive gradients.
- Unnecessary animations.
- Overcrowded dashboards.
- Excessive colors.
- Unnecessary decorative elements.
- Complicated navigation.

The UI should feel like a polished modern business application, not an outdated accounting program.

## 5. Core Modules

### 5.1 Authentication

- Login and logout.
- Secure password hashing.
- JWT-based authentication.
- Protected dashboard routes.
- Role-ready architecture.

Initially, support the two business owners as authorized users.

Do not implement complicated enterprise RBAC.

### 5.2 Dashboard

Create an overview of business operations.

Display:

- Total sales.
- Number of orders.
- Total products.
- Low-stock products.
- Total expenses.
- Estimated gross profit.
- Recent orders.
- Recent purchases.
- Sales overview chart.

Allow filtering by date range where practical.

Financial metrics must be calculated from actual records, not hardcoded values.

Clearly distinguish revenue, gross profit and net profit.

### 5.3 Inventory Management

This is one of the most important modules.

Features:

- Add products.
- Edit products.
- Delete/archive products.
- Product images.
- Product name.
- SKU.
- Category.
- Description.
- Size.
- Color.
- Purchase cost.
- Selling price.
- Current stock quantity.
- Low-stock threshold.
- Product status.
- Date added.

Suggested categories:

- Tops
- Shirts
- T-Shirts
- Bottoms
- Jeans
- Jackets
- Outerwear
- Accessories
- Others

Important business consideration:

Many thrift products are unique, one-off pieces.

Support individual product records and one-off inventory without forcing every product into a conventional bulk-stock model.

Allow stock quantities greater than one when applicable.

Inventory should automatically update after sales and purchase transactions.

Prevent selling more stock than is available.

### 5.4 Purchase Management

Track inventory acquired from wholesalers and suppliers.

Features:

- Create purchase records.
- Supplier information.
- Purchase date.
- Products purchased.
- Quantities.
- Unit purchase cost.
- Total purchase amount.
- Payment status.
- Payment method.
- Purchase notes.

Purchase records should update inventory appropriately.

Support partial payments and unpaid purchases.

Avoid double-counting purchase expenses in profit calculations.

### 5.5 Supplier Management

Maintain a basic supplier directory.

Fields:

- Supplier name.
- Contact person.
- Phone number.
- Address.
- Notes.
- Purchase history.

No complicated supplier CRM is needed.

### 5.6 Sales and Orders

Manage retail sales and internal order records.

Features:

- Create sales orders.
- Select products.
- Automatically calculate totals.
- Apply discounts.
- Shipping charges.
- Customer information.
- Payment status.
- Payment method.
- Order status.
- Order date.
- Order notes.

Sales channels:

- Instagram
- Direct / Word of Mouth
- Website (future)
- Physical Store (future)
- B2B (future)

Order statuses:

- Pending
- Confirmed
- Processing
- Shipped
- Delivered
- Cancelled
- Returned

Payment statuses:

- Unpaid
- Partially Paid
- Paid
- Refunded

Prevent duplicate inventory deductions when an order changes status.

Define a consistent inventory reservation/deduction policy.

Cancelled orders and approved returns must restore stock appropriately.

### 5.7 Customer Management

Basic customer directory.

Fields:

- Customer name.
- Phone number.
- Email (optional).
- Address (optional).
- Total orders.
- Total spending.
- Customer notes.

Automatically associate customers with their sales records.

Allow guest sales without requiring customer registration.

### 5.8 Expense Management

Track everyday business expenses.

Fields:

- Expense title.
- Category.
- Amount.
- Date.
- Payment method.
- Description.
- Optional receipt attachment.

Suggested categories:

- Shipping
- Packaging
- Marketing
- Transportation
- Rent
- Utilities
- Miscellaneous

Do not automatically classify inventory purchases as operating expenses.

### 5.9 Basic Finance and Reports

Provide a simple financial overview.

Track:

- Total revenue.
- Cost of goods sold (COGS).
- Gross profit.
- Operating expenses.
- Net operating profit.
- Outstanding customer payments.
- Outstanding supplier payments.

Use consistent financial accounting logic.

Gross Profit = Revenue - Cost of Goods Sold

Net Operating Profit = Gross Profit - Operating Expenses

For sales, preserve the cost basis of products at the time of sale.

Do not calculate historical profits using the current product purchase price.

Provide basic reports:

- Sales by date.
- Sales by channel.
- Best-selling products.
- Inventory valuation.
- Expenses by category.
- Profit overview.

Allow CSV export for important reports.

## 6. Future-Proofing

The architecture should allow future additions without major rewrites.

Potential future modules:

- Public e-commerce storefront.
- Website order synchronization.
- Physical retail/POS.
- B2B wholesale pricing.
- Multiple sales channels.
- Barcode support.
- Advanced analytics.

Do not implement these features now.

Keep sales channels, pricing and inventory logic extensible.

## 7. Database Design

Use clean, normalized-enough MongoDB schemas.

Suggested collections:

- users
- products
- suppliers
- purchases
- customers
- orders
- expenses

Additional collections can be introduced only when justified.

Important:

- Use ObjectId references where appropriate.
- Add timestamps to business records.
- Add appropriate indexes.
- Validate data using Mongoose schemas.
- Use consistent naming conventions.
- Store monetary amounts as integer paise rather than floating-point rupees.
- Store currency as INR (₹).
- Preserve historical transaction data.

For product-level sales, preserve the cost snapshot at the time of sale.

For purchase and order operations involving multiple documents, use MongoDB transactions where supported.

## 8. Security and Validation

- Never expose passwords.
- Hash passwords using bcrypt.
- Protect private API routes.
- Validate request payloads.
- Sanitize user input.
- Use environment variables for secrets.
- Configure CORS appropriately.
- Add centralized error handling.
- Avoid exposing internal stack traces in production.
- Ensure users cannot access unauthorized business records.

## 9. API Architecture

Use RESTful endpoints.

Suggested structure:

/api/auth
/api/dashboard
/api/products
/api/suppliers
/api/purchases
/api/customers
/api/orders
/api/expenses
/api/reports

Keep controllers, routes, models and middleware separated.

Use consistent API response structures.

## 10. Code Quality

- Write modular, reusable code.
- Avoid unnecessarily complicated abstractions.
- Keep components reasonably small.
- Use reusable form components.
- Implement proper loading and error states.
- Implement empty states.
- Add confirmation dialogs for destructive actions.
- Avoid duplicated business logic.
- Keep calculations on the backend authoritative.
- Never trust frontend-submitted totals.
- Add tests for critical inventory and financial operations.

## 11. Documentation Requirements

Always maintain these files:

### README.md
Include:
- Project overview.
- Technology stack.
- Features.
- Installation instructions.
- Environment configuration.
- Development commands.
- API overview.

### HANDOFF.md
Include:
- Current implementation status.
- Completed modules.
- Pending modules.
- Known bugs.
- Architecture decisions.
- Important implementation notes.
- Next recommended development steps.

Update it whenever a development session ends or work is handed off.

### CHANGELOG.md
Maintain a chronological record of:
- Features added.
- Improvements.
- Bug fixes.
- Breaking changes.

Follow a simple Keep a Changelog-style format.

## 12. GitHub Requirements

The code must be maintained in GitHub.

- Inspect the existing Git repository before making changes.
- Never overwrite existing project history.
- Work on the existing branch unless instructed otherwise.
- Commit changes in logical units.
- Use meaningful commit messages.
- Push completed work to the configured GitHub remote.
- Never commit .env files, credentials, API keys or secrets.
- Ensure README.md, HANDOFF.md and CHANGELOG.md are included in relevant commits.
- Verify the push succeeded before claiming completion.

Do not force-push unless explicitly authorized.

## 13. Agent Working Rules

Before implementing:

1. Inspect the existing repository.
2. Understand the current architecture.
3. Check existing documentation.
4. Identify reusable code.
5. Create an implementation plan.
6. Avoid replacing working functionality unnecessarily.

During implementation:

1. Work incrementally.
2. Keep the application runnable.
3. Test important functionality.
4. Fix discovered regressions.
5. Update documentation alongside implementation.

After implementation:

1. Run available tests.
2. Check frontend production build.
3. Check backend startup.
4. Verify critical workflows.
5. Update README.md.
6. Update HANDOFF.md.
7. Update CHANGELOG.md.
8. Commit changes.
9. Push to GitHub.
10. Report what was completed and what remains.

## 14. Scope Control

This is a small-business ERP.

Prioritize usability, reliability and simplicity.

Do not build:
- Enterprise accounting systems.
- Complex HR or payroll.
- Multi-warehouse management.
- Complicated approval workflows.
- Advanced tax automation.
- Microservices.
- Unnecessary integrations.
- Artificially complex abstractions.

When uncertain, choose the simplest maintainable solution that solves the actual business problem.

The end result should be a reliable, modern ERP that two business owners can comfortably use every day.
