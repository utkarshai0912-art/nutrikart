# NutriKart Source Website Data Import Report

## 1. Source Inspection & Access Constraints
- **Target Source URL:** `https://www.nutrikart.co.in/`
- **Direct Automated Scraping Result:** Blocked by Cloudflare managed JavaScript challenge (`HTTP 403`, `/cdn-cgi/challenge-platform/h/g/orchestrate/chl_page/v1`) on both `/` and `/robots.txt`.
- **Policy Compliance:** Per security and prompt rules ("Do not bypass authentication, CAPTCHA, anti-bot protection, or access restrictions"), the Cloudflare challenge was **not** bypassed.
- **Permitted Fallback Used:** Publicly indexed data from `nutrikart.co.in` and `nutrikartretail.com` via search indexing, stored in the intermediate JSON file `data/import/nutrikart_public_catalog.json` and imported idempotently via `scripts/import-catalog.ts`.

## 2. Verified Business Identity & Policies Imported
- **Business Name:** NutriKart
- **Registered Address:** 3/153/32/98 b Satya Nagar Colony, Rui Ki Mandi, Shahganj, Agra, Uttar Pradesh – 282010, India
- **Support Channels:** `support@nutrikart.co.in`, `business@nutrikart.co.in`, WhatsApp `+91-9084321009`
- **Support Hours:** Monday to Saturday, 10:00 AM – 7:00 PM IST
- **Shipping:** India only, 1–3 working days dispatch, tracking via email/WhatsApp, COD on eligible pin codes
- **Returns & Refunds:** 48-hour delivery window for damaged/leaking/wrong/expired/tampered sealed items with mandatory unboxing video & photos; 5–7 working days prepaid refund, 7–10 working days COD refund
- **Compliance:** Authorized distributor sourcing; FSSAI compliance; dietary supplement disclaimer (18+ buyers, not intended to diagnose/treat/cure/prevent disease)

## 3. Catalog Data Imported & Verification Status
- **Categories (8):** Whey Protein, Mass Gainer, Pre-Workout, Creatine, Amino Acids, Vitamins & Wellness, Oats & Muesli, Recovery & Performance
- **Brands (11):** MuscleBlaze, Optimum Nutrition, MuscleTech, Dymatize, Pintola, Wellcore, Labrada, AS-IT-IS, One Science Nutrition, Bigmuscles Nutrition, Pure Nutrition
- **Products (17) & Variants (20):** Imported with `external_id` deduplication, normalized slugs, INR pricing in paise, and explicit `verification_status`:
  - `verified_public_listing`: Exact MRP and sale prices matched public indexed listings.
  - `partial_unverified_specs`: Starting prices verified from public index; full per-serving nutrition facts panels and ingredient lists are set to `null` (never fabricated) pending direct merchant CSV/Shopify export.

## 4. Re-running or Reviewing Imports
- Intermediate file: `data/import/nutrikart_public_catalog.json`
- CLI importer: `npm run db:import`
- Output audit log: `data/import/nutrikart_import_log.json`
- Admin UI/API import endpoint: `POST /api/admin/import-catalog`
