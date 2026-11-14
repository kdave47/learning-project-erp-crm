# Customer 360° Detail View & Statement of Account — Implementation Plan

**Status:** Implemented in branch `feat/customer-360-view`. Verified against MongoDB 7 and Vite production build.  
**Date:** 2026-11-14  
**Branch:** `feat/customer-360-view`  
**Classification:** Major feature extension — transforms the Customer module from a basic contact CRUD table into a true CRM relationship & billing hub. Tracked in Jira Epic [ENG-8](https://krunaldave88.atlassian.net/browse/ENG-8).

---

## 1. Executive Summary & Goal

### The Problem
Currently, the **Customer** section (`/customer`) is only a flat Ant Design table with edit and delete popups. When an operator needs to answer routine business questions—such as:
- *"How much has this customer spent with us lifetime?"*
- *"Do they have any overdue invoices right now?"*
- *"Can you send me a statement of all my transactions and remaining balance?"*

The operator must leave the Customer page, manually search the Invoice table, calculate totals by hand, search the Payment table, and stitch together the customer's financial state.

### The Goal
Build a dedicated **Customer 360° Profile & Statement of Account** view at `/customer/read/:id`.  
Clicking a customer anywhere in the app (table row or actions menu) navigates to their profile, featuring:
1. **Financial Pulse Metrics (KPIs):** Lifetime Billed, Lifetime Paid, Net Outstanding Balance, and Overdue count/amount.
2. **Customer Information Dossier:** Complete contact details, country with flag emoji, and account status.
3. **Tabbed Relationship History:**
   - **Invoices Tab:** All customer invoices with status tags, totals, balance due, and direct links to view or download PDFs.
   - **Payments Tab:** All payments made by this customer with amounts, dates, and receipt links.
   - **Statement of Account Tab:** Chronological running-balance ledger (Invoices as debits, Payments as credits, and net balance).
4. **Quick Operational Actions:** "New Invoice for this Customer", "Record Payment", and "Print/Export Statement".

---

## 2. Agreed Requirements & Architecture Decisions

| Decision | Choice | Rationale |
|---|---|---|
| **API Architecture** | Override `clientController.read` (`GET /api/client/read/:id`) | Follows Core Architecture Principle ① from `AGENTS.md`. No changes required to `appApi.js` route minting. Returns the client plus aggregated invoices, payments, and financial summary in a single network round-trip. |
| **Backwards Compatibility** | Spread client properties at root of `result` | Any existing caller expecting `result.name`, `result.email`, etc., continues working unchanged while new consumers access `result.financialSummary`, `result.invoices`, `result.payments`. |
| **Financial Calculations** | Backend-calculated using `currency.js` | Adheres strictly to the project rule: *"Money never uses floats"*. Prevents floating-point rounding errors (`0.1 + 0.2 !== 0.3`) across distributed line items and payments. |
| **Soft Delete Respect** | Filter `{ removed: false }` across Client, Invoice, and Payment | Ensures soft-deleted invoices or voided payments never pollute the client's balance or transaction history. |
| **Routing** | New route: `/customer/read/:id` | Matches the existing patterns for `/invoice/read/:id` and `/payment/read/:id` in `frontend/src/router/routes.jsx`. |
| **Table Integration** | Clickable customer name + "Customer Profile" menu item | Makes the profile discoverable without disrupting the existing edit/delete side-panel workflow. |
| **Printable Statement** | Clean CSS `@media print` layout | Reuses browser-native print-to-PDF capabilities without introducing heavy server-side PDF templates for multi-page account statements. |

---

## 3. Current State — What Already Exists

### Backend Plumbing
- `routes/appRoutes/appApi.js:10`: Auto-mints `router.route('/${entity}/read/:id').get(catchErrors(controller['read']))`.
- `controllers/appControllers/clientController/`: Overrides `summary`, but currently falls back to generic `createCRUDController.read`, which only executes `Client.findOne({ _id: id, removed: false })`.
- `models/appModels/Invoice.js`: Has `client: { type: ObjectId, ref: 'Client' }`, `total`, `credit`, `paymentStatus`, `isOverdue`, `date`, `expiredDate`, and `removed`.
- `models/appModels/Payment.js`: Has `client: { type: ObjectId, ref: 'Client' }`, `invoice: { type: ObjectId, ref: 'Invoice' }`, `amount`, `date`, and `removed`.

### Frontend Plumbing
- `frontend/src/router/routes.jsx`: Has `/customer`, but lacks `/customer/read/:id`.
- `frontend/src/pages/Customer/index.jsx`: Renders generic `<CrudModule>`, which only opens a minimal side panel (`ReadItem`) showing text inputs.
- `frontend/src/components/DataTable/DataTable.jsx`: Renders table columns and row action dropdowns.

---

## 4. Engineering Tickets & Implementation Spec

All work items are tracked under Epic **[ENG-8](https://krunaldave88.atlassian.net/browse/ENG-8)** in Jira:

```
ENG-8 (Epic: Customer 360° Detail View & Statement of Account)
   │
   ├──> ENG-9 (Backend: Customer 360 Aggregation Controller & Verification)
   │       │
   │       ├──> ENG-10 (Frontend: Customer 360 View Page & Submodules)
   │       │       │
   │       │       ├──> ENG-11 (Frontend: Navigation & Seamless Table Linking)
   │       │       │       │
   │       │       │       └──> ENG-12 (Statement of Account Chronological Ledger & Print View)
```

---

### ENG-9: Backend — Customer 360 Aggregation Controller & Verification

**Files to create / modify:**
- Create: `backend/src/controllers/appControllers/clientController/read.js`
- Modify: `backend/src/controllers/appControllers/clientController/index.js`
- Create: `backend/scripts/check-customer-profile.mjs`

#### Implementation Details:
1. `backend/src/controllers/appControllers/clientController/read.js`:
   - Fetch target client by `_id` where `removed: false`. Return 404 if not found.
   - Concurrently fetch:
     - `Invoice.find({ client: id, removed: false }).sort({ date: -1 })`
     - `Payment.find({ client: id, removed: false }).sort({ date: -1 }).populate('invoice', 'number year')`
   - Calculate financial summary with `currency.js` via `helpers/currency.js` (or inline currency utility):
     ```js
     let totalBilled = currency(0);
     let totalPaid = currency(0);
     let totalOverdue = currency(0);
     let overdueCount = 0;

     invoices.forEach((inv) => {
       totalBilled = totalBilled.add(inv.total || 0);
       if (inv.isOverdue || (inv.paymentStatus !== 'paid' && new Date(inv.expiredDate) < new Date())) {
         const remaining = currency(inv.total || 0).subtract(inv.credit || 0);
         totalOverdue = totalOverdue.add(remaining);
         overdueCount++;
       }
     });

     payments.forEach((pay) => {
       totalPaid = totalPaid.add(pay.amount || 0);
     });

     const totalOutstanding = totalBilled.subtract(totalPaid).value;
     ```
   - Return standard envelope:
     ```json
     {
       "success": true,
       "result": {
         "_id": "...",
         "name": "...",
         "email": "...",
         "phone": "...",
         "address": "...",
         "country": "...",
         "enabled": true,
         "created": "...",
         "financialSummary": {
           "totalBilled": 12500,
           "totalPaid": 10000,
           "totalOutstanding": 2500,
           "totalOverdue": 1200,
           "overdueCount": 1
         },
         "invoices": [ ... ],
         "payments": [ ... ]
       },
       "message": "Successfully found client profile"
     }
     ```
2. Wire `read.js` into `clientController/index.js`:
   ```js
   const read = require('./read');
   methods.read = read;
   ```
3. Create automated assertion script `backend/scripts/check-customer-profile.mjs` to test:
   - Correct aggregation of multiple invoices and payments.
   - Calculation precision.
   - Exclusion of soft-deleted records (`removed: true`).

---

### ENG-10: Frontend — Customer 360 View Page & Submodules

**Files to create / modify:**
- Create: `frontend/src/pages/Customer/CustomerRead.jsx`
- Create: `frontend/src/modules/CustomerModule/CustomerProfileModule/index.jsx`
- Create: `frontend/src/modules/CustomerModule/CustomerProfileModule/components/CustomerSummaryCards.jsx`
- Create: `frontend/src/modules/CustomerModule/CustomerProfileModule/components/CustomerInvoicesTable.jsx`
- Create: `frontend/src/modules/CustomerModule/CustomerProfileModule/components/CustomerPaymentsTable.jsx`
- Modify: `frontend/src/router/routes.jsx`

#### Implementation Details:
1. Register route `/customer/read/:id` in `routes.jsx` using `lazy()` load.
2. `CustomerRead.jsx` handles data fetching via `request.read({ entity: 'client', id })`.
3. UI Architecture using Ant Design 5 components:
   - **Page Header:** Customer Name, Country flag tag, Active/Disabled status tag, and action buttons.
   - **KPI Cards Row:**
     - 4 `<Card>` widgets with Ant Design icons:
       - **Total Invoiced** (Blue / FileTextOutlined)
       - **Total Paid** (Green / CheckCircleOutlined)
       - **Outstanding Balance** (Orange/Red / DollarOutlined)
       - **Overdue Invoices** (Red / AlertOutlined)
   - **Two-Column / Tab Layout:**
     - Left Column (span 7): **Contact Info Dossier** (Email with `mailto:`, Phone with `tel:`, Address, Date registered, Assigned manager).
     - Right Column (span 17): **Ant Design `<Tabs>`**:
       - **Tab 1 — Invoices:** Table displaying Number, Date, Due Date, Total, Balance, Status (colored Tags: green for `paid`, red for `overdue`, orange for `unpaid`), Action column with "View Invoice" button linking to `/invoice/read/:id`.
       - **Tab 2 — Payments:** Table displaying Receipt Number, Date, Amount, Reference, Associated Invoice, Action column linking to `/payment/read/:id`.

---

### ENG-11: Frontend — Navigation & Seamless Table Linking

**Files to modify:**
- Modify: `frontend/src/utils/dataStructure.jsx`
- Modify: `frontend/src/components/DataTable/DataTable.jsx`

#### Implementation Details:
1. In `frontend/src/utils/dataStructure.jsx`:
   - For `entity === 'client'`, render the customer `name` as a clickable link/button that navigates to `/customer/read/${record._id}`.
2. In `frontend/src/components/DataTable/DataTable.jsx`:
   - Add a row action item in the dropdown menu:
     ```jsx
     {
       label: translate('Customer 360 Profile'),
       key: 'customerProfile',
       icon: <UserOutlined />,
     }
     ```
   - When clicked, navigates to `/customer/read/:id`.
3. On the Customer 360 Profile page:
   - Quick action button: **"+ New Invoice"** → navigates to `/invoice/create` with customer pre-selected or URL parameter `?client=:id`.
   - Quick action button: **"Edit Details"** → triggers edit modal or navigates back with edit drawer open.

---

### ENG-12: Statement of Account Chronological Ledger & Verification

**Files to create / modify:**
- Create: `frontend/src/modules/CustomerModule/CustomerProfileModule/components/CustomerStatementLedger.jsx`
- Modify: `AGENTS.md` (Update project status and session log)

#### Implementation Details:
1. `CustomerStatementLedger.jsx`:
   - Merges invoices and payments into a single chronological timeline sorted by `date ASC`.
   - Calculates a running balance:
     - Starting Balance = 0.
     - For each Invoice: `Running Balance += invoice.total` (Debit / Charge).
     - For each Payment: `Running Balance -= payment.amount` (Credit / Paid).
   - Renders a clean ledger table:
     - Date | Description / Reference | Charges (Billed) | Credits (Paid) | Running Balance.
   - Includes a **"Print Statement"** button that invokes `window.print()` with a print stylesheet hiding sidebars/navigation and styling a crisp statement header with business info and customer details.
2. Update `AGENTS.md` with:
   - Addition of `customer360FeaturePlan.md` under Section 6 ("In flight / planned").
   - Session log update under Section 9.

---

## 5. Blast Radius & Impact Analysis

| Component | Area | Risk Level | Impact & Safety Rationale |
|---|---|---|---|
| **`clientController.read`** | Backend API | **Zero** | No existing frontend view called `GET /api/client/read/:id` (Customer table uses `list` and reads row objects directly from Redux table state). The new `read.js` keeps all original client fields at top-level. |
| **Invoice & Payment queries** | Backend MongoDB | **Low** | Read-only queries filtered by `client: id, removed: false`. Indexes exist on `client` reference fields. |
| **Existing Customer Table** | Frontend UI | **Low** | Only enhances the `name` column to be clickable and adds a dropdown action. Table sorting, pagination, and deletion remain untouched. |
| **Routes** | Frontend Router | **Zero** | Dedicated route `/customer/read/:id` does not conflict with any existing route. |

---

## 6. Test Plan & Verification Matrix

Verification will combine an automated backend test script with manual browser testing:

### Automated Backend Check (`backend/scripts/check-customer-profile.mjs`)
1. Seed a test client in the database with:
   - Invoice 1: $1000 (Paid via $1000 Payment 1)
   - Invoice 2: $500 (Unpaid, overdue)
   - Invoice 3: $300 (Soft-deleted `removed: true`)
2. Call `clientController.read` logic directly:
   - Assert `financialSummary.totalBilled === 1500` (excludes Invoice 3).
   - Assert `financialSummary.totalPaid === 1000`.
   - Assert `financialSummary.totalOutstanding === 500`.
   - Assert `financialSummary.overdueCount === 1`.
   - Assert `invoices.length === 2` and `payments.length === 1`.

### Manual Browser Checks
1. Navigate to http://localhost:3000/customer.
2. Click on a customer name → browser transitions to `/customer/read/:id`.
3. Verify KPI cards show formatted currency amounts matching the customer's invoices and payments.
4. Click the **Invoices tab** → verify all invoices for this customer appear; click "View Invoice" to verify it opens `/invoice/read/:id`.
5. Click the **Payments tab** → verify receipts display.
6. Click the **Statement tab** → verify the running balance correctly tracks charges minus payments.
7. Click "Print Statement" → verify print preview formats cleanly.

---

## 7. Out of Scope (Deliberately Excluded)

To maintain focus and avoid scope creep:
- Automated email sending of statements (handled in the subsequent Email/Payment Link feature).
- Multi-currency conversions for clients billed in different currencies (uses the app default currency).
- Editing invoice line items directly from inside the customer view (users click through to the existing Invoice Edit view).

---

## 8. Rollback Strategy

- Complete rollback: `git revert` of the commits on `feat/customer-360-view` cleanly removes the route, page, and controller override.
- Partial rollback: Removing the route from `routes.jsx` immediately disables the page without needing database changes.

---

## 9. Open Questions for Review

1. **Quick Action "New Invoice":** Should clicking "+ New Invoice" from the Customer 360 page automatically pre-select this customer on the invoice creation form? (Recommended: Yes, via query param `?client=:id` or pre-populated form state).
2. **Statement Date Filter:** Should the Statement of Account tab include an optional Date Range filter (e.g. "Last 30 Days", "This Year", "All Time")? (Recommended: Start with "All Time" in v1, add Ant Design `RangePicker` if desired).

