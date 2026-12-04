# Admin & Staff Provisioning Guide

NutriKart **never** exposes a public admin signup route and **never** embeds hardcoded admin passwords in application source code.

## Provisioning the First Super Admin (CLI)
Run the dedicated provisioning script with environment variables:

```bash
PROVISION_ADMIN_EMAIL=admin@nutrikart.co.in \
PROVISION_ADMIN_NAME="NutriKart Super Admin" \
PROVISION_ADMIN_PASSWORD="use-a-unique-16-char-passphrase" \
PROVISION_ROLE=super_admin \
npm run provision:admin
```

## Supported Staff Roles
- `super_admin` — Full system access, staff role management, audit logs
- `admin` — Storefront, products, inventory, orders, CRM, AI config, CMS, settings
- `crm_staff` — Customer profiles, CRM leads, notes, tasks, CSV export
- `order_manager` — Orders, fulfillment status, shipment tracking, refunds, read-only inventory
- `customer` — Default role assigned by `/api/auth/signup` (own profile, cart, wishlist, and orders only)

Once a `super_admin` is signed in, additional staff (`admin`, `crm_staff`, `order_manager`) can be provisioned from `/admin` → **Staff / Users** or `POST /api/admin/staff`.
