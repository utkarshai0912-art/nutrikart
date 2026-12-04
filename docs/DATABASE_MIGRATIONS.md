# Database Architecture & Migrations Guide

NutriKart uses a 31-table relational schema supporting e-commerce, inventory ledger movements, CRM leads/notes/tasks/activities, AI assistant logs & knowledge base, CMS settings, and RBAC audit logs.

## 1. Local SQLite Runtime (Zero External Dependencies)
- **Migration File:** `server/db/migrations/001_init.sql`
- **Migration Runner:** `npm run db:migrate` (executes `scripts/migrate.ts`)
- **Features:** Foreign keys (`PRAGMA foreign_keys = ON`), WAL journaling, check constraints on prices/stock/roles/stages, unique indexes, and version tracking in `schema_migrations`.

## 2. Production Supabase PostgreSQL Migration
- **Migration File:** `supabase/migrations/0001_initial_schema.sql`
- **Includes:**
  - All 31 relational tables with `UUID` primary keys, `TIMESTAMPTZ`, `JSONB`, `CHECK` constraints, and indexes.
  - `public.has_role(target_user_id UUID, allowed_roles TEXT[])` security-definer helper.
  - Row Level Security (`ENABLE ROW LEVEL SECURITY`) policies isolating customer orders/addresses/carts/wishlists to `auth.uid() = user_id` and restricting CRM, inventory, and audit logs to authorized staff roles.

### Applying to Supabase
```bash
supabase db push
# or via psql:
psql "$DATABASE_URL" -f supabase/migrations/0001_initial_schema.sql
```
