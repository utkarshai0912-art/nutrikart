# NutriKart Testing Report

## 1. Automated Integration & Security Suite (`npm test`)
Executed via `vitest run` against an isolated in-memory SQLite instance with full schema migrations and verified seed catalog (`tests/api.test.ts`):

- **Test File:** `tests/api.test.ts` — **7 / 7 passed (1.84s)**
  1. **Customer Signup & Role Isolation:** Verifies `/api/auth/signup` always assigns the `customer` role only and rejects duplicate emails with `409`.
  2. **Authentication:** Verifies `/api/auth/login` rejects invalid credentials (`401`) and issues signed session tokens for verified accounts.
  3. **Catalog Search, Filters & Details:** Verifies storefront sections (8 categories, best sellers), search + INR price ceiling filtering (`?q=creatine&maxPrice=1200`), and variant-level product detail retrieval.
  4. **Cart & Coupon Calculation:** Verifies server-side DB cart persistence, quantity updates, and coupon validation (`NUTRI10`).
  5. **Pincode, Razorpay HMAC Verification & Order Isolation:** Verifies Indian pincode validation (`282010` valid, `000123` rejected), Razorpay order creation (`pending`), rejection of forged HMAC signatures (`400`), valid HMAC verification confirming order (`paid` / `confirmed`), and cross-customer order read isolation (`403 Forbidden`).
  6. **AI Shopping Assistant:** Verifies budget-grounded product retrieval (`under ₹2,000`), medical diagnosis refusal/physician referral, prompt-injection blocking, unauthenticated order tracking block, authenticated owner tracking, and consent-enforced CRM lead capture.
  7. **RBAC, Product CRUD & CRM CRUD:** Verifies customers receive `403` on `/api/admin/*`, `crm_staff` can read CRM leads and export CSV while receiving `403` on Product CRUD and lead deletion, and `super_admin` can create/update/delete products.

## 2. Production Build & Static Typecheck (`npm run build`)
- `vite build`: **1,650 modules transformed** into `dist/` (`index.html`, CSS, and JS bundle) with 0 errors.
- `tsc --noEmit`: Passed with 0 TypeScript errors across frontend, backend, scripts, and tests.

## 3. Manual / Responsive Verification Scope
- Tailwind responsive grid layouts (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`, mobile drawer navbar, mobile filter collapse, mobile admin sidebar toggle, and viewport-constrained AI chat widget `w-[calc(100vw-2rem)] sm:w-[410px]`) are implemented for `360px` through `1440px` viewports.
- Note: Headless browser pixel-rendering E2E screenshots (Playwright) were not executed in this run; only API integration, database migration/seeding, TypeScript compilation, Vite production bundling, and live HTTP server smoke checks were executed.
