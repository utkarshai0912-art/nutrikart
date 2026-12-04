import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getDb, runMigrations, closeDb } from '../server/db/sqlite.js';
import { runCatalogImport, type CatalogImportPayload } from '../server/services/importer.js';

export function seedDatabase(options?: { skipClose?: boolean }): void {
  runMigrations();
  const db = getDb();

  const catalogPath = path.resolve(process.cwd(), 'data/import/nutrikart_public_catalog.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as CatalogImportPayload;
  runCatalogImport(catalog);

  // Seed store settings (announcement bar, store info, shipping/tax config, CMS, AI config)
  const settings: Array<{ key: string; value: unknown }> = [
    {
      key: 'announcement_bar',
      value: {
        enabled: true,
        text: '100% Genuine Products Sourced from Authorized Distributors · Dispatched in 1–3 Working Days Across India',
        linkText: 'Shop Catalog',
        linkHref: '/shop',
      },
    },
    {
      key: 'store_info',
      value: catalog.business,
    },
    {
      key: 'policies',
      value: catalog.policies,
    },
    {
      key: 'shipping_tax',
      value: {
        freeShippingThresholdPaise: 149900,
        standardShippingPaise: 7900,
        expressShippingPaise: 14900,
        codFeePaise: 4900,
        gstIncludedInPrice: true,
        gstRatePercent: 18,
      },
    },
    {
      key: 'ai_config',
      value: {
        enabled: true,
        provider: process.env.AI_PROVIDER || 'grounded-local',
        model: process.env.AI_MODEL || 'nutrikart-grounded-v1',
        toneNote: 'Direct, factual, grounded strictly in NutriKart database records.',
      },
    },
    {
      key: 'cms_home',
      value: {
        heroEyebrow: 'AUTHORIZED INDIAN & IMPORTED NUTRITION',
        heroTitle: 'Sports Nutrition Built on Verified Sourcing.',
        heroSubtitle:
          'Genuine whey proteins, micronised creatine, gainers, and daily wellness staples sourced from authorized brand distributors with FSSAI-compliant labeling.',
        heroPrimaryCta: 'Shop Supplements',
        heroSecondaryCta: 'Explore Categories',
        promoBannerTitle: 'Ask the NutriKart AI Shopping Assistant',
        promoBannerBody:
          'Compare formulas, filter by budget in INR, check live stock, or track your order after signing in.',
      },
    },
  ];

  const upsertSetting = db.prepare(
    `INSERT INTO store_settings (key, value_json, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')`
  );
  for (const s of settings) {
    upsertSetting.run(s.key, JSON.stringify(s.value));
  }

  // Seed AI Knowledge Base from verified NutriKart policies
  const kbItems = [
    {
      topic: 'Shipping Policy',
      category: 'shipping',
      content:
        'NutriKart ships across India only (no international shipping). Orders are dispatched within 1 to 3 working days with tracking shared via email or WhatsApp. Cash on Delivery is available on eligible pin codes and may require phone/OTP verification.',
    },
    {
      topic: 'Returns & Refunds Policy',
      category: 'returns',
      content:
        'Return or replacement requests must be raised within 48 hours of delivery for damaged, leaking, wrong, expired, or tampered items. Products must remain unused and sealed, and an unboxing video plus product photos are mandatory. Prepaid refunds take 5–7 working days; COD refunds take 7–10 working days via bank transfer or UPI.',
    },
    {
      topic: 'Product Authenticity & FSSAI Compliance',
      category: 'authenticity',
      content:
        'NutriKart stocks sealed Indian and imported nutraceutical products sourced from authorized brand distributors and complying with FSSAI guidelines.',
    },
    {
      topic: 'Customer Support Contact',
      category: 'faq',
      content:
        'Customer support is available Monday to Saturday, 10:00 AM – 7:00 PM IST at support@nutrikart.co.in or WhatsApp +91-9084321009. Address: 3/153/32/98 b Satya Nagar Colony, Rui Ki Mandi, Shahganj, Agra, UP – 282010.',
    },
    {
      topic: 'Health & Supplement Disclaimer',
      category: 'policy',
      content:
        'Products sold are dietary supplements, not medicines, and are not intended to diagnose, treat, cure, or prevent any disease. Consult a physician before use if you have a medical condition. Customers must be 18+ to purchase.',
    },
  ];

  const upsertKb = db.prepare(
    `INSERT INTO ai_knowledge_base (id, topic, category, content, is_active)
     VALUES (?, ?, ?, ?, 1)
     ON CONFLICT(topic) DO UPDATE SET category = excluded.category, content = excluded.content, updated_at = datetime('now')`
  );
  for (const item of kbItems) {
    upsertKb.run(crypto.randomUUID(), item.topic, item.category, item.content);
  }

  // Seed an active discount coupon for testing & storefront checkout
  db.prepare(
    `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_paise, max_discount_paise, is_active)
     VALUES (?, 'NUTRI10', '10% off orders above ₹1,500 (up to ₹500)', 'percentage', 10, 150000, 50000, 1)
     ON CONFLICT(code) DO NOTHING`
  ).run(crypto.randomUUID());

  db.prepare(
    `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_paise, max_discount_paise, is_active)
     VALUES (?, 'FIT200', 'Flat ₹200 off orders above ₹2,000', 'flat_paise', 20000, 200000, NULL, 1)
     ON CONFLICT(code) DO NOTHING`
  ).run(crypto.randomUUID());

  if (!options?.skipClose) {
    closeDb();
  }
}

const isMain = process.argv[1]?.endsWith('seed-db.ts');
if (isMain) {
  seedDatabase();
  console.log('Database seeded with verified NutriKart catalog, policies, coupons, and AI knowledge base.');
}
