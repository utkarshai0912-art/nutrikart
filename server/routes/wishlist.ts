import crypto from 'node:crypto';
import { Router } from 'express';
import { getDb } from '../db/sqlite.js';
import { requireAuth } from '../middleware/auth.js';
import { paramStr } from '../middleware/validate.js';

export const wishlistRouter = Router();

function ensureWishlist(userId: string): string {
  const db = getDb();
  const row = db.prepare('SELECT id FROM wishlists WHERE user_id = ?').get(userId) as
    | { id: string }
    | undefined;
  if (row) return row.id;
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO wishlists (id, user_id) VALUES (?, ?)').run(id, userId);
  return id;
}

wishlistRouter.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const wishlistId = ensureWishlist(req.user!.id);
  const items = db
    .prepare(
      `SELECT
        wi.product_id, p.slug, p.name, b.name AS brand_name,
        pv.id AS default_variant_id, pv.sale_price_paise, pv.mrp_paise,
        COALESCE(pi.image_url, '/images/prod-whey-mb.svg') AS image_url
       FROM wishlist_items wi
       JOIN products p ON p.id = wi.product_id
       JOIN brands b ON b.id = p.brand_id
       JOIN product_variants pv ON pv.product_id = p.id AND pv.is_default = 1
       LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
       WHERE wi.wishlist_id = ?
       ORDER BY wi.created_at DESC`
    )
    .all(wishlistId);

  res.json({ items });
});

wishlistRouter.post('/:productId', requireAuth, (req, res) => {
  const db = getDb();
  const wishlistId = ensureWishlist(req.user!.id);
  const productId = paramStr(req.params.productId);
  const exists = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!exists) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  db.prepare(
    `INSERT INTO wishlist_items (id, wishlist_id, product_id) VALUES (?, ?, ?) ON CONFLICT(wishlist_id, product_id) DO NOTHING`
  ).run(crypto.randomUUID(), wishlistId, productId);

  res.status(201).json({ ok: true });
});

wishlistRouter.delete('/:productId', requireAuth, (req, res) => {
  const db = getDb();
  const wishlistId = ensureWishlist(req.user!.id);
  db.prepare('DELETE FROM wishlist_items WHERE wishlist_id = ? AND product_id = ?').run(
    wishlistId,
    paramStr(req.params.productId)
  );
  res.json({ ok: true });
});
