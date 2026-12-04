import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { getDb } from '../db/sqlite.js';
import { paramStr, validateBody } from '../middleware/validate.js';

export const cartRouter = Router();

const CART_COOKIE = 'nk_cart_sid';

export function getOrCreateCartId(req: Request, res?: Response): string {
  const db = getDb();
  const headerToken =
    typeof req.headers['x-cart-session'] === 'string' ? req.headers['x-cart-session'] : null;
  const cookieToken = req.cookies?.[CART_COOKIE] as string | undefined;
  const sessionToken = headerToken || cookieToken || crypto.randomUUID();

  if (res && !cookieToken) {
    res.cookie(CART_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  }

  if (req.user) {
    const userCart = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(req.user.id) as
      | { id: string }
      | undefined;
    if (userCart) {
      // Merge guest session cart items if any exist
      const guestCart = db
        .prepare('SELECT id FROM carts WHERE session_token = ? AND user_id IS NULL')
        .get(sessionToken) as { id: string } | undefined;
      if (guestCart && guestCart.id !== userCart.id) {
        const guestItems = db
          .prepare('SELECT variant_id, quantity FROM cart_items WHERE cart_id = ?')
          .all(guestCart.id) as Array<{ variant_id: string; quantity: number }>;
        for (const gi of guestItems) {
          db.prepare(
            `INSERT INTO cart_items (id, cart_id, variant_id, quantity)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(cart_id, variant_id) DO UPDATE SET quantity = MIN(50, cart_items.quantity + excluded.quantity)`
          ).run(crypto.randomUUID(), userCart.id, gi.variant_id, gi.quantity);
        }
        db.prepare('DELETE FROM carts WHERE id = ?').run(guestCart.id);
      }
      return userCart.id;
    }

    // Attach existing guest cart to logged-in user if present
    const guestCart = db
      .prepare('SELECT id FROM carts WHERE session_token = ?')
      .get(sessionToken) as { id: string } | undefined;
    if (guestCart) {
      db.prepare('UPDATE carts SET user_id = ?, updated_at = datetime(\'now\') WHERE id = ?').run(
        req.user.id,
        guestCart.id
      );
      return guestCart.id;
    }

    const id = crypto.randomUUID();
    db.prepare('INSERT INTO carts (id, user_id, session_token) VALUES (?, ?, ?)').run(
      id,
      req.user.id,
      sessionToken
    );
    return id;
  }

  const existing = db
    .prepare('SELECT id FROM carts WHERE session_token = ?')
    .get(sessionToken) as { id: string } | undefined;
  if (existing) return existing.id;

  const id = crypto.randomUUID();
  db.prepare('INSERT INTO carts (id, session_token) VALUES (?, ?)').run(id, sessionToken);
  return id;
}

export function buildCartSummary(cartId: string) {
  const db = getDb();
  const cartRow = db.prepare('SELECT id, coupon_code FROM carts WHERE id = ?').get(cartId) as
    | { id: string; coupon_code: string | null }
    | undefined;

  const items = db
    .prepare(
      `SELECT
        ci.id, ci.quantity,
        pv.id AS variant_id, pv.sku, pv.title AS variant_title, pv.size_label, pv.flavor,
        pv.mrp_paise, pv.sale_price_paise,
        p.id AS product_id, p.slug AS product_slug, p.name AS product_name,
        b.name AS brand_name,
        MAX(0, COALESCE(i.stock_quantity - i.reserved_quantity, 0)) AS available_stock,
        COALESCE(pi.image_url, '/images/real/prod-whey-mb.webp') AS image_url
       FROM cart_items ci
       JOIN product_variants pv ON pv.id = ci.variant_id
       JOIN products p ON p.id = pv.product_id
       JOIN brands b ON b.id = p.brand_id
       LEFT JOIN inventory i ON i.variant_id = pv.id
       LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
       WHERE ci.cart_id = ?
       ORDER BY ci.created_at ASC`
    )
    .all(cartId) as Array<{
    id: string;
    quantity: number;
    variant_id: string;
    sku: string;
    variant_title: string;
    size_label: string;
    flavor: string | null;
    mrp_paise: number;
    sale_price_paise: number;
    product_id: string;
    product_slug: string;
    product_name: string;
    brand_name: string;
    available_stock: number;
    image_url: string;
  }>;

  const subtotalPaise = items.reduce((acc, it) => acc + it.sale_price_paise * it.quantity, 0);

  let discountPaise = 0;
  let appliedCoupon: { code: string; description: string | null } | null = null;
  if (cartRow?.coupon_code && subtotalPaise > 0) {
    const coupon = db
      .prepare('SELECT * FROM coupons WHERE code = ? AND is_active = 1')
      .get(cartRow.coupon_code) as
      | {
          code: string;
          description: string | null;
          discount_type: 'percentage' | 'flat_paise';
          discount_value: number;
          min_order_paise: number;
          max_discount_paise: number | null;
          usage_limit: number | null;
          used_count: number;
          expires_at: string | null;
        }
      | undefined;

    const notExpired = !coupon?.expires_at || new Date(coupon.expires_at).getTime() > Date.now();
    const withinUsage =
      coupon?.usage_limit === null ||
      coupon?.usage_limit === undefined ||
      coupon.used_count < coupon.usage_limit;

    if (coupon && notExpired && withinUsage && subtotalPaise >= coupon.min_order_paise) {
      if (coupon.discount_type === 'percentage') {
        discountPaise = Math.round((subtotalPaise * coupon.discount_value) / 100);
        if (coupon.max_discount_paise) {
          discountPaise = Math.min(discountPaise, coupon.max_discount_paise);
        }
      } else {
        discountPaise = Math.min(coupon.discount_value, subtotalPaise);
      }
      appliedCoupon = { code: coupon.code, description: coupon.description };
    }
  }

  const shippingRow = db
    .prepare("SELECT value_json FROM store_settings WHERE key = 'shipping_tax'")
    .get() as { value_json: string } | undefined;
  const shippingCfg = shippingRow
    ? (JSON.parse(shippingRow.value_json) as {
        freeShippingThresholdPaise: number;
        standardShippingPaise: number;
      })
    : { freeShippingThresholdPaise: 149900, standardShippingPaise: 7900 };

  const afterDiscount = Math.max(0, subtotalPaise - discountPaise);
  const shippingPaise =
    items.length === 0
      ? 0
      : afterDiscount >= shippingCfg.freeShippingThresholdPaise
      ? 0
      : shippingCfg.standardShippingPaise;

  const totalPaise = afterDiscount + shippingPaise;
  const itemCount = items.reduce((acc, it) => acc + it.quantity, 0);

  return {
    cartId,
    items: items.map((it) => ({
      id: it.id,
      variantId: it.variant_id,
      sku: it.sku,
      productId: it.product_id,
      productSlug: it.product_slug,
      productName: it.product_name,
      brandName: it.brand_name,
      variantTitle: it.variant_title,
      sizeLabel: it.size_label,
      flavor: it.flavor,
      mrpPaise: it.mrp_paise,
      salePricePaise: it.sale_price_paise,
      quantity: it.quantity,
      lineTotalPaise: it.sale_price_paise * it.quantity,
      availableStock: it.available_stock,
      imageUrl: it.image_url,
    })),
    itemCount,
    subtotalPaise,
    discountPaise,
    shippingPaise,
    freeShippingThresholdPaise: shippingCfg.freeShippingThresholdPaise,
    totalPaise,
    appliedCoupon,
  };
}

cartRouter.get('/', (req, res) => {
  const cartId = getOrCreateCartId(req, res);
  res.json(buildCartSummary(cartId));
});

cartRouter.post(
  '/items',
  validateBody(
    z.object({
      variantId: z.string().min(1),
      quantity: z.number().int().min(1).max(20).default(1),
    })
  ),
  (req, res) => {
    const db = getDb();
    const cartId = getOrCreateCartId(req, res);
    const variant = db
      .prepare(
        `SELECT pv.id, MAX(0, COALESCE(i.stock_quantity - i.reserved_quantity, 0)) AS available_stock
         FROM product_variants pv
         JOIN products p ON p.id = pv.product_id
         LEFT JOIN inventory i ON i.variant_id = pv.id
         WHERE pv.id = ? AND pv.is_active = 1 AND p.is_published = 1`
      )
      .get(req.body.variantId) as { id: string; available_stock: number } | undefined;

    if (!variant) {
      res.status(404).json({ error: 'Product variant not found' });
      return;
    }

    const existingItem = db
      .prepare('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND variant_id = ?')
      .get(cartId, variant.id) as { id: string; quantity: number } | undefined;

    const nextQty = (existingItem?.quantity || 0) + req.body.quantity;
    if (nextQty > variant.available_stock) {
      res.status(400).json({
        error: `Only ${variant.available_stock} unit(s) currently available in stock.`,
      });
      return;
    }

    if (existingItem) {
      db.prepare(
        `UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(nextQty, existingItem.id);
    } else {
      db.prepare(
        `INSERT INTO cart_items (id, cart_id, variant_id, quantity) VALUES (?, ?, ?, ?)`
      ).run(crypto.randomUUID(), cartId, variant.id, nextQty);
    }

    res.status(201).json(buildCartSummary(cartId));
  }
);

cartRouter.patch(
  '/items/:id',
  validateBody(z.object({ quantity: z.number().int().min(0).max(20) })),
  (req, res) => {
    const db = getDb();
    const cartId = getOrCreateCartId(req, res);

    const itemId = paramStr(req.params.id);
    if (req.body.quantity === 0) {
      db.prepare('DELETE FROM cart_items WHERE id = ? AND cart_id = ?').run(itemId, cartId);
      res.json(buildCartSummary(cartId));
      return;
    }

    const item = db
      .prepare(
        `SELECT ci.id, MAX(0, COALESCE(i.stock_quantity - i.reserved_quantity, 0)) AS available_stock
         FROM cart_items ci
         LEFT JOIN inventory i ON i.variant_id = ci.variant_id
         WHERE ci.id = ? AND ci.cart_id = ?`
      )
      .get(itemId, cartId) as { id: string; available_stock: number } | undefined;

    if (!item) {
      res.status(404).json({ error: 'Cart item not found' });
      return;
    }

    if (req.body.quantity > item.available_stock) {
      res.status(400).json({ error: `Only ${item.available_stock} unit(s) available.` });
      return;
    }

    db.prepare(`UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?`).run(
      req.body.quantity,
      item.id
    );
    res.json(buildCartSummary(cartId));
  }
);

cartRouter.delete('/items/:id', (req, res) => {
  const db = getDb();
  const cartId = getOrCreateCartId(req, res);
  db.prepare('DELETE FROM cart_items WHERE id = ? AND cart_id = ?').run(
    paramStr(req.params.id),
    cartId
  );
  res.json(buildCartSummary(cartId));
});

cartRouter.post(
  '/coupon',
  validateBody(z.object({ code: z.string().min(2).max(40) })),
  (req, res) => {
    const db = getDb();
    const cartId = getOrCreateCartId(req, res);
    const code = req.body.code.trim().toUpperCase();

    const coupon = db
      .prepare('SELECT code, min_order_paise, is_active FROM coupons WHERE code = ?')
      .get(code) as { code: string; min_order_paise: number; is_active: number } | undefined;

    if (!coupon || coupon.is_active !== 1) {
      res.status(400).json({ error: 'Invalid or inactive coupon code.' });
      return;
    }

    const summary = buildCartSummary(cartId);
    if (summary.subtotalPaise < coupon.min_order_paise) {
      res.status(400).json({
        error: `Minimum order of ₹${(coupon.min_order_paise / 100).toLocaleString(
          'en-IN'
        )} required for ${coupon.code}.`,
      });
      return;
    }

    db.prepare(`UPDATE carts SET coupon_code = ?, updated_at = datetime('now') WHERE id = ?`).run(
      coupon.code,
      cartId
    );
    res.json(buildCartSummary(cartId));
  }
);

cartRouter.delete('/coupon', (req, res) => {
  const db = getDb();
  const cartId = getOrCreateCartId(req, res);
  db.prepare(`UPDATE carts SET coupon_code = NULL, updated_at = datetime('now') WHERE id = ?`).run(
    cartId
  );
  res.json(buildCartSummary(cartId));
});
