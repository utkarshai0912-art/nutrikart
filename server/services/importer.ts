import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getDb } from '../db/sqlite.js';

export interface CatalogImportPayload {
  import_metadata?: Record<string, unknown>;
  business?: Record<string, unknown>;
  policies?: Record<string, unknown>;
  categories: Array<{
    slug: string;
    name: string;
    description?: string;
    goal_tag?: string;
    image_url?: string;
    sort_order?: number;
  }>;
  brands: Array<{
    slug: string;
    name: string;
    origin_country?: string;
    description?: string;
    logo_url?: string;
    is_featured?: boolean;
  }>;
  products: Array<{
    external_id: string;
    slug: string;
    name: string;
    brand_slug: string;
    category_slug: string;
    short_description: string;
    description: string;
    ingredients?: string | null;
    nutrition_facts?: Record<string, unknown> | null;
    goal_tags?: string[];
    is_best_seller?: boolean;
    is_new_arrival?: boolean;
    is_featured?: boolean;
    verification_status?: 'verified_public_listing' | 'partial_unverified_specs' | 'admin_manual';
    source_url?: string;
    image_url: string;
    variants: Array<{
      sku: string;
      title: string;
      size_label: string;
      flavor?: string | null;
      mrp_inr: number;
      sale_price_inr: number;
      weight_grams?: number | null;
      stock_quantity: number;
      is_default?: boolean;
    }>;
  }>;
}

export interface ImportReport {
  startedAt: string;
  finishedAt: string;
  categoriesUpserted: number;
  brandsUpserted: number;
  productsCreated: number;
  productsUpdated: number;
  variantsUpserted: number;
  warnings: string[];
  errors: string[];
}

export function normalizeSlug(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function runCatalogImport(
  payload: CatalogImportPayload,
  actorId: string | null = null
): ImportReport {
  const db = getDb();
  const startedAt = new Date().toISOString();
  const warnings: string[] = [];
  const errors: string[] = [];

  let categoriesUpserted = 0;
  let brandsUpserted = 0;
  let productsCreated = 0;
  let productsUpdated = 0;
  let variantsUpserted = 0;

  db.exec('BEGIN');
  try {
    const categoryIdBySlug = new Map<string, string>();
    for (const cat of payload.categories) {
      const slug = normalizeSlug(cat.slug);
      const existing = db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug) as
        | { id: string }
        | undefined;
      const id = existing?.id || crypto.randomUUID();
      if (existing) {
        db.prepare(
          `UPDATE categories SET name = ?, description = ?, goal_tag = ?, image_url = ?, sort_order = ?, updated_at = datetime('now')
           WHERE id = ?`
        ).run(
          cat.name.trim(),
          cat.description ?? null,
          cat.goal_tag ?? null,
          cat.image_url ?? null,
          cat.sort_order ?? 0,
          id
        );
      } else {
        db.prepare(
          `INSERT INTO categories (id, slug, name, description, goal_tag, image_url, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(
          id,
          slug,
          cat.name.trim(),
          cat.description ?? null,
          cat.goal_tag ?? null,
          cat.image_url ?? null,
          cat.sort_order ?? 0
        );
      }
      categoryIdBySlug.set(slug, id);
      categoriesUpserted += 1;
    }

    const brandIdBySlug = new Map<string, string>();
    for (const brand of payload.brands) {
      const slug = normalizeSlug(brand.slug);
      const existing = db.prepare('SELECT id FROM brands WHERE slug = ?').get(slug) as
        | { id: string }
        | undefined;
      const id = existing?.id || crypto.randomUUID();
      if (existing) {
        db.prepare(
          `UPDATE brands SET name = ?, origin_country = ?, description = ?, logo_url = ?, is_featured = ?, updated_at = datetime('now')
           WHERE id = ?`
        ).run(
          brand.name.trim(),
          brand.origin_country ?? null,
          brand.description ?? null,
          brand.logo_url ?? null,
          brand.is_featured ? 1 : 0,
          id
        );
      } else {
        db.prepare(
          `INSERT INTO brands (id, slug, name, origin_country, description, logo_url, is_featured)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(
          id,
          slug,
          brand.name.trim(),
          brand.origin_country ?? null,
          brand.description ?? null,
          brand.logo_url ?? null,
          brand.is_featured ? 1 : 0
        );
      }
      brandIdBySlug.set(slug, id);
      brandsUpserted += 1;
    }

    for (const prod of payload.products) {
      const catId = categoryIdBySlug.get(normalizeSlug(prod.category_slug));
      const brandId = brandIdBySlug.get(normalizeSlug(prod.brand_slug));

      if (!catId || !brandId) {
        errors.push(`Skipped product ${prod.external_id}: missing category or brand mapping`);
        continue;
      }

      const existing = db
        .prepare('SELECT id FROM products WHERE external_id = ? OR slug = ?')
        .get(prod.external_id, normalizeSlug(prod.slug)) as { id: string } | undefined;

      const productId = existing?.id || crypto.randomUUID();
      const verification = prod.verification_status || 'verified_public_listing';
      if (verification === 'partial_unverified_specs') {
        warnings.push(`${prod.name}: nutrition facts/ingredients marked unavailable pending label verification`);
      }

      if (existing) {
        db.prepare(
          `UPDATE products SET
            name = ?, brand_id = ?, category_id = ?, short_description = ?, description = ?,
            ingredients = ?, nutrition_facts_json = ?, goal_tags_json = ?,
            is_best_seller = ?, is_new_arrival = ?, is_featured = ?,
            verification_status = ?, source_url = ?, updated_at = datetime('now')
           WHERE id = ?`
        ).run(
          prod.name.trim(),
          brandId,
          catId,
          prod.short_description.trim(),
          prod.description.trim(),
          prod.ingredients ?? null,
          prod.nutrition_facts ? JSON.stringify(prod.nutrition_facts) : null,
          JSON.stringify(prod.goal_tags || []),
          prod.is_best_seller ? 1 : 0,
          prod.is_new_arrival ? 1 : 0,
          prod.is_featured ? 1 : 0,
          verification,
          prod.source_url ?? null,
          productId
        );
        productsUpdated += 1;
      } else {
        db.prepare(
          `INSERT INTO products (
            id, external_id, slug, name, brand_id, category_id, short_description, description,
            ingredients, nutrition_facts_json, goal_tags_json,
            is_best_seller, is_new_arrival, is_featured, verification_status, source_url
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          productId,
          prod.external_id,
          normalizeSlug(prod.slug),
          prod.name.trim(),
          brandId,
          catId,
          prod.short_description.trim(),
          prod.description.trim(),
          prod.ingredients ?? null,
          prod.nutrition_facts ? JSON.stringify(prod.nutrition_facts) : null,
          JSON.stringify(prod.goal_tags || []),
          prod.is_best_seller ? 1 : 0,
          prod.is_new_arrival ? 1 : 0,
          prod.is_featured ? 1 : 0,
          verification,
          prod.source_url ?? null
        );
        productsCreated += 1;
      }

      // Primary image (idempotent)
      const existingImg = db
        .prepare('SELECT id FROM product_images WHERE product_id = ? AND is_primary = 1')
        .get(productId) as { id: string } | undefined;
      if (existingImg) {
        db.prepare('UPDATE product_images SET image_url = ?, alt_text = ? WHERE id = ?').run(
          prod.image_url,
          prod.name,
          existingImg.id
        );
      } else {
        db.prepare(
          `INSERT INTO product_images (id, product_id, image_url, alt_text, sort_order, is_primary)
           VALUES (?, ?, ?, ?, 0, 1)`
        ).run(crypto.randomUUID(), productId, prod.image_url, prod.name);
      }

      // Variants & Inventory
      for (const variant of prod.variants) {
        const mrpPaise = Math.round(variant.mrp_inr * 100);
        const salePaise = Math.min(Math.round(variant.sale_price_inr * 100), mrpPaise);
        const existingVar = db
          .prepare('SELECT id FROM product_variants WHERE sku = ?')
          .get(variant.sku) as { id: string } | undefined;
        const variantId = existingVar?.id || crypto.randomUUID();

        if (existingVar) {
          db.prepare(
            `UPDATE product_variants SET
              product_id = ?, title = ?, size_label = ?, flavor = ?,
              mrp_paise = ?, sale_price_paise = ?, weight_grams = ?, is_default = ?, updated_at = datetime('now')
             WHERE id = ?`
          ).run(
            productId,
            variant.title,
            variant.size_label,
            variant.flavor ?? null,
            mrpPaise,
            salePaise,
            variant.weight_grams ?? null,
            variant.is_default ? 1 : 0,
            variantId
          );
        } else {
          db.prepare(
            `INSERT INTO product_variants (
              id, product_id, sku, title, size_label, flavor, mrp_paise, sale_price_paise, weight_grams, is_default
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            variantId,
            productId,
            variant.sku,
            variant.title,
            variant.size_label,
            variant.flavor ?? null,
            mrpPaise,
            salePaise,
            variant.weight_grams ?? null,
            variant.is_default ? 1 : 0
          );

          db.prepare(
            `INSERT INTO inventory (id, variant_id, stock_quantity, reserved_quantity, low_stock_threshold)
             VALUES (?, ?, ?, 0, 10)`
          ).run(crypto.randomUUID(), variantId, variant.stock_quantity);

          db.prepare(
            `INSERT INTO inventory_movements (id, variant_id, delta, reason, actor_id, notes)
             VALUES (?, ?, ?, 'initial_import', ?, 'Imported from public catalog JSON')`
          ).run(crypto.randomUUID(), variantId, variant.stock_quantity, actorId);
        }
        variantsUpserted += 1;
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const report: ImportReport = {
    startedAt,
    finishedAt: new Date().toISOString(),
    categoriesUpserted,
    brandsUpserted,
    productsCreated,
    productsUpdated,
    variantsUpserted,
    warnings,
    errors,
  };

  const logPath = path.resolve(process.cwd(), 'data/import/nutrikart_import_log.json');
  try {
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.writeFileSync(logPath, JSON.stringify(report, null, 2));
  } catch {
    // non-fatal during in-memory tests
  }

  return report;
}
