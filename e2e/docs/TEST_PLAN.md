# E2E & Integration Test Plan — IDURAR ERP/CRM

Living test plan tracking Playwright TypeScript coverage across all core modules.

| TC ID | Module | Type (Functional/Integration) | Scenario Description | API Endpoint Verified | Status |
|---|---|---|---|---|---|
| TC-AUTH-01 | Authentication | Integration | Admin logs in with valid credentials and session is persisted to `e2e/.auth/user.json` | `POST /api/login` | Automated ✅ |
| TC-AUTH-02 | Authentication | Functional | Unauthenticated deep link to `/customer` redirects gracefully to `/login` | `N/A (Client Router)` | Automated ✅ |
| TC-CUST-01 | Customers | Integration | Customers table loads seeded records and supports searching by customer name | `GET /api/client/list` | Automated ✅ |
| TC-CUST-02 | Customers | Integration | Create and soft-delete a customer via the CRUD drawer/modal with backend verification | `POST /api/client/create`, `GET /api/client/read/:id`, `DELETE /api/client/delete/:id` | Automated ✅ |
| TC-CUST-03 | Customers | Integration | Sort Customers table by Name column ascending/descending and verify API sort params | `GET /api/client/list?sortBy=name` | Automated ✅ |
| TC-C360-01 | Customer 360° | Integration | Click customer name link in table to open `/customer/read/:id` and verify KPI summary & dossier | `GET /api/client/read/:id` | Automated ✅ |
| TC-C360-02 | Customer 360° | Integration | Switch between Invoices, Payments, and Statement of Account tabs and verify ledger summary | `GET /api/client/read/:id` | Automated ✅ |
| TC-INV-01 | Invoices | Integration | Invoices list loads and opens invoice creation form | `GET /api/invoice/list` | Automated ✅ |
| TC-INV-02 | Invoices | Integration | Open an invoice detail view (`/invoice/read/:id`) and verify line items and client details | `POST /api/invoice/create`, `GET /api/invoice/read/:id`, `DELETE /api/invoice/delete/:id` | Automated ✅ |
| TC-PAY-01 | Payments | Integration | Payments list loads and verifies backend response | `GET /api/payment/list` | Automated ✅ |
| TC-NAV-01 | Navigation & Settings | Integration | Navigate via sidebar to Settings and About pages without runtime errors | `GET /api/setting/listAll` | Automated ✅ |
