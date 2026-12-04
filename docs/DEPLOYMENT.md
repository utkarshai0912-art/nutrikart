# Deployment & Environment Configuration

## 1. Environment Variables
Copy `.env.example` to `.env` and configure:
- `NODE_ENV=production`
- `PORT=3001`
- `SESSION_SECRET` — **Required in production** (64+ hex characters)
- `PASSWORD_PEPPER` — Random secret string for scrypt password salting
- `APP_URL` / `CLIENT_URL` — Public HTTPS origin for CORS and CSRF origin enforcement
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — Razorpay test or live keys (never expose `RAZORPAY_KEY_SECRET` to frontend)
- `AI_PROVIDER` (`grounded-local` | `openai-compatible` | `gemini` | `anthropic`), `AI_MODEL`, `AI_API_KEY`

## 2. Build & Start
```bash
npm install
npm run db:migrate
npm run db:seed
npm run build
npm start
```

## 3. Production Security Checklist
- Terminate TLS/HTTPS at reverse proxy (Nginx / Cloudflare / Caddy).
- Set `NODE_ENV=production` so session cookies enforce `Secure` and stack traces are suppressed.
- Apply `supabase/migrations/0001_initial_schema.sql` if deploying against Supabase PostgreSQL.
- Provision your Super Admin via `npm run provision:admin`.
