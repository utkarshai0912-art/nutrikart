# NutriKart — Full-Stack Nutrition E-Commerce, AI Assistant & CRM Platform

Built for NutriKart (`https://www.nutrikart.co.in/`) by Zentar Digital.

## Key Modules
- **Storefront (`/`, `/shop`, `/categories`, `/brands`, `/product/:slug`, `/cart`, `/checkout`):** Responsive React + TypeScript + Tailwind CSS storefront with INR pricing, variant selector, zoomable product view, persistent DB cart, coupon codes (`NUTRI10`, `FIT200`), Indian pincode check, COD, and Razorpay test-mode checkout with server-side HMAC-SHA256 verification.
- **Customer Account (`/account`, `/orders`, `/login`, `/signup`):** Secure `scrypt` authentication with `HttpOnly` signed cookies, profile management, Indian address book, wishlist, and order history/cancellation.
- **AI Shopping Assistant:** Floating chat widget backed by `/api/ai/chat` with configurable LLM provider abstraction (`grounded-local`, `openai-compatible`, `gemini`), strict DB-grounded catalog search, medical/prompt-injection safety guardrails, authenticated-only order tracking, and consent-based CRM lead capture.
- **Admin & CRM Dashboard (`/admin`):** 15-section sidebar workspace with server-side RBAC (`super_admin`, `admin`, `crm_staff`, `order_manager`), real DB metrics, product/inventory/order management, CRM pipeline + notes + tasks + CSV export, AI knowledge base, promotions, reviews, CMS, staff provisioning, and audit logs.

## Quick Start
```bash
npm install
npx tsx scripts/generate-assets.ts
npm run db:migrate
npm run db:seed
npm run dev
```

In a separate terminal for Vite HMR during development:
```bash
npm run dev:client
```

For production build + single-port Express server:
```bash
npm run build
npm start
```

See [docs/IMPORT_REPORT.md](docs/IMPORT_REPORT.md), [docs/DATABASE_MIGRATIONS.md](docs/DATABASE_MIGRATIONS.md), [docs/ADMIN_PROVISIONING.md](docs/ADMIN_PROVISIONING.md), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
