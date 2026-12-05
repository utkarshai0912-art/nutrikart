import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/sqlite.js';
import { hashPassword, requireRoles, type AppRole } from '../middleware/auth.js';
import { paramStr, sanitizePlainText, validateBody } from '../middleware/validate.js';
import { writeAuditLog } from '../services/audit.js';
import { normalizeSlug, runCatalogImport, type CatalogImportPayload } from '../services/importer.js';
import {
  deleteInSupabase,
  detectImageMimeFromMagicBytes,
  getSupabaseStatus,
  mirrorSync,
  saveAndMirrorUploadedImage,
  syncAllAdminTablesToSupabase,
  syncRowByKey,
} from '../services/supabaseSync.js';

export const adminRouter = Router();

const ALL_STAFF: AppRole[] = ['super_admin', 'admin', 'crm_staff', 'order_manager'];
const STORE_MANAGERS: AppRole[] = ['super_admin', 'admin'];
const ORDER_MANAGERS: AppRole[] = ['super_admin', 'admin', 'order_manager'];
const CRM_MANAGERS: AppRole[] = ['super_admin', 'admin', 'crm_staff'];

// 0. Supabase Status, Full Sync & Media Upload
adminRouter.get('/supabase/status', requireRoles(...ALL_STAFF), (_req, res) => {
  res.json(getSupabaseStatus());
});

adminRouter.post('/supabase/sync-all', requireRoles(...STORE_MANAGERS), async (_req, res) => {
  const report = await syncAllAdminTablesToSupabase();
  res.json(report);
});

adminRouter.post(
  '/uploads/product-image',
  requireRoles(...STORE_MANAGERS),
  validateBody(
    z.object({
      filename: z.string().min(1).max(160),
      mimeType: z.string().min(1).max(60),
      dataBase64: z.string().min(16).max(7_500_000),
    })
  ),
  async (req, res) => {
    const rawB64 = req.body.dataBase64.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '');
    const buf = Buffer.from(rawB64, 'base64');
    if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be non-empty and under 5 MB.' });
      return;
    }
    const detected = detectImageMimeFromMagicBytes(buf);
    if (!detected) {
      res.status(400).json({ error: 'Only valid PNG, JPEG, or WebP image files are accepted.' });
      return;
    }
    const saved = await saveAndMirrorUploadedImage({
      baseName: req.body.filename,
      buffer: buf,
      detectedMime: detected,
    });
    res.status(201).json(saved);
  }
);

// 1. Overview & Analytics (all metrics calculated from real DB records)
adminRouter.get('/overview', requireRoles(...ALL_STAFF), (_req, res) => {
  const db = getDb();

  const revRow = db
    .prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled','refunded') THEN total_paise ELSE 0 END), 0) AS total_revenue_paise,
        COUNT(*) AS total_orders,
        SUM(CASE WHEN order_status IN ('pending','confirmed','packed') THEN 1 ELSE 0 END) AS pending_orders
       FROM orders`
    )
    .get() as { total_revenue_paise: number; total_orders: number; pending_orders: number };

  const prodCount = (
    db.prepare('SELECT COUNT(*) AS cnt FROM products').get() as { cnt: number }
  ).cnt;
  const custCount = (
    db.prepare('SELECT COUNT(*) AS cnt FROM customers').get() as { cnt: number }
  ).cnt;
  const repeatCustCount = (
    db.prepare('SELECT COUNT(*) AS cnt FROM customers WHERE total_orders > 1').get() as {
      cnt: number;
    }
  ).cnt;

  const lowStockProducts = db
    .prepare(
      `SELECT pv.id AS variant_id, pv.sku, pv.title AS variant_title, p.name AS product_name,
              i.stock_quantity, i.reserved_quantity, i.low_stock_threshold
       FROM inventory i
       JOIN product_variants pv ON pv.id = i.variant_id
       JOIN products p ON p.id = pv.product_id
       WHERE (i.stock_quantity - i.reserved_quantity) <= i.low_stock_threshold
       ORDER BY (i.stock_quantity - i.reserved_quantity) ASC
       LIMIT 10`
    )
    .all();

  const recentOrders = db
    .prepare(
      `SELECT id, order_number, customer_name, customer_email, total_paise, payment_status, order_status, created_at
       FROM orders ORDER BY created_at DESC LIMIT 8`
    )
    .all();

  const topSellingProducts = db
    .prepare(
      `SELECT oi.product_id, oi.product_name, SUM(oi.quantity) AS units_sold, SUM(oi.line_total_paise) AS revenue_paise
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.order_status NOT IN ('cancelled','refunded')
       GROUP BY oi.product_id, oi.product_name
       ORDER BY units_sold DESC
       LIMIT 5`
    )
    .all();

  const salesByDay = db
    .prepare(
      `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS orders, COALESCE(SUM(total_paise), 0) AS revenue_paise
       FROM orders
       WHERE order_status NOT IN ('cancelled','refunded')
       GROUP BY substr(created_at, 1, 10)
       ORDER BY day ASC
       LIMIT 14`
    )
    .all();

  const customerGrowthByDay = db
    .prepare(
      `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS new_customers
       FROM customers
       GROUP BY substr(created_at, 1, 10)
       ORDER BY day ASC
       LIMIT 14`
    )
    .all();

  const crmRow = db
    .prepare(
      `SELECT
        COUNT(*) AS total_leads,
        SUM(CASE WHEN stage = 'new' THEN 1 ELSE 0 END) AS new_leads,
        SUM(CASE WHEN stage = 'converted' THEN 1 ELSE 0 END) AS converted_leads
       FROM crm_leads`
    )
    .get() as { total_leads: number; new_leads: number; converted_leads: number };

  const conversionRate =
    crmRow.total_leads > 0
      ? Number(((crmRow.converted_leads / crmRow.total_leads) * 100).toFixed(1))
      : 0;

  res.json({
    metrics: {
      totalRevenuePaise: revRow.total_revenue_paise,
      totalOrders: revRow.total_orders,
      pendingOrders: revRow.pending_orders || 0,
      totalProducts: prodCount,
      totalCustomers: custCount,
      repeatCustomers: repeatCustCount,
      lowStockCount: lowStockProducts.length,
      crm: {
        totalLeads: crmRow.total_leads,
        newLeads: crmRow.new_leads || 0,
        convertedLeads: crmRow.converted_leads || 0,
        conversionRate,
      },
    },
    lowStockProducts,
    recentOrders,
    topSellingProducts,
    salesByDay,
    customerGrowthByDay,
  });
});

// 2. Products CRUD
adminRouter.get('/products', requireRoles(...STORE_MANAGERS), (_req, res) => {
  const db = getDb();
  const products = db
    .prepare(
      `SELECT p.*, b.name AS brand_name, c.name AS category_name,
              pv.id AS default_variant_id, pv.sku, pv.size_label, pv.mrp_paise, pv.sale_price_paise,
              COALESCE(i.stock_quantity, 0) AS stock_quantity,
              COALESCE(pi.image_url, '/images/real/prod-whey-mb.webp') AS image_url
       FROM products p
       JOIN brands b ON b.id = p.brand_id
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN product_variants pv ON pv.product_id = p.id AND pv.is_default = 1
       LEFT JOIN inventory i ON i.variant_id = pv.id
       LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
       ORDER BY p.created_at DESC`
    )
    .all();
  res.json({ products });
});

const createProductSchema = z.object({
  name: z.string().min(2).max(160),
  slug: z.string().min(2).max(160).optional(),
  brandId: z.string().min(1),
  categoryId: z.string().min(1),
  shortDescription: z.string().min(5).max(300),
  description: z.string().min(5).max(4000),
  ingredients: z.string().max(2000).nullable().optional(),
  goalTags: z.array(z.string()).default([]),
  imageUrl: z.string().min(1).default('/images/real/prod-whey-mb.webp'),
  isPublished: z.boolean().default(true),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(true),
  variant: z.object({
    sku: z.string().min(2).max(60),
    title: z.string().min(2).max(100),
    sizeLabel: z.string().min(1).max(40),
    flavor: z.string().max(60).nullable().optional(),
    mrpInr: z.number().positive(),
    salePriceInr: z.number().positive(),
    stockQuantity: z.number().int().min(0),
  }),
});

adminRouter.post(
  '/products',
  requireRoles(...STORE_MANAGERS),
  validateBody(createProductSchema),
  (req, res) => {
    const db = getDb();
    const productId = crypto.randomUUID();
    const variantId = crypto.randomUUID();
    const slug = normalizeSlug(req.body.slug || req.body.name);
    const mrpPaise = Math.round(req.body.variant.mrpInr * 100);
    const salePaise = Math.min(mrpPaise, Math.round(req.body.variant.salePriceInr * 100));

    db.exec('BEGIN');
    try {
      db.prepare(
        `INSERT INTO products (
          id, external_id, slug, name, brand_id, category_id, short_description, description,
          ingredients, goal_tags_json, is_published, is_best_seller, is_new_arrival, verification_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'admin_manual')`
      ).run(
        productId,
        `manual-${productId.slice(0, 8)}`,
        slug,
        sanitizePlainText(req.body.name),
        req.body.brandId,
        req.body.categoryId,
        sanitizePlainText(req.body.shortDescription),
        sanitizePlainText(req.body.description),
        req.body.ingredients ? sanitizePlainText(req.body.ingredients) : null,
        JSON.stringify(req.body.goalTags),
        req.body.isPublished ? 1 : 0,
        req.body.isBestSeller ? 1 : 0,
        req.body.isNewArrival ? 1 : 0
      );

      db.prepare(
        `INSERT INTO product_images (id, product_id, image_url, alt_text, sort_order, is_primary)
         VALUES (?, ?, ?, ?, 0, 1)`
      ).run(crypto.randomUUID(), productId, req.body.imageUrl, sanitizePlainText(req.body.name));

      db.prepare(
        `INSERT INTO product_variants (id, product_id, sku, title, size_label, flavor, mrp_paise, sale_price_paise, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
      ).run(
        variantId,
        productId,
        req.body.variant.sku.trim().toUpperCase(),
        sanitizePlainText(req.body.variant.title),
        sanitizePlainText(req.body.variant.sizeLabel),
        req.body.variant.flavor ? sanitizePlainText(req.body.variant.flavor) : null,
        mrpPaise,
        salePaise
      );

      db.prepare(
        `INSERT INTO inventory (id, variant_id, stock_quantity, reserved_quantity, low_stock_threshold)
         VALUES (?, ?, ?, 0, 10)`
      ).run(crypto.randomUUID(), variantId, req.body.variant.stockQuantity);

      db.prepare(
        `INSERT INTO inventory_movements (id, variant_id, delta, reason, actor_id, notes)
         VALUES (?, ?, ?, 'admin_adjustment', ?, 'Initial product creation')`
      ).run(crypto.randomUUID(), variantId, req.body.variant.stockQuantity, req.user!.id);

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    writeAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'product_created',
      entityType: 'products',
      entityId: productId,
      details: { name: req.body.name, sku: req.body.variant.sku },
      ipAddress: req.ip || null,
    });

    mirrorSync(async () => {
      await syncRowByKey('products', 'id', productId);
      await syncRowByKey('product_variants', 'id', variantId);
      await syncRowByKey('product_images', 'product_id', productId);
      await syncRowByKey('inventory', 'variant_id', variantId);
    });

    res.status(201).json({ id: productId, slug, variantId });
  }
);

adminRouter.patch(
  '/products/:id',
  requireRoles(...STORE_MANAGERS),
  validateBody(
    z.object({
      name: z.string().min(2).max(160).optional(),
      brandId: z.string().min(1).optional(),
      categoryId: z.string().min(1).optional(),
      shortDescription: z.string().min(5).max(300).optional(),
      description: z.string().min(5).max(4000).optional(),
      imageUrl: z.string().min(1).max(500).optional(),
      isPublished: z.boolean().optional(),
      isBestSeller: z.boolean().optional(),
      isNewArrival: z.boolean().optional(),
      salePriceInr: z.number().positive().optional(),
      mrpInr: z.number().positive().optional(),
      stockQuantity: z.number().int().min(0).optional(),
    })
  ),
  (req, res) => {
    const db = getDb();
    const productId = paramStr(req.params.id);
    const existing = db.prepare('SELECT id, name FROM products WHERE id = ?').get(productId) as
      | { id: string; name: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    let updatedVariantId: string | null = null;
    db.exec('BEGIN');
    try {
      if (req.body.name !== undefined) {
        db.prepare(`UPDATE products SET name = ?, updated_at = datetime('now') WHERE id = ?`).run(
          sanitizePlainText(req.body.name),
          productId
        );
      }
      if (req.body.brandId !== undefined) {
        db.prepare(`UPDATE products SET brand_id = ?, updated_at = datetime('now') WHERE id = ?`).run(
          req.body.brandId,
          productId
        );
      }
      if (req.body.categoryId !== undefined) {
        db.prepare(`UPDATE products SET category_id = ?, updated_at = datetime('now') WHERE id = ?`).run(
          req.body.categoryId,
          productId
        );
      }
      if (req.body.shortDescription !== undefined) {
        db.prepare(
          `UPDATE products SET short_description = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(sanitizePlainText(req.body.shortDescription), productId);
      }
      if (req.body.description !== undefined) {
        db.prepare(
          `UPDATE products SET description = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(sanitizePlainText(req.body.description), productId);
      }
      if (req.body.isPublished !== undefined) {
        db.prepare(
          `UPDATE products SET is_published = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(req.body.isPublished ? 1 : 0, productId);
      }
      if (req.body.isBestSeller !== undefined) {
        db.prepare(
          `UPDATE products SET is_best_seller = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(req.body.isBestSeller ? 1 : 0, productId);
      }
      if (req.body.isNewArrival !== undefined) {
        db.prepare(
          `UPDATE products SET is_new_arrival = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(req.body.isNewArrival ? 1 : 0, productId);
      }
      if (req.body.imageUrl !== undefined) {
        const primaryImg = db
          .prepare('SELECT id FROM product_images WHERE product_id = ? AND is_primary = 1')
          .get(productId) as { id: string } | undefined;
        if (primaryImg) {
          db.prepare('UPDATE product_images SET image_url = ? WHERE id = ?').run(
            req.body.imageUrl,
            primaryImg.id
          );
        } else {
          db.prepare(
            `INSERT INTO product_images (id, product_id, image_url, alt_text, sort_order, is_primary)
             VALUES (?, ?, ?, ?, 0, 1)`
          ).run(crypto.randomUUID(), productId, req.body.imageUrl, sanitizePlainText(req.body.name || existing.name));
        }
      }

      const defVar = db
        .prepare('SELECT id, mrp_paise, sale_price_paise FROM product_variants WHERE product_id = ? AND is_default = 1')
        .get(productId) as
        | { id: string; mrp_paise: number; sale_price_paise: number }
        | undefined;
      if (defVar) {
        updatedVariantId = defVar.id;
        if (req.body.salePriceInr !== undefined || req.body.mrpInr !== undefined) {
          const nextMrp =
            req.body.mrpInr !== undefined ? Math.round(req.body.mrpInr * 100) : defVar.mrp_paise;
          const nextSale =
            req.body.salePriceInr !== undefined
              ? Math.min(nextMrp, Math.round(req.body.salePriceInr * 100))
              : Math.min(nextMrp, defVar.sale_price_paise);
          db.prepare(
            `UPDATE product_variants SET mrp_paise = ?, sale_price_paise = ?, updated_at = datetime('now') WHERE id = ?`
          ).run(nextMrp, nextSale, defVar.id);
        }
        if (req.body.stockQuantity !== undefined) {
          db.prepare(
            `UPDATE inventory SET stock_quantity = ?, updated_at = datetime('now') WHERE variant_id = ?`
          ).run(req.body.stockQuantity, defVar.id);
        }
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    writeAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'product_updated',
      entityType: 'products',
      entityId: productId,
      details: req.body,
      ipAddress: req.ip || null,
    });

    mirrorSync(async () => {
      await syncRowByKey('products', 'id', productId);
      await syncRowByKey('product_images', 'product_id', productId);
      if (updatedVariantId) {
        await syncRowByKey('product_variants', 'id', updatedVariantId);
        await syncRowByKey('inventory', 'variant_id', updatedVariantId);
      }
    });

    res.json({ ok: true });
  }
);

adminRouter.delete('/products/:id', requireRoles(...STORE_MANAGERS), (req, res) => {
  const db = getDb();
  const productId = paramStr(req.params.id);
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(productId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  writeAuditLog({
    actorId: req.user!.id,
    actorEmail: req.user!.email,
    action: 'product_deleted',
    entityType: 'products',
    entityId: productId,
    ipAddress: req.ip || null,
  });
  mirrorSync(() => deleteInSupabase('products', 'id', productId));
  res.json({ ok: true });
});

// 3. Categories & Brands
adminRouter.get('/categories', requireRoles(...STORE_MANAGERS), (_req, res) => {
  const db = getDb();
  res.json({ categories: db.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all() });
});

adminRouter.post(
  '/categories',
  requireRoles(...STORE_MANAGERS),
  validateBody(
    z.object({
      name: z.string().min(2).max(80),
      description: z.string().max(300).optional(),
      goalTag: z.string().max(80).optional(),
    })
  ),
  (req, res) => {
    const db = getDb();
    const id = crypto.randomUUID();
    const slug = normalizeSlug(req.body.name);
    db.prepare(
      `INSERT INTO categories (id, slug, name, description, goal_tag, image_url)
       VALUES (?, ?, ?, ?, ?, '/images/real/cat-whey.webp')`
    ).run(
      id,
      slug,
      sanitizePlainText(req.body.name),
      req.body.description ? sanitizePlainText(req.body.description) : null,
      req.body.goalTag ? sanitizePlainText(req.body.goalTag) : null
    );
    mirrorSync(() => syncRowByKey('categories', 'id', id));
    res.status(201).json({ id, slug });
  }
);

adminRouter.get('/brands', requireRoles(...STORE_MANAGERS), (_req, res) => {
  const db = getDb();
  res.json({ brands: db.prepare('SELECT * FROM brands ORDER BY name ASC').all() });
});

adminRouter.post(
  '/brands',
  requireRoles(...STORE_MANAGERS),
  validateBody(
    z.object({
      name: z.string().min(2).max(80),
      originCountry: z.string().max(60).optional(),
      description: z.string().max(300).optional(),
      logoUrl: z.string().max(500).optional(),
      isFeatured: z.boolean().default(false),
    })
  ),
  (req, res) => {
    const db = getDb();
    const id = crypto.randomUUID();
    const slug = normalizeSlug(req.body.name);
    db.prepare(
      `INSERT INTO brands (id, slug, name, origin_country, description, logo_url, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      sanitizePlainText(req.body.name),
      req.body.originCountry ? sanitizePlainText(req.body.originCountry) : null,
      req.body.description ? sanitizePlainText(req.body.description) : null,
      req.body.logoUrl || null,
      req.body.isFeatured ? 1 : 0
    );
    mirrorSync(() => syncRowByKey('brands', 'id', id));
    res.status(201).json({ id, slug });
  }
);

adminRouter.patch(
  '/brands/:id',
  requireRoles(...STORE_MANAGERS),
  validateBody(
    z.object({
      name: z.string().min(2).max(80).optional(),
      originCountry: z.string().max(60).optional(),
      description: z.string().max(300).optional(),
      logoUrl: z.string().max(500).optional(),
      isFeatured: z.boolean().optional(),
    })
  ),
  (req, res) => {
    const db = getDb();
    const id = paramStr(req.params.id);
    const existing = db.prepare('SELECT id FROM brands WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Brand not found' });
      return;
    }
    db.prepare(
      `UPDATE brands
       SET name = COALESCE(?, name),
           origin_country = COALESCE(?, origin_country),
           description = COALESCE(?, description),
           logo_url = COALESCE(?, logo_url),
           is_featured = COALESCE(?, is_featured),
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      req.body.name ? sanitizePlainText(req.body.name) : null,
      req.body.originCountry ? sanitizePlainText(req.body.originCountry) : null,
      req.body.description ? sanitizePlainText(req.body.description) : null,
      req.body.logoUrl ?? null,
      req.body.isFeatured !== undefined ? (req.body.isFeatured ? 1 : 0) : null,
      id
    );
    mirrorSync(() => syncRowByKey('brands', 'id', id));
    res.json({ ok: true });
  }
);

// 4. Inventory management
adminRouter.get('/inventory', requireRoles(...ORDER_MANAGERS), (_req, res) => {
  const db = getDb();
  const items = db
    .prepare(
      `SELECT pv.id AS variant_id, pv.sku, pv.title AS variant_title, p.name AS product_name,
              i.stock_quantity, i.reserved_quantity, i.low_stock_threshold, i.updated_at
       FROM inventory i
       JOIN product_variants pv ON pv.id = i.variant_id
       JOIN products p ON p.id = pv.product_id
       ORDER BY (i.stock_quantity - i.reserved_quantity) ASC`
    )
    .all();

  const movements = db
    .prepare(
      `SELECT im.*, pv.sku, p.name AS product_name
       FROM inventory_movements im
       JOIN product_variants pv ON pv.id = im.variant_id
       JOIN products p ON p.id = pv.product_id
       ORDER BY im.created_at DESC
       LIMIT 30`
    )
    .all();

  res.json({ items, movements });
});

adminRouter.post(
  '/inventory/:variantId/adjust',
  requireRoles(...STORE_MANAGERS),
  validateBody(
    z.object({
      delta: z.number().int().min(-5000).max(5000),
      notes: z.string().min(2).max(200),
    })
  ),
  (req, res) => {
    const db = getDb();
    const variantId = paramStr(req.params.variantId);
    const inv = db
      .prepare('SELECT stock_quantity FROM inventory WHERE variant_id = ?')
      .get(variantId) as { stock_quantity: number } | undefined;
    if (!inv) {
      res.status(404).json({ error: 'Inventory record not found' });
      return;
    }

    const nextStock = Math.max(0, inv.stock_quantity + req.body.delta);
    db.exec('BEGIN');
    try {
      db.prepare(
        `UPDATE inventory SET stock_quantity = ?, updated_at = datetime('now') WHERE variant_id = ?`
      ).run(nextStock, variantId);
      db.prepare(
        `INSERT INTO inventory_movements (id, variant_id, delta, reason, actor_id, notes)
         VALUES (?, ?, ?, 'admin_adjustment', ?, ?)`
      ).run(
        crypto.randomUUID(),
        variantId,
        req.body.delta,
        req.user!.id,
        sanitizePlainText(req.body.notes)
      );
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    writeAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'inventory_adjusted',
      entityType: 'inventory',
      entityId: variantId,
      details: { delta: req.body.delta, nextStock },
    });

    mirrorSync(() => syncRowByKey('inventory', 'variant_id', variantId));

    res.json({ ok: true, stockQuantity: nextStock });
  }
);

// 5. Order management
adminRouter.get('/orders', requireRoles(...ORDER_MANAGERS), (req, res) => {
  const db = getDb();
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  const conditions: string[] = [];
  const params: string[] = [];
  if (status) {
    conditions.push('o.order_status = ?');
    params.push(status);
  }
  if (q) {
    conditions.push(
      '(LOWER(o.order_number) LIKE ? OR LOWER(o.customer_name) LIKE ? OR LOWER(o.customer_email) LIKE ?)'
    );
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orders = db
    .prepare(
      `SELECT o.*, s.courier_partner, s.tracking_number, s.status AS shipment_status
       FROM orders o
       LEFT JOIN shipments s ON s.order_id = o.id
       ${where}
       ORDER BY o.created_at DESC`
    )
    .all(...params);

  res.json({ orders });
});

adminRouter.patch(
  '/orders/:id',
  requireRoles(...ORDER_MANAGERS),
  validateBody(
    z.object({
      orderStatus: z
        .enum(['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'])
        .optional(),
      refundStatus: z
        .enum(['none', 'requested', 'processing', 'completed', 'rejected'])
        .optional(),
      courierPartner: z.string().max(80).optional(),
      trackingNumber: z.string().max(80).optional(),
      trackingUrl: z.string().max(300).optional(),
      shipmentStatus: z
        .enum(['pending', 'dispatched', 'in_transit', 'out_for_delivery', 'delivered', 'returned'])
        .optional(),
    })
  ),
  (req, res) => {
    const db = getDb();
    const orderId = paramStr(req.params.id);
    const order = db.prepare('SELECT id FROM orders WHERE id = ?').get(orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    db.exec('BEGIN');
    try {
      if (req.body.orderStatus) {
        db.prepare(
          `UPDATE orders SET order_status = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(req.body.orderStatus, orderId);
      }
      if (req.body.refundStatus) {
        db.prepare(
          `UPDATE orders SET refund_status = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(req.body.refundStatus, orderId);
      }
      if (
        req.body.courierPartner !== undefined ||
        req.body.trackingNumber !== undefined ||
        req.body.shipmentStatus !== undefined
      ) {
        db.prepare(
          `UPDATE shipments
           SET courier_partner = COALESCE(?, courier_partner),
               tracking_number = COALESCE(?, tracking_number),
               tracking_url = COALESCE(?, tracking_url),
               status = COALESCE(?, status),
               dispatched_at = CASE WHEN ? = 'dispatched' THEN COALESCE(dispatched_at, datetime('now')) ELSE dispatched_at END,
               delivered_at = CASE WHEN ? = 'delivered' THEN COALESCE(delivered_at, datetime('now')) ELSE delivered_at END,
               updated_at = datetime('now')
           WHERE order_id = ?`
        ).run(
          req.body.courierPartner ? sanitizePlainText(req.body.courierPartner) : null,
          req.body.trackingNumber ? sanitizePlainText(req.body.trackingNumber) : null,
          req.body.trackingUrl ? sanitizePlainText(req.body.trackingUrl) : null,
          req.body.shipmentStatus ?? null,
          req.body.shipmentStatus ?? null,
          req.body.shipmentStatus ?? null,
          orderId
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    writeAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'order_updated',
      entityType: 'orders',
      entityId: orderId,
      details: req.body,
    });

    mirrorSync(async () => {
      await syncRowByKey('orders', 'id', orderId);
      await syncRowByKey('shipments', 'order_id', orderId);
    });

    res.json({ ok: true });
  }
);

// 6. Customers & CRM
adminRouter.get('/customers', requireRoles(...CRM_MANAGERS, 'order_manager'), (_req, res) => {
  const db = getDb();
  const customers = db
    .prepare('SELECT * FROM customers ORDER BY lifetime_value_paise DESC, created_at DESC')
    .all();
  res.json({ customers });
});

adminRouter.patch(
  '/customers/:id',
  requireRoles(...CRM_MANAGERS),
  validateBody(
    z.object({
      status: z.enum(['active', 'vip', 'at_risk', 'inactive']).optional(),
      tags: z.array(z.string()).optional(),
    })
  ),
  (req, res) => {
    const db = getDb();
    const customerId = paramStr(req.params.id);
    if (req.body.status) {
      db.prepare(`UPDATE customers SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(
        req.body.status,
        customerId
      );
    }
    if (req.body.tags) {
      db.prepare(`UPDATE customers SET tags_json = ?, updated_at = datetime('now') WHERE id = ?`).run(
        JSON.stringify(req.body.tags.map(sanitizePlainText)),
        customerId
      );
    }
    mirrorSync(() => syncRowByKey('customers', 'id', customerId));
    res.json({ ok: true });
  }
);

adminRouter.get('/crm/leads', requireRoles(...CRM_MANAGERS), (_req, res) => {
  const db = getDb();
  const leads = db
    .prepare(
      `SELECT l.*, p.full_name AS assigned_name
       FROM crm_leads l
       LEFT JOIN profiles p ON p.id = l.assigned_to
       ORDER BY l.created_at DESC`
    )
    .all();
  const notes = db
    .prepare(
      `SELECT n.*, p.full_name AS author_name
       FROM crm_notes n
       LEFT JOIN profiles p ON p.id = n.author_id
       ORDER BY n.created_at DESC LIMIT 50`
    )
    .all();
  const tasks = db
    .prepare('SELECT * FROM crm_tasks ORDER BY created_at DESC LIMIT 50')
    .all();
  const activities = db
    .prepare('SELECT * FROM crm_activities ORDER BY created_at DESC LIMIT 50')
    .all();

  res.json({ leads, notes, tasks, activities });
});

adminRouter.post(
  '/crm/leads',
  requireRoles(...CRM_MANAGERS),
  validateBody(
    z.object({
      fullName: z.string().min(2).max(100),
      email: z.string().email().optional(),
      phone: z.string().max(20).optional(),
      source: z.enum(['ai_chatbot', 'website_inquiry', 'contact_form', 'manual']).default('manual'),
      stage: z.enum(['new', 'contacted', 'qualified', 'converted', 'lost']).default('new'),
      goalInterest: z.string().max(120).optional(),
      inquirySummary: z.string().max(1000).optional(),
    })
  ),
  (req, res) => {
    const db = getDb();
    const id = crypto.randomUUID();
    db.exec('BEGIN');
    try {
      db.prepare(
        `INSERT INTO crm_leads (id, full_name, email, phone, source, stage, goal_interest, inquiry_summary, assigned_to, consent_captured)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      ).run(
        id,
        sanitizePlainText(req.body.fullName),
        req.body.email ? req.body.email.trim().toLowerCase() : null,
        req.body.phone ? req.body.phone.trim() : null,
        req.body.source,
        req.body.stage,
        req.body.goalInterest ? sanitizePlainText(req.body.goalInterest) : null,
        req.body.inquirySummary ? sanitizePlainText(req.body.inquirySummary) : null,
        req.user!.id
      );

      db.prepare(
        `INSERT INTO crm_activities (id, lead_id, actor_id, activity_type, summary)
         VALUES (?, ?, ?, 'lead_created', ?)`
      ).run(crypto.randomUUID(), id, req.user!.id, `Lead created by ${req.user!.fullName}`);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    mirrorSync(() => syncRowByKey('crm_leads', 'id', id));
    res.status(201).json({ id });
  }
);

adminRouter.patch(
  '/crm/leads/:id',
  requireRoles(...CRM_MANAGERS),
  validateBody(
    z.object({
      stage: z.enum(['new', 'contacted', 'qualified', 'converted', 'lost']).optional(),
      fullName: z.string().min(2).max(100).optional(),
      goalInterest: z.string().max(120).optional(),
      inquirySummary: z.string().max(1000).optional(),
      assignedTo: z.string().nullable().optional(),
    })
  ),
  (req, res) => {
    const db = getDb();
    const leadId = paramStr(req.params.id);
    const existing = db.prepare('SELECT id, stage FROM crm_leads WHERE id = ?').get(leadId) as
      | { id: string; stage: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }

    db.exec('BEGIN');
    try {
      db.prepare(
        `UPDATE crm_leads
         SET stage = COALESCE(?, stage),
             full_name = COALESCE(?, full_name),
             goal_interest = COALESCE(?, goal_interest),
             inquiry_summary = COALESCE(?, inquiry_summary),
             assigned_to = COALESCE(?, assigned_to),
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        req.body.stage ?? null,
        req.body.fullName ? sanitizePlainText(req.body.fullName) : null,
        req.body.goalInterest ? sanitizePlainText(req.body.goalInterest) : null,
        req.body.inquirySummary ? sanitizePlainText(req.body.inquirySummary) : null,
        req.body.assignedTo ?? null,
        leadId
      );

      if (req.body.stage && req.body.stage !== existing.stage) {
        db.prepare(
          `INSERT INTO crm_activities (id, lead_id, actor_id, activity_type, summary)
           VALUES (?, ?, ?, 'stage_changed', ?)`
        ).run(
          crypto.randomUUID(),
          leadId,
          req.user!.id,
          `Stage changed from ${existing.stage} to ${req.body.stage}`
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    mirrorSync(() => syncRowByKey('crm_leads', 'id', leadId));
    res.json({ ok: true });
  }
);

adminRouter.delete('/crm/leads/:id', requireRoles(...STORE_MANAGERS), (req, res) => {
  const db = getDb();
  const leadId = paramStr(req.params.id);
  const result = db.prepare('DELETE FROM crm_leads WHERE id = ?').run(leadId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Lead not found' });
    return;
  }
  writeAuditLog({
    actorId: req.user!.id,
    actorEmail: req.user!.email,
    action: 'crm_lead_deleted',
    entityType: 'crm_leads',
    entityId: leadId,
  });
  mirrorSync(() => deleteInSupabase('crm_leads', 'id', leadId));
  res.json({ ok: true });
});

adminRouter.post(
  '/crm/notes',
  requireRoles(...CRM_MANAGERS),
  validateBody(
    z.object({
      leadId: z.string().optional(),
      customerId: z.string().optional(),
      content: z.string().min(2).max(1000),
    })
  ),
  (req, res) => {
    const db = getDb();
    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO crm_notes (id, lead_id, customer_id, author_id, content) VALUES (?, ?, ?, ?, ?)`
    ).run(
      id,
      req.body.leadId ?? null,
      req.body.customerId ?? null,
      req.user!.id,
      sanitizePlainText(req.body.content)
    );
    db.prepare(
      `INSERT INTO crm_activities (id, lead_id, customer_id, actor_id, activity_type, summary)
       VALUES (?, ?, ?, ?, 'note_added', ?)`
    ).run(
      crypto.randomUUID(),
      req.body.leadId ?? null,
      req.body.customerId ?? null,
      req.user!.id,
      sanitizePlainText(req.body.content).slice(0, 140)
    );
    mirrorSync(() => syncRowByKey('crm_notes', 'id', id));
    res.status(201).json({ id });
  }
);

adminRouter.post(
  '/crm/tasks',
  requireRoles(...CRM_MANAGERS),
  validateBody(
    z.object({
      leadId: z.string().optional(),
      customerId: z.string().optional(),
      title: z.string().min(2).max(200),
      dueAt: z.string().optional(),
    })
  ),
  (req, res) => {
    const db = getDb();
    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO crm_tasks (id, lead_id, customer_id, assigned_to, title, due_at, status)
       VALUES (?, ?, ?, ?, ?, ?, 'open')`
    ).run(
      id,
      req.body.leadId ?? null,
      req.body.customerId ?? null,
      req.user!.id,
      sanitizePlainText(req.body.title),
      req.body.dueAt ?? null
    );
    mirrorSync(() => syncRowByKey('crm_tasks', 'id', id));
    res.status(201).json({ id });
  }
);

adminRouter.patch(
  '/crm/tasks/:id',
  requireRoles(...CRM_MANAGERS),
  validateBody(z.object({ status: z.enum(['open', 'completed', 'cancelled']) })),
  (req, res) => {
    const db = getDb();
    const taskId = paramStr(req.params.id);
    db.prepare('UPDATE crm_tasks SET status = ? WHERE id = ?').run(req.body.status, taskId);
    mirrorSync(() => syncRowByKey('crm_tasks', 'id', taskId));
    res.json({ ok: true });
  }
);

adminRouter.get('/crm/export.csv', requireRoles(...CRM_MANAGERS), (_req, res) => {
  const db = getDb();
  const leads = db.prepare('SELECT id, full_name, email, phone, source, stage, goal_interest, created_at FROM crm_leads ORDER BY created_at DESC').all() as Array<{
    id: string;
    full_name: string;
    email: string | null;
    phone: string | null;
    source: string;
    stage: string;
    goal_interest: string | null;
    created_at: string;
  }>;

  const esc = (v: string | null) => `"${(v || '').replace(/"/g, '""')}"`;
  const lines = [
    'id,full_name,email,phone,source,stage,goal_interest,created_at',
    ...leads.map((l) =>
      [l.id, l.full_name, l.email, l.phone, l.source, l.stage, l.goal_interest, l.created_at]
        .map(esc)
        .join(',')
    ),
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="nutrikart-crm-leads.csv"');
  res.send(lines.join('\n'));
});

// 7. AI Chatbot Management
adminRouter.get('/ai', requireRoles(...STORE_MANAGERS), (_req, res) => {
  const db = getDb();
  const cfgRow = db.prepare("SELECT value_json FROM store_settings WHERE key = 'ai_config'").get() as
    | { value_json: string }
    | undefined;
  const kb = db.prepare('SELECT * FROM ai_knowledge_base ORDER BY category ASC, topic ASC').all();
  // Privacy control: only consented conversations are stored and reviewable
  const conversations = db
    .prepare(
      `SELECT c.id, c.status, c.human_handoff_requested, c.created_at, c.updated_at,
              (SELECT COUNT(*) FROM chat_messages m WHERE m.conversation_id = c.id) AS message_count
       FROM chat_conversations c
       WHERE c.consent_to_log = 1
       ORDER BY c.updated_at DESC
       LIMIT 25`
    )
    .all();

  res.json({
    config: cfgRow ? JSON.parse(cfgRow.value_json) : null,
    knowledgeBase: kb,
    conversations,
  });
});

adminRouter.patch(
  '/ai/config',
  requireRoles(...STORE_MANAGERS),
  validateBody(
    z.object({
      enabled: z.boolean(),
      provider: z.enum(['grounded-local', 'openai-compatible', 'gemini', 'anthropic']),
      model: z.string().min(2).max(100),
      toneNote: z.string().max(400).optional(),
    })
  ),
  (req, res) => {
    const db = getDb();
    db.prepare(
      `INSERT INTO store_settings (key, value_json, updated_by, updated_at)
       VALUES ('ai_config', ?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = datetime('now')`
    ).run(JSON.stringify(req.body), req.user!.id);

    writeAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'ai_config_updated',
      entityType: 'store_settings',
      entityId: 'ai_config',
      details: req.body,
    });
    mirrorSync(() => syncRowByKey('store_settings', 'key', 'ai_config'));
    res.json({ ok: true });
  }
);

adminRouter.post(
  '/ai/knowledge-base',
  requireRoles(...STORE_MANAGERS),
  validateBody(
    z.object({
      topic: z.string().min(2).max(120),
      category: z.enum(['policy', 'authenticity', 'shipping', 'returns', 'goal_guide', 'faq']),
      content: z.string().min(5).max(2000),
    })
  ),
  (req, res) => {
    const db = getDb();
    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO ai_knowledge_base (id, topic, category, content, is_active)
       VALUES (?, ?, ?, ?, 1)
       ON CONFLICT(topic) DO UPDATE SET category = excluded.category, content = excluded.content, updated_at = datetime('now')`
    ).run(id, sanitizePlainText(req.body.topic), req.body.category, sanitizePlainText(req.body.content));
    mirrorSync(() => syncRowByKey('ai_knowledge_base', 'topic', sanitizePlainText(req.body.topic)));
    res.status(201).json({ id });
  }
);

// 8. Promotions (Coupons) & Reviews Moderation
adminRouter.get('/promotions', requireRoles(...STORE_MANAGERS), (_req, res) => {
  const db = getDb();
  res.json({ coupons: db.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all() });
});

adminRouter.post(
  '/promotions',
  requireRoles(...STORE_MANAGERS),
  validateBody(
    z.object({
      code: z.string().min(3).max(30),
      description: z.string().max(200).optional(),
      discountType: z.enum(['percentage', 'flat_paise']),
      discountValue: z.number().int().positive(),
      minOrderInr: z.number().min(0).default(0),
      maxDiscountInr: z.number().positive().nullable().optional(),
    })
  ),
  (req, res) => {
    const db = getDb();
    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_paise, max_discount_paise, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(
      id,
      req.body.code.trim().toUpperCase(),
      req.body.description ? sanitizePlainText(req.body.description) : null,
      req.body.discountType,
      req.body.discountValue,
      Math.round(req.body.minOrderInr * 100),
      req.body.maxDiscountInr ? Math.round(req.body.maxDiscountInr * 100) : null
    );
    mirrorSync(() => syncRowByKey('coupons', 'id', id));
    res.status(201).json({ id });
  }
);

adminRouter.get('/reviews', requireRoles(...STORE_MANAGERS), (_req, res) => {
  const db = getDb();
  const reviews = db
    .prepare(
      `SELECT r.*, p.name AS product_name FROM reviews r JOIN products p ON p.id = r.product_id ORDER BY r.created_at DESC`
    )
    .all();
  res.json({ reviews });
});

adminRouter.patch(
  '/reviews/:id',
  requireRoles(...STORE_MANAGERS),
  validateBody(z.object({ isApproved: z.boolean() })),
  (req, res) => {
    const db = getDb();
    const reviewId = paramStr(req.params.id);
    db.prepare('UPDATE reviews SET is_approved = ? WHERE id = ?').run(
      req.body.isApproved ? 1 : 0,
      reviewId
    );
    mirrorSync(() => syncRowByKey('reviews', 'id', reviewId));
    res.json({ ok: true });
  }
);

// 9. Content Management & Store Settings
adminRouter.get('/settings', requireRoles(...STORE_MANAGERS), (_req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT key, value_json, updated_at FROM store_settings').all() as Array<{
    key: string;
    value_json: string;
    updated_at: string;
  }>;
  const settings: Record<string, unknown> = {};
  for (const r of rows) {
    settings[r.key] = JSON.parse(r.value_json);
  }
  res.json({ settings });
});

adminRouter.put(
  '/settings/:key',
  requireRoles(...STORE_MANAGERS),
  validateBody(z.object({ value: z.record(z.unknown()) })),
  (req, res) => {
    const key = paramStr(req.params.key);
    const allowedKeys = ['announcement_bar', 'cms_home', 'store_info', 'shipping_tax', 'policies'];
    if (!allowedKeys.includes(key)) {
      res.status(400).json({ error: 'Unsupported settings key' });
      return;
    }
    const db = getDb();
    db.prepare(
      `INSERT INTO store_settings (key, value_json, updated_by, updated_at)
       VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = datetime('now')`
    ).run(key, JSON.stringify(req.body.value), req.user!.id);

    writeAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'settings_updated',
      entityType: 'store_settings',
      entityId: key,
    });
    mirrorSync(() => syncRowByKey('store_settings', 'key', key));
    res.json({ ok: true });
  }
);

// 10. Staff & Role Management (Super Admin only)
adminRouter.get('/staff', requireRoles('super_admin'), (_req, res) => {
  const db = getDb();
  const users = db
    .prepare(
      `SELECT p.id, p.email, p.full_name, p.phone, p.is_active, p.created_at,
              GROUP_CONCAT(ur.role) AS roles_csv
       FROM profiles p
       LEFT JOIN user_roles ur ON ur.user_id = p.id
       GROUP BY p.id
       ORDER BY p.created_at DESC`
    )
    .all() as Array<{
    id: string;
    email: string;
    full_name: string;
    phone: string | null;
    is_active: number;
    created_at: string;
    roles_csv: string | null;
  }>;

  res.json({
    users: users.map((u) => ({
      ...u,
      roles: u.roles_csv ? u.roles_csv.split(',') : ['customer'],
    })),
  });
});

adminRouter.post(
  '/staff',
  requireRoles('super_admin'),
  validateBody(
    z.object({
      email: z.string().email(),
      fullName: z.string().min(2).max(100),
      password: z.string().min(10).max(128),
      role: z.enum(['super_admin', 'admin', 'crm_staff', 'order_manager']),
    })
  ),
  (req, res) => {
    const db = getDb();
    const email = req.body.email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'User with this email already exists.' });
      return;
    }

    const userId = crypto.randomUUID();
    db.exec('BEGIN');
    try {
      db.prepare(
        `INSERT INTO profiles (id, email, full_name, password_hash, is_active) VALUES (?, ?, ?, ?, 1)`
      ).run(userId, email, sanitizePlainText(req.body.fullName), hashPassword(req.body.password));

      db.prepare(
        `INSERT INTO user_roles (id, user_id, role, assigned_by) VALUES (?, ?, ?, ?)`
      ).run(crypto.randomUUID(), userId, req.body.role, req.user!.id);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    writeAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'staff_created',
      entityType: 'profiles',
      entityId: userId,
      details: { email, role: req.body.role },
    });

    mirrorSync(async () => {
      await syncRowByKey('profiles', 'id', userId);
      await syncRowByKey('user_roles', 'user_id', userId);
    });

    res.status(201).json({ id: userId, email, role: req.body.role });
  }
);

adminRouter.patch(
  '/staff/:userId/roles',
  requireRoles('super_admin'),
  validateBody(
    z.object({
      roles: z.array(z.enum(['super_admin', 'admin', 'crm_staff', 'order_manager', 'customer'])).min(1),
    })
  ),
  (req, res) => {
    const db = getDb();
    const userId = paramStr(req.params.userId);
    const target = db.prepare('SELECT id FROM profiles WHERE id = ?').get(userId);
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    db.exec('BEGIN');
    try {
      db.prepare('DELETE FROM user_roles WHERE user_id = ?').run(userId);
      for (const role of req.body.roles) {
        db.prepare(
          `INSERT INTO user_roles (id, user_id, role, assigned_by) VALUES (?, ?, ?, ?)`
        ).run(crypto.randomUUID(), userId, role, req.user!.id);
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    writeAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'user_roles_updated',
      entityType: 'user_roles',
      entityId: userId,
      details: { roles: req.body.roles },
    });

    res.json({ ok: true });
  }
);

adminRouter.get('/audit-logs', requireRoles(...STORE_MANAGERS), (_req, res) => {
  const db = getDb();
  const logs = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100').all();
  res.json({ logs });
});

adminRouter.get('/email-outbox', requireRoles(...STORE_MANAGERS), (_req, res) => {
  const db = getDb();
  const emails = db.prepare('SELECT * FROM email_outbox ORDER BY created_at DESC LIMIT 50').all();
  res.json({ emails });
});

adminRouter.post(
  '/import-catalog',
  requireRoles(...STORE_MANAGERS),
  validateBody(z.object({ payload: z.unknown() })),
  (req, res) => {
    const report = runCatalogImport(req.body.payload as CatalogImportPayload, req.user!.id);
    writeAuditLog({
      actorId: req.user!.id,
      actorEmail: req.user!.email,
      action: 'catalog_imported',
      entityType: 'products',
      details: report as unknown as Record<string, unknown>,
    });
    res.json({ report });
  }
);
