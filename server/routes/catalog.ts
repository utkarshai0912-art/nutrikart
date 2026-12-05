import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/sqlite.js';
import { requireAuth } from '../middleware/auth.js';
import { isBotSubmission, paramStr, sanitizePlainText, validateBody } from '../middleware/validate.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { verifyTurnstileToken } from '../services/captcha.js';
import { sendSupportEmailNotification } from '../services/email.js';

export const catalogRouter = Router();

const inquiryLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 25,
  keyPrefix: 'inquiry',
});

function parseSettingsRow(key: string): Record<string, unknown> | null {
  const db = getDb();
  const row = db.prepare('SELECT value_json FROM store_settings WHERE key = ?').get(key) as
    | { value_json: string }
    | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.value_json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

interface ProductSummaryRow {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  goal_tags_json: string;
  is_best_seller: number;
  is_new_arrival: number;
  is_featured: number;
  verification_status: string;
  rating_avg: number;
  review_count: number;
  brand_id: string;
  brand_slug: string;
  brand_name: string;
  category_id: string;
  category_slug: string;
  category_name: string;
  default_variant_id: string;
  default_variant_title: string;
  size_label: string;
  flavor: string | null;
  mrp_paise: number;
  sale_price_paise: number;
  available_stock: number;
  image_url: string;
}

const PRODUCT_BASE_SELECT = `
  SELECT
    p.id, p.slug, p.name, p.short_description, p.goal_tags_json,
    p.is_best_seller, p.is_new_arrival, p.is_featured, p.verification_status,
    p.rating_avg, p.review_count,
    b.id AS brand_id, b.slug AS brand_slug, b.name AS brand_name,
    c.id AS category_id, c.slug AS category_slug, c.name AS category_name,
    pv.id AS default_variant_id, pv.title AS default_variant_title,
    pv.size_label, pv.flavor, pv.mrp_paise, pv.sale_price_paise,
    MAX(0, COALESCE(i.stock_quantity - i.reserved_quantity, 0)) AS available_stock,
    COALESCE(pi.image_url, '/images/real/prod-whey-mb.webp') AS image_url
  FROM products p
  JOIN brands b ON b.id = p.brand_id
  JOIN categories c ON c.id = p.category_id
  JOIN product_variants pv ON pv.id = (
    SELECT pv2.id FROM product_variants pv2
    WHERE pv2.product_id = p.id AND pv2.is_active = 1
    ORDER BY pv2.is_default DESC, pv2.sale_price_paise ASC
    LIMIT 1
  )
  LEFT JOIN inventory i ON i.variant_id = pv.id
  LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
`;

function mapProductSummary(r: ProductSummaryRow) {
  let goalTags: string[] = [];
  try {
    goalTags = JSON.parse(r.goal_tags_json) as string[];
  } catch {
    goalTags = [];
  }
  const discountPercent =
    r.mrp_paise > r.sale_price_paise
      ? Math.round(((r.mrp_paise - r.sale_price_paise) / r.mrp_paise) * 100)
      : 0;

  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    shortDescription: r.short_description,
    goalTags,
    isBestSeller: r.is_best_seller === 1,
    isNewArrival: r.is_new_arrival === 1,
    isFeatured: r.is_featured === 1,
    verificationStatus: r.verification_status,
    ratingAvg: r.rating_avg,
    reviewCount: r.review_count,
    brand: { id: r.brand_id, slug: r.brand_slug, name: r.brand_name },
    category: { id: r.category_id, slug: r.category_slug, name: r.category_name },
    defaultVariant: {
      id: r.default_variant_id,
      title: r.default_variant_title,
      sizeLabel: r.size_label,
      flavor: r.flavor,
      mrpPaise: r.mrp_paise,
      salePricePaise: r.sale_price_paise,
      discountPercent,
      availableStock: r.available_stock,
    },
    imageUrl: r.image_url,
  };
}

catalogRouter.get('/storefront', (_req, res) => {
  const db = getDb();

  const categories = db
    .prepare(
      `SELECT c.*, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_published = 1
       WHERE c.is_active = 1
       GROUP BY c.id
       ORDER BY c.sort_order ASC`
    )
    .all();

  const brands = db
    .prepare(
      `SELECT b.*, COUNT(p.id) AS product_count
       FROM brands b
       LEFT JOIN products p ON p.brand_id = b.id AND p.is_published = 1
       WHERE b.is_active = 1
       GROUP BY b.id
       ORDER BY b.is_featured DESC, b.name ASC`
    )
    .all();

  const bestSellers = (
    db
      .prepare(`${PRODUCT_BASE_SELECT} WHERE p.is_published = 1 AND p.is_best_seller = 1 LIMIT 8`)
      .all() as unknown as ProductSummaryRow[]
  ).map(mapProductSummary);

  const newArrivals = (
    db
      .prepare(`${PRODUCT_BASE_SELECT} WHERE p.is_published = 1 AND p.is_new_arrival = 1 LIMIT 8`)
      .all() as unknown as ProductSummaryRow[]
  ).map(mapProductSummary);

  const recentReviews = db
    .prepare(
      `SELECT r.id, r.author_name, r.rating, r.title, r.body, r.is_verified_purchase, r.created_at,
              p.name AS product_name, p.slug AS product_slug
       FROM reviews r
       JOIN products p ON p.id = r.product_id
       WHERE r.is_approved = 1 AND p.is_published = 1
       ORDER BY r.created_at DESC
       LIMIT 6`
    )
    .all();

  const activeCoupons = db
    .prepare(
      `SELECT code, description, discount_type, discount_value, min_order_paise
       FROM coupons
       WHERE is_active = 1
         AND (expires_at IS NULL OR datetime(expires_at) > datetime('now'))
       ORDER BY created_at DESC
       LIMIT 4`
    )
    .all();

  const maxDiscRow = db
    .prepare(
      `SELECT MAX(CAST(ROUND(((pv.mrp_paise - pv.sale_price_paise) * 100.0) / pv.mrp_paise) AS INTEGER)) AS max_discount
       FROM product_variants pv
       JOIN products p ON p.id = pv.product_id
       WHERE p.is_published = 1 AND pv.is_active = 1 AND pv.mrp_paise > pv.sale_price_paise`
    )
    .get() as { max_discount: number | null } | undefined;

  res.json({
    announcementBar: parseSettingsRow('announcement_bar'),
    cmsHome: parseSettingsRow('cms_home'),
    storeInfo: parseSettingsRow('store_info'),
    policies: parseSettingsRow('policies'),
    shippingTax: parseSettingsRow('shipping_tax'),
    categories,
    brands,
    bestSellers,
    newArrivals,
    recentReviews,
    activeCoupons,
    maxDiscountPercent: maxDiscRow?.max_discount ?? 0,
  });
});

catalogRouter.get('/categories', (_req, res) => {
  const db = getDb();
  const categories = db
    .prepare(
      `SELECT c.*, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_published = 1
       WHERE c.is_active = 1
       GROUP BY c.id
       ORDER BY c.sort_order ASC`
    )
    .all();
  res.json({ categories });
});

catalogRouter.get('/brands', (_req, res) => {
  const db = getDb();
  const brands = db
    .prepare(
      `SELECT b.*, COUNT(p.id) AS product_count
       FROM brands b
       LEFT JOIN products p ON p.brand_id = b.id AND p.is_published = 1
       WHERE b.is_active = 1
       GROUP BY b.id
       ORDER BY b.is_featured DESC, b.name ASC`
    )
    .all();
  res.json({ brands });
});

catalogRouter.get('/products', (req, res) => {
  const db = getDb();
  const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const brand = typeof req.query.brand === 'string' ? req.query.brand.trim() : '';
  const goal = typeof req.query.goal === 'string' ? req.query.goal.trim() : '';
  const inStockOnly = req.query.inStock === 'true';
  const onSaleOnly = req.query.onSale === 'true';
  const minPriceInr = req.query.minPrice ? Number(req.query.minPrice) : null;
  const maxPriceInr = req.query.maxPrice ? Number(req.query.maxPrice) : null;
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(48, Math.max(1, Number(req.query.limit || 12)));

  const conditions: string[] = ['p.is_published = 1'];
  const params: Array<string | number> = [];

  if (search) {
    conditions.push(
      '(LOWER(p.name) LIKE ? OR LOWER(b.name) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(p.short_description) LIKE ?)'
    );
    const pat = `%${search}%`;
    params.push(pat, pat, pat, pat);
  }
  if (category) {
    conditions.push('c.slug = ?');
    params.push(category);
  }
  if (brand) {
    conditions.push('b.slug = ?');
    params.push(brand);
  }
  if (goal) {
    conditions.push('LOWER(p.goal_tags_json) LIKE ?');
    params.push(`%${goal.toLowerCase()}%`);
  }
  if (minPriceInr !== null && Number.isFinite(minPriceInr)) {
    conditions.push('pv.sale_price_paise >= ?');
    params.push(Math.round(minPriceInr * 100));
  }
  if (maxPriceInr !== null && Number.isFinite(maxPriceInr)) {
    conditions.push('pv.sale_price_paise <= ?');
    params.push(Math.round(maxPriceInr * 100));
  }
  if (inStockOnly) {
    conditions.push('COALESCE(i.stock_quantity - i.reserved_quantity, 0) > 0');
  }
  if (onSaleOnly) {
    conditions.push('pv.sale_price_paise < pv.mrp_paise');
  }

  let orderBy = 'p.is_featured DESC, p.is_best_seller DESC, p.created_at DESC';
  if (sort === 'price_asc') orderBy = 'pv.sale_price_paise ASC';
  else if (sort === 'price_desc') orderBy = 'pv.sale_price_paise DESC';
  else if (sort === 'newest') orderBy = 'p.created_at DESC';
  else if (sort === 'rating') orderBy = 'p.rating_avg DESC, p.review_count DESC';

  const whereSql = `WHERE ${conditions.join(' AND ')}`;
  const countRow = db
    .prepare(
      `SELECT COUNT(*) AS total
       FROM products p
       JOIN brands b ON b.id = p.brand_id
       JOIN categories c ON c.id = p.category_id
       JOIN product_variants pv ON pv.id = (
         SELECT pv2.id FROM product_variants pv2
         WHERE pv2.product_id = p.id AND pv2.is_active = 1
         ORDER BY pv2.is_default DESC, pv2.sale_price_paise ASC
         LIMIT 1
       )
       LEFT JOIN inventory i ON i.variant_id = pv.id
       ${whereSql}`
    )
    .get(...params) as { total: number };

  const offset = (page - 1) * limit;
  const rows = db
    .prepare(`${PRODUCT_BASE_SELECT} ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as unknown as ProductSummaryRow[];

  res.json({
    products: rows.map(mapProductSummary),
    pagination: {
      page,
      limit,
      total: countRow.total,
      totalPages: Math.max(1, Math.ceil(countRow.total / limit)),
    },
  });
});

catalogRouter.get('/products/:slug', (req, res) => {
  const db = getDb();
  const product = db
    .prepare(
      `SELECT p.*, b.slug AS brand_slug, b.name AS brand_name, b.origin_country AS brand_origin,
              c.slug AS category_slug, c.name AS category_name
       FROM products p
       JOIN brands b ON b.id = p.brand_id
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? AND p.is_published = 1`
    )
    .get(paramStr(req.params.slug)) as
    | {
        id: string;
        slug: string;
        name: string;
        short_description: string;
        description: string;
        ingredients: string | null;
        nutrition_facts_json: string | null;
        goal_tags_json: string;
        verification_status: string;
        source_url: string | null;
        rating_avg: number;
        review_count: number;
        brand_id: string;
        brand_slug: string;
        brand_name: string;
        brand_origin: string | null;
        category_id: string;
        category_slug: string;
        category_name: string;
      }
    | undefined;

  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const variants = db
    .prepare(
      `SELECT pv.*, MAX(0, COALESCE(i.stock_quantity - i.reserved_quantity, 0)) AS available_stock
       FROM product_variants pv
       LEFT JOIN inventory i ON i.variant_id = pv.id
       WHERE pv.product_id = ? AND pv.is_active = 1
       ORDER BY pv.is_default DESC, pv.sale_price_paise ASC`
    )
    .all(product.id) as Array<{
    id: string;
    sku: string;
    title: string;
    size_label: string;
    flavor: string | null;
    mrp_paise: number;
    sale_price_paise: number;
    weight_grams: number | null;
    is_default: number;
    available_stock: number;
  }>;

  const images = db
    .prepare('SELECT id, image_url, alt_text, is_primary FROM product_images WHERE product_id = ? ORDER BY sort_order ASC')
    .all(product.id);

  const reviews = db
    .prepare(
      `SELECT id, author_name, rating, title, body, is_verified_purchase, created_at
       FROM reviews
       WHERE product_id = ? AND is_approved = 1
       ORDER BY created_at DESC`
    )
    .all(product.id);

  const relatedRows = db
    .prepare(
      `${PRODUCT_BASE_SELECT}
       WHERE p.is_published = 1 AND p.category_id = ? AND p.id != ?
       LIMIT 4`
    )
    .all(product.category_id, product.id) as unknown as ProductSummaryRow[];

  res.json({
    product: {
      id: product.id,
      slug: product.slug,
      name: product.name,
      shortDescription: product.short_description,
      description: product.description,
      ingredients: product.ingredients,
      nutritionFacts: product.nutrition_facts_json
        ? JSON.parse(product.nutrition_facts_json)
        : null,
      goalTags: JSON.parse(product.goal_tags_json),
      verificationStatus: product.verification_status,
      sourceUrl: product.source_url,
      ratingAvg: product.rating_avg,
      reviewCount: product.review_count,
      brand: {
        id: product.brand_id,
        slug: product.brand_slug,
        name: product.brand_name,
        originCountry: product.brand_origin,
      },
      category: {
        id: product.category_id,
        slug: product.category_slug,
        name: product.category_name,
      },
      variants: variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        title: v.title,
        sizeLabel: v.size_label,
        flavor: v.flavor,
        mrpPaise: v.mrp_paise,
        salePricePaise: v.sale_price_paise,
        discountPercent:
          v.mrp_paise > v.sale_price_paise
            ? Math.round(((v.mrp_paise - v.sale_price_paise) / v.mrp_paise) * 100)
            : 0,
        weightGrams: v.weight_grams,
        isDefault: v.is_default === 1,
        availableStock: v.available_stock,
      })),
      images,
      reviews,
    },
    relatedProducts: relatedRows.map(mapProductSummary),
  });
});

catalogRouter.post(
  '/products/:slug/reviews',
  requireAuth,
  validateBody(
    z.object({
      rating: z.number().int().min(1).max(5),
      title: z.string().min(2).max(120).optional(),
      body: z.string().min(5).max(1000),
    })
  ),
  (req, res) => {
    const db = getDb();
    const prod = db
      .prepare('SELECT id FROM products WHERE slug = ? AND is_published = 1')
      .get(paramStr(req.params.slug)) as { id: string } | undefined;
    if (!prod) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const purchased = db
      .prepare(
        `SELECT 1 FROM orders o
         JOIN order_items oi ON oi.order_id = o.id
         WHERE o.user_id = ? AND oi.product_id = ? AND o.order_status != 'cancelled'
         LIMIT 1`
      )
      .get(req.user!.id, prod.id);

    const reviewId = crypto.randomUUID();
    db.exec('BEGIN');
    try {
      db.prepare(
        `INSERT INTO reviews (id, product_id, user_id, author_name, rating, title, body, is_verified_purchase, is_approved)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
      ).run(
        reviewId,
        prod.id,
        req.user!.id,
        req.user!.fullName,
        req.body.rating,
        req.body.title ? sanitizePlainText(req.body.title) : null,
        sanitizePlainText(req.body.body),
        purchased ? 1 : 0
      );

      const stats = db
        .prepare(
          'SELECT COUNT(*) AS cnt, ROUND(AVG(rating), 2) AS avg_rating FROM reviews WHERE product_id = ? AND is_approved = 1'
        )
        .get(prod.id) as { cnt: number; avg_rating: number };

      db.prepare('UPDATE products SET review_count = ?, rating_avg = ? WHERE id = ?').run(
        stats.cnt,
        stats.avg_rating || 0,
        prod.id
      );
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.status(201).json({ ok: true, id: reviewId });
  }
);

catalogRouter.post(
  '/inquiries',
  inquiryLimiter,
  validateBody(
    z.object({
      fullName: z.string().min(2).max(100),
      email: z.string().email().max(160).optional(),
      phone: z.string().regex(/^[6-9]\d{9}$/).optional(),
      source: z.enum(['contact_form', 'website_inquiry']).default('contact_form'),
      goalInterest: z.string().max(120).optional(),
      message: z.string().min(3).max(1500),
      consentCaptured: z.boolean().default(true),
      website: z.string().max(200).optional(),
      formRenderedAt: z.number().optional(),
      captchaToken: z.string().max(2000).optional(),
    })
  ),
  async (req, res) => {
    const botReason = isBotSubmission(req.body);
    if (botReason) {
      res.status(400).json({ error: botReason });
      return;
    }
    const captcha = await verifyTurnstileToken({
      token: req.body.captchaToken,
      remoteIp: req.ip,
    });
    if (!captcha.ok) {
      res.status(400).json({ error: captcha.error });
      return;
    }
    if (!req.body.email && !req.body.phone) {
      res.status(400).json({ error: 'Please provide either an email address or a 10-digit mobile number.' });
      return;
    }

    const db = getDb();
    const leadId = crypto.randomUUID();
    const cleanName = sanitizePlainText(req.body.fullName);
    const cleanEmail = req.body.email ? req.body.email.trim().toLowerCase() : null;
    const cleanPhone = req.body.phone ? req.body.phone.trim() : null;
    const cleanMsg = sanitizePlainText(req.body.message);

    db.exec('BEGIN');
    try {
      db.prepare(
        `INSERT INTO crm_leads (id, full_name, email, phone, source, stage, goal_interest, inquiry_summary, consent_captured)
         VALUES (?, ?, ?, ?, ?, 'new', ?, ?, ?)`
      ).run(
        leadId,
        cleanName,
        cleanEmail,
        cleanPhone,
        req.body.source,
        req.body.goalInterest ? sanitizePlainText(req.body.goalInterest) : null,
        cleanMsg,
        req.body.consentCaptured ? 1 : 0
      );

      db.prepare(
        `INSERT INTO crm_activities (id, lead_id, activity_type, summary)
         VALUES (?, ?, 'lead_created', ?)`
      ).run(crypto.randomUUID(), leadId, `Inquiry submitted via ${req.body.source}`);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const emailResult = await sendSupportEmailNotification({
      subject: `[NutriKart Inquiry] ${cleanName} (${req.body.source})`,
      replyTo: cleanEmail || undefined,
      bodyText: [
        `New inquiry received on NutriKart`,
        `Lead ID: ${leadId}`,
        `Name: ${cleanName}`,
        `Email: ${cleanEmail || 'N/A'}`,
        `Phone: ${cleanPhone || 'N/A'}`,
        `Source: ${req.body.source}`,
        `Message: ${cleanMsg}`,
      ].join('\n'),
    });

    res.status(201).json({
      ok: true,
      leadId,
      notificationStatus: emailResult.status,
      notificationProvider: emailResult.provider,
    });
  }
);
