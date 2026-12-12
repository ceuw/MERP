
# PLAN.md

# Dial-Up Clothes ERP — Development Roadmap

## Project Goal

Build a minimal, modern MERN-based ERP for Dial-Up Clothes.

The initial release should provide the owners with a centralized platform to manage inventory, purchasing, sales, customers, expenses and basic financial reporting.

Focus on a functional MVP rather than feature quantity.

## Design Priority

- **Mobile-first UI**: the owners will primarily use the ERP on their phones. Design every screen for small touch screens first, then scale up to desktop.
- Use touch-friendly controls, readable typography, and layouts that avoid horizontal scrolling.
- Prefer cards/stacked lists on mobile; use tables only where they remain usable or on larger screens.
- Keep key actions easy to reach with one hand where practical.

---

# PHASE 0 — Repository Inspection and Setup

## Objectives

Understand the existing codebase before making changes.

### Tasks

- [ ] Inspect repository structure.
- [ ] Inspect existing Git branch and remote.
- [ ] Review existing README.md.
- [ ] Review existing HANDOFF.md and CHANGELOG.md.
- [ ] Identify existing frontend and backend setup.
- [ ] Identify existing dependencies.
- [ ] Identify reusable components and utilities.
- [ ] Create missing documentation files.
- [ ] Establish development conventions.
- [ ] Configure environment variables.
- [ ] Verify frontend and backend startup.

### Deliverables

- Working development environment.
- Clear project structure.
- Updated documentation.

---

# PHASE 1 — Foundation and Architecture

## Objectives

Build the application's technical foundation.

### Backend

- [ ] Configure Express server.
- [ ] Connect MongoDB.
- [ ] Configure Mongoose.
- [ ] Create centralized error handling.
- [ ] Configure CORS.
- [ ] Configure environment variables.
- [ ] Create API routing structure.
- [ ] Create authentication middleware.
- [ ] Configure JWT authentication.
- [ ] Configure password hashing.

### Frontend

- [ ] Configure React and Vite.
- [ ] Configure Tailwind CSS.
- [ ] Configure React Router.
- [ ] Configure Axios API client.
- [ ] Create reusable layout components.
- [ ] Create sidebar navigation.
- [ ] Create responsive header.
- [ ] Create reusable buttons, inputs, tables and modals.
- [ ] Implement toast notifications.
- [ ] Implement loading and empty states.

### UI Structure

Sidebar:

- Dashboard
- Inventory
- Purchases
- Suppliers
- Orders
- Customers
- Expenses
- Reports
- Settings

### Deliverables

- Functional application shell.
- Working database connection.
- Reusable UI foundation.
- Protected application routes.

---

# PHASE 2 — Authentication

## Objectives

Secure access to the ERP.

### Tasks

- [ ] Create User model.
- [ ] Implement login API.
- [ ] Implement logout.
- [ ] Implement password hashing.
- [ ] Implement JWT authentication.
- [ ] Implement protected backend routes.
- [ ] Implement frontend authentication state.
- [ ] Create login page.
- [ ] Add initial owner account setup.
- [ ] Add basic profile/settings page.

### Acceptance Criteria

- Authorized users can log in.
- Unauthorized users cannot access private pages.
- Passwords are never stored in plain text.
- Authentication survives page refresh appropriately.
- Secrets are not exposed to the frontend.

---

# PHASE 3 — Dashboard

## Objectives

Create a clear overview of business operations.

### Tasks

- [ ] Create dashboard API.
- [ ] Calculate total sales.
- [ ] Calculate order count.
- [ ] Calculate total active products.
- [ ] Calculate low-stock products.
- [ ] Calculate operating expenses.
- [ ] Calculate gross profit.
- [ ] Calculate net operating profit.
- [ ] Display recent orders.
- [ ] Display recent purchases.
- [ ] Add sales chart.
- [ ] Add date range filtering.

### Acceptance Criteria

- Metrics come from actual database records.
- Dashboard updates after transactions.
- Revenue and profit are clearly distinguished.
- Empty databases display sensible zero states.

---

# PHASE 4 — Inventory Management

## Objectives

Build the core product and stock management system.

### Tasks

- [ ] Create Product model.
- [ ] Define product categories.
- [ ] Implement SKU generation.
- [ ] Implement product creation.
- [ ] Implement product editing.
- [ ] Implement product archiving.
- [ ] Implement product listing.
- [ ] Implement search and filtering.
- [ ] Implement pagination.
- [ ] Add product image support.
- [ ] Add size and color attributes.
- [ ] Add purchase cost and selling price.
- [ ] Add stock quantity.
- [ ] Add low-stock thresholds.
- [ ] Add inventory status indicators.
- [ ] Add inventory valuation calculation.

### Important Business Rules

- Unique thrift items must be supported.
- Products may have stock quantity of one.
- Products may also have quantities greater than one.
- Do not allow negative inventory.
- Archived products must retain historical transaction references.
- Product costs must be preserved for historical sales.

### Acceptance Criteria

- Owners can manage products easily.
- Stock quantities are accurate.
- Product search works.
- Low-stock products are identifiable.
- Inventory valuation is calculated correctly.

---

# PHASE 5 — Suppliers and Purchasing

## Objectives

Track wholesalers and incoming inventory.

### Suppliers

- [ ] Create Supplier model.
- [ ] Create supplier management page.
- [ ] Add supplier details.
- [ ] Add supplier editing.
- [ ] Display supplier purchase history.

### Purchases

- [ ] Create Purchase model.
- [ ] Create purchase management page.
- [ ] Implement purchase creation.
- [ ] Add supplier selection.
- [ ] Add multiple purchase line items.
- [ ] Calculate purchase totals on backend.
- [ ] Track payment status.
- [ ] Track payment methods.
- [ ] Support partial payments.
- [ ] Update inventory after purchase confirmation.
- [ ] Prevent duplicate inventory updates.
- [ ] Preserve purchase history.

### Acceptance Criteria

- Owners can record incoming inventory.
- Inventory updates correctly.
- Supplier balances are accurate.
- Partial payments are supported.
- Purchase transactions cannot accidentally update stock twice.

---

# PHASE 6 — Customers and Sales Orders

## Objectives

Enable reliable retail sales management.

### Customers

- [ ] Create Customer model.
- [ ] Implement customer creation.
- [ ] Implement customer editing.
- [ ] Implement customer listing.
- [ ] Add customer search.
- [ ] Display customer order history.
- [ ] Calculate total customer spending.
- [ ] Support guest customers.

### Orders

- [ ] Create Order model.
- [ ] Create order management page.
- [ ] Implement order creation.
- [ ] Add product selection.
- [ ] Add quantity selection.
- [ ] Calculate subtotal.
- [ ] Support discounts.
- [ ] Support shipping charges.
- [ ] Calculate final total on backend.
- [ ] Add customer selection.
- [ ] Add sales channel selection.
- [ ] Add payment status.
- [ ] Add order status.
- [ ] Add payment method.
- [ ] Add order details page.
- [ ] Add order search and filtering.

### Sales Channels

- Instagram
- Direct / Word of Mouth
- Website (future-ready)
- Physical Store (future-ready)
- B2B (future-ready)

### Inventory Rules

- Prevent overselling.
- Define when inventory is deducted.
- Avoid duplicate stock deductions.
- Restore stock when appropriate for cancellations.
- Support approved returns.
- Preserve original sale prices and cost snapshots.

### Acceptance Criteria

- Owners can record and manage sales.
- Stock changes correctly.
- Order totals are accurate.
- Payment balances are accurate.
- Sales history remains available.

---

# PHASE 7 — Expense Management

## Objectives

Track operational business expenses.

### Tasks

- [ ] Create Expense model.
- [ ] Create expense management page.
- [ ] Implement expense creation.
- [ ] Implement expense editing.
- [ ] Implement expense deletion with safeguards.
- [ ] Add expense categories.
- [ ] Add date filtering.
- [ ] Add payment methods.
- [ ] Add optional receipt attachment.
- [ ] Display expense summaries.

### Expense Categories

- Shipping
- Packaging
- Marketing
- Transportation
- Rent
- Utilities
- Miscellaneous

### Acceptance Criteria

- Owners can record business expenses.
- Expenses are categorized.
- Expense totals are accurate.
- Inventory purchases are not double-counted as operating expenses.

---

# PHASE 8 — Basic Financial Reports

## Objectives

Provide a simple but reliable financial overview.

### Tasks

- [ ] Create reporting APIs.
- [ ] Calculate revenue.
- [ ] Calculate cost of goods sold.
- [ ] Calculate gross profit.
- [ ] Calculate operating expenses.
- [ ] Calculate net operating profit.
- [ ] Calculate outstanding customer payments.
- [ ] Calculate outstanding supplier payments.
- [ ] Create sales reports.
- [ ] Create sales channel reports.
- [ ] Create best-selling products report.
- [ ] Create inventory valuation report.
- [ ] Create expense breakdown report.
- [ ] Add date filters.
- [ ] Implement CSV export.

### Financial Definitions

Revenue = Sales excluding cancelled orders and refunded amounts, using a clearly defined return policy.

COGS = Historical cost of products sold, adjusted for approved returns.

Gross Profit = Revenue - COGS.

Net Operating Profit = Gross Profit - Operating Expenses.

Outstanding Receivables = Amount customers still owe.

Outstanding Payables = Amount owed to suppliers.

### Acceptance Criteria

- Financial calculations use backend data.
- Historical costs remain accurate.
- Reports respect date filters.
- Financial totals do not double-count transactions.

---

# PHASE 9 — UI Polish and Quality Assurance

## Objectives

Make the application production-ready for initial business use.

### UI Improvements

- [ ] Review all page layouts.
- [ ] Ensure consistent spacing.
- [ ] Ensure responsive layouts.
- [ ] Improve mobile navigation.
- [ ] Add skeleton loaders.
- [ ] Add empty states.
- [ ] Add error states.
- [ ] Add confirmation dialogs.
- [ ] Improve form validation.
- [ ] Improve table usability.
- [ ] Add pagination where appropriate.
- [ ] Verify accessibility basics.

### Testing

- [ ] Test authentication.
- [ ] Test product CRUD.
- [ ] Test inventory updates.
- [ ] Test purchasing.
- [ ] Test partial supplier payments.
- [ ] Test sales creation.
- [ ] Test partial customer payments.
- [ ] Test cancellations.
- [ ] Test returns.
- [ ] Test expense calculations.
- [ ] Test profit calculations.
- [ ] Test report filtering.
- [ ] Test CSV exports.
- [ ] Test frontend production build.
- [ ] Test backend production startup.

### Critical Edge Cases

- Selling the same unique product twice.
- Selling more stock than available.
- Cancelling an order twice.
- Returning an already returned item.
- Recording a purchase twice.
- Editing a product after it has been sold.
- Partial payment updates.
- Zero-value and invalid transactions.
- Concurrent sales of the same product.

---

# PHASE 10 — Documentation and GitHub

## Objectives

Maintain a clean, documented and synchronized repository.

### README.md

- [ ] Update project description.
- [ ] Document features.
- [ ] Document architecture.
- [ ] Document technology stack.
- [ ] Document installation.
- [ ] Document environment variables.
- [ ] Document development commands.
- [ ] Document API endpoints.
- [ ] Add screenshots when available.

### HANDOFF.md

- [ ] Document completed features.
- [ ] Document current implementation state.
- [ ] Document pending tasks.
- [ ] Document known issues.
- [ ] Document important architectural decisions.
- [ ] Document next recommended steps.

### CHANGELOG.md

- [ ] Document new features.
- [ ] Document improvements.
- [ ] Document fixes.
- [ ] Follow chronological ordering.

### GitHub

- [ ] Inspect remote repository.
- [ ] Commit changes logically.
- [ ] Use descriptive commit messages.
- [ ] Verify no secrets are committed.
- [ ] Push completed changes.
- [ ] Verify remote branch is synchronized.

---

# FINAL MVP ACCEPTANCE CRITERIA

The first usable version is complete when:

- [ ] Owners can authenticate.
- [ ] Dashboard displays real business metrics.
- [ ] Products can be created and managed.
- [ ] Inventory quantities are accurate.
- [ ] Supplier information can be maintained.
- [ ] Purchases can be recorded.
- [ ] Purchases update inventory correctly.
- [ ] Customers can be managed.
- [ ] Sales orders can be recorded.
- [ ] Orders update inventory correctly.
- [ ] Partial payments are supported.
- [ ] Expenses can be recorded.
- [ ] Basic profit calculations work.
- [ ] Financial reports are available.
- [ ] CSV exports work.
- [ ] Application is responsive.
- [ ] Critical workflows are tested.
- [ ] Documentation is updated.
- [ ] Changes are committed and pushed to GitHub.

---

# DEVELOPMENT PRIORITIES

Build in this order:

1. Foundation and Authentication
2. Inventory
3. Suppliers and Purchasing
4. Customers and Sales
5. Dashboard
6. Expenses
7. Financial Reports
8. UI Polish and Testing
9. Documentation and GitHub

Do not attempt to build every module simultaneously.

Complete and verify each phase before moving to the next.

Keep the application runnable throughout development.

# Final Instruction

Build a reliable ERP for a real small business.

Prioritize data accuracy, inventory integrity, financial correctness and ease of use over unnecessary features.

When a feature is not essential to the current business model, defer it rather than introducing unnecessary complexity.

Always update README.md, HANDOFF.md and CHANGELOG.md, commit your work and push to GitHub.
