import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { getDb } from '../db/sqlite.js';
import { hasAnyRole, requireAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { paramStr, sanitizePlainText, validateBody } from '../middleware/validate.js';
import { writeAuditLog } from '../services/audit.js';
import {
  createRazorpayOrder,
  signSimulatedTestPayment,
  verifyRazorpaySignature,
} from '../services/razorpay.js';
import { buildCartSummary, getOrCreateCartId } from './cart.js';

export const ordersRouter = Router();

const checkoutLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 25,
  keyPrefix: 'checkout',
});

const checkoutSchema = z.object({
  customerName: z.string().min(2).max(100),
  customerEmail: z.string().email().max(160),
  customerPhone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  address: z.object({
    line1: z.string().min(4).max(200),
    line2: z.string().max(200).optional(),
    city: z.string().min(2).max(80),
    state: z.string().min(2).max(80),
    pincode: z.string().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian pincode'),
  }),
  shippingMethod: z.enum(['standard', 'express']).default('standard'),
  paymentMethod: z.enum(['razorpay', 'cod']),
});

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `NK-${datePart}-${rand}`;
}

function finalizePaidOrConfirmedOrder(params: {
  orderId: string;
  userId: string | null;
  customerId: string;
  totalPaise: number;
  cartId: string | null;
  couponCode: string | null;
}) {
  const db = getDb();
  const items = db
    .prepare('SELECT variant_id, quantity FROM order_items WHERE order_id = ?')
    .all(params.orderId) as Array<{ variant_id: string | null; quantity: number }>;

  for (const item of items) {
    if (!item.variant_id) continue;
    db.prepare(
      `UPDATE inventory
       SET stock_quantity = MAX(0, stock_quantity - ?),
           reserved_quantity = MAX(0, reserved_quantity - ?),
           updated_at = datetime('now')
       WHERE variant_id = ?`
    ).run(item.quantity, item.quantity, item.variant_id);

    db.prepare(
      `INSERT INTO inventory_movements (id, variant_id, delta, reason, reference_id, actor_id, notes)
       VALUES (?, ?, ?, 'order_fulfilled', ?, ?, 'Order confirmed')`
    ).run(crypto.randomUUID(), item.variant_id, -item.quantity, params.orderId, params.userId);
  }

  db.prepare(
    `UPDATE customers
     SET total_orders = total_orders + 1,
         lifetime_value_paise = lifetime_value_paise + ?,
         last_order_at = datetime('now'),
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(params.totalPaise, params.customerId);

  if (params.couponCode) {
    db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE code = ?').run(
      params.couponCode
    );
  }

  if (params.cartId) {
    db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(params.cartId);
    db.prepare('UPDATE carts SET coupon_code = NULL WHERE id = ?').run(params.cartId);
  }
}

ordersRouter.get('/pincode/:pincode', (req, res) => {
  const pin = req.params.pincode.trim();
  if (!/^[1-9][0-9]{5}$/.test(pin)) {
    res.status(400).json({ deliverable: false, error: 'Invalid 6-digit Indian pincode.' });
    return;
  }
  const firstDigit = Number(pin[0]);
  const estimatedDays = firstDigit <= 3 ? '2–4 working days' : '3–6 working days';
  res.json({
    deliverable: true,
    pincode: pin,
    codEligible: true,
    estimatedDispatch: '1–3 working days',
    estimatedDelivery: estimatedDays,
  });
});

ordersRouter.post('/checkout', checkoutLimiter, validateBody(checkoutSchema), async (req, res) => {
  const db = getDb();
  const cartId = getOrCreateCartId(req, res);
  const summary = buildCartSummary(cartId);

  if (summary.items.length === 0) {
    res.status(400).json({ error: 'Your cart is empty.' });
    return;
  }

  for (const item of summary.items) {
    if (item.quantity > item.availableStock) {
      res.status(400).json({
        error: `${item.productName} (${item.variantTitle}) only has ${item.availableStock} in stock.`,
      });
      return;
    }
  }

  const shippingRow = db
    .prepare("SELECT value_json FROM store_settings WHERE key = 'shipping_tax'")
    .get() as { value_json: string } | undefined;
  const shippingCfg = shippingRow
    ? (JSON.parse(shippingRow.value_json) as {
        freeShippingThresholdPaise: number;
        standardShippingPaise: number;
        expressShippingPaise: number;
        codFeePaise: number;
      })
    : {
        freeShippingThresholdPaise: 149900,
        standardShippingPaise: 7900,
        expressShippingPaise: 14900,
        codFeePaise: 4900,
      };

  const afterDiscount = Math.max(0, summary.subtotalPaise - summary.discountPaise);
  let shippingPaise =
    req.body.shippingMethod === 'express'
      ? shippingCfg.expressShippingPaise
      : afterDiscount >= shippingCfg.freeShippingThresholdPaise
      ? 0
      : shippingCfg.standardShippingPaise;

  if (req.body.paymentMethod === 'cod') {
    shippingPaise += shippingCfg.codFeePaise;
  }

  const totalPaise = afterDiscount + shippingPaise;
  const orderId = crypto.randomUUID();
  const orderNumber = generateOrderNumber();
  const customerEmail = req.body.customerEmail.trim().toLowerCase();
  const customerName = sanitizePlainText(req.body.customerName);
  const customerPhone = req.body.customerPhone.trim();

  // Upsert customer record
  let customer = db.prepare('SELECT id FROM customers WHERE email = ?').get(customerEmail) as
    | { id: string }
    | undefined;
  const customerId = customer?.id || crypto.randomUUID();

  db.exec('BEGIN');
  try {
    if (!customer) {
      db.prepare(
        `INSERT INTO customers (id, user_id, full_name, email, phone, city, state)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        customerId,
        req.user?.id ?? null,
        customerName,
        customerEmail,
        customerPhone,
        sanitizePlainText(req.body.address.city),
        sanitizePlainText(req.body.address.state)
      );
    } else {
      db.prepare(
        `UPDATE customers SET full_name = ?, phone = ?, city = ?, state = ?, user_id = COALESCE(user_id, ?), updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        customerName,
        customerPhone,
        sanitizePlainText(req.body.address.city),
        sanitizePlainText(req.body.address.state),
        req.user?.id ?? null,
        customerId
      );
    }

    const isCod = req.body.paymentMethod === 'cod';
    db.prepare(
      `INSERT INTO orders (
        id, order_number, user_id, customer_id, customer_name, customer_email, customer_phone,
        shipping_address_json, shipping_method, payment_method, payment_status, order_status,
        coupon_code, subtotal_paise, discount_paise, shipping_paise, tax_paise, total_paise
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
    ).run(
      orderId,
      orderNumber,
      req.user?.id ?? null,
      customerId,
      customerName,
      customerEmail,
      customerPhone,
      JSON.stringify({
        line1: sanitizePlainText(req.body.address.line1),
        line2: req.body.address.line2 ? sanitizePlainText(req.body.address.line2) : '',
        city: sanitizePlainText(req.body.address.city),
        state: sanitizePlainText(req.body.address.state),
        pincode: req.body.address.pincode.trim(),
      }),
      req.body.shippingMethod,
      req.body.paymentMethod,
      isCod ? 'cod_pending' : 'pending',
      isCod ? 'confirmed' : 'pending',
      summary.appliedCoupon?.code ?? null,
      summary.subtotalPaise,
      summary.discountPaise,
      shippingPaise,
      totalPaise
    );

    for (const item of summary.items) {
      db.prepare(
        `INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, variant_title, sku, unit_price_paise, quantity, line_total_paise)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        orderId,
        item.productId,
        item.variantId,
        item.productName,
        item.variantTitle,
        item.sku,
        item.salePricePaise,
        item.quantity,
        item.lineTotalPaise
      );

      db.prepare(
        `UPDATE inventory SET reserved_quantity = reserved_quantity + ?, updated_at = datetime('now') WHERE variant_id = ?`
      ).run(item.quantity, item.variantId);
    }

    db.prepare(`INSERT INTO shipments (id, order_id, status) VALUES (?, ?, 'pending')`).run(
      crypto.randomUUID(),
      orderId
    );

    if (isCod) {
      db.prepare(
        `INSERT INTO payments (id, order_id, provider, amount_paise, currency, status)
         VALUES (?, ?, 'cod', ?, 'INR', 'authorized')`
      ).run(crypto.randomUUID(), orderId, totalPaise);

      finalizePaidOrConfirmedOrder({
        orderId,
        userId: req.user?.id ?? null,
        customerId,
        totalPaise,
        cartId,
        couponCode: summary.appliedCoupon?.code ?? null,
      });
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  if (req.body.paymentMethod === 'cod') {
    res.status(201).json({
      orderId,
      orderNumber,
      paymentMethod: 'cod',
      paymentStatus: 'cod_pending',
      orderStatus: 'confirmed',
      totalPaise,
    });
    return;
  }

  // Create Razorpay order (always leaves order pending until HMAC signature verification succeeds)
  const rzpOrder = await createRazorpayOrder({
    amountPaise: totalPaise,
    receipt: orderNumber,
  });

  db.prepare(
    `INSERT INTO payments (id, order_id, provider, provider_order_id, amount_paise, currency, status, raw_meta_json)
     VALUES (?, ?, 'razorpay', ?, ?, 'INR', 'created', ?)`
  ).run(
    crypto.randomUUID(),
    orderId,
    rzpOrder.providerOrderId,
    totalPaise,
    JSON.stringify({ mode: rzpOrder.mode })
  );

  res.status(201).json({
    orderId,
    orderNumber,
    paymentMethod: 'razorpay',
    paymentStatus: 'pending',
    orderStatus: 'pending',
    totalPaise,
    razorpay: rzpOrder,
  });
});

ordersRouter.post(
  '/:id/verify-razorpay',
  validateBody(
    z.object({
      razorpayOrderId: z.string().min(4),
      razorpayPaymentId: z.string().min(4),
      razorpaySignature: z.string().min(8),
    })
  ),
  (req, res) => {
    const db = getDb();
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(paramStr(req.params.id)) as
      | {
          id: string;
          order_number: string;
          user_id: string | null;
          customer_id: string;
          total_paise: number;
          payment_status: string;
          coupon_code: string | null;
        }
      | undefined;

    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    const payment = db
      .prepare('SELECT * FROM payments WHERE order_id = ? AND provider_order_id = ?')
      .get(order.id, req.body.razorpayOrderId) as { id: string; status: string } | undefined;

    if (!payment) {
      res.status(400).json({ error: 'Payment record mismatch for this order.' });
      return;
    }

    const isValid = verifyRazorpaySignature({
      razorpayOrderId: req.body.razorpayOrderId,
      razorpayPaymentId: req.body.razorpayPaymentId,
      razorpaySignature: req.body.razorpaySignature,
    });

    if (!isValid) {
      db.prepare(
        `UPDATE payments SET status = 'failed', signature_verified = 0, updated_at = datetime('now') WHERE id = ?`
      ).run(payment.id);
      db.prepare(
        `UPDATE orders SET payment_status = 'failed', updated_at = datetime('now') WHERE id = ?`
      ).run(order.id);
      res.status(400).json({ error: 'Payment signature verification failed. Payment not confirmed.' });
      return;
    }

    if (order.payment_status === 'paid') {
      res.json({ ok: true, orderNumber: order.order_number, paymentStatus: 'paid', orderStatus: 'confirmed' });
      return;
    }

    const cartId = getOrCreateCartId(req, res);

    db.exec('BEGIN');
    try {
      db.prepare(
        `UPDATE payments
         SET provider_payment_id = ?, signature_verified = 1, status = 'captured', updated_at = datetime('now')
         WHERE id = ?`
      ).run(req.body.razorpayPaymentId, payment.id);

      db.prepare(
        `UPDATE orders
         SET payment_status = 'paid', order_status = 'confirmed', updated_at = datetime('now')
         WHERE id = ?`
      ).run(order.id);

      finalizePaidOrConfirmedOrder({
        orderId: order.id,
        userId: order.user_id,
        customerId: order.customer_id,
        totalPaise: order.total_paise,
        cartId,
        couponCode: order.coupon_code,
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    writeAuditLog({
      actorId: req.user?.id ?? order.user_id,
      action: 'razorpay_payment_verified',
      entityType: 'orders',
      entityId: order.id,
      details: { orderNumber: order.order_number, paymentId: req.body.razorpayPaymentId },
      ipAddress: req.ip || null,
    });

    res.json({
      ok: true,
      orderNumber: order.order_number,
      paymentStatus: 'paid',
      orderStatus: 'confirmed',
    });
  }
);

// Test-mode simulator signature generator (ONLY works when RAZORPAY_KEY_SECRET is unset)
ordersRouter.post('/:id/simulate-test-payment', (req, res) => {
  if (config.razorpayKeySecret) {
    res.status(403).json({ error: 'Test simulator disabled when live/secret Razorpay key is set.' });
    return;
  }
  const db = getDb();
  const orderId = paramStr(req.params.id);
  const payment = db
    .prepare("SELECT provider_order_id FROM payments WHERE order_id = ? AND provider = 'razorpay'")
    .get(orderId) as { provider_order_id: string } | undefined;
  if (!payment?.provider_order_id) {
    res.status(404).json({ error: 'Pending Razorpay payment not found for order.' });
    return;
  }
  const paymentId = `pay_test_${crypto.randomBytes(6).toString('hex')}`;
  const signature = signSimulatedTestPayment(payment.provider_order_id, paymentId);
  res.json({
    razorpayOrderId: payment.provider_order_id,
    razorpayPaymentId: paymentId,
    razorpaySignature: signature,
  });
});

ordersRouter.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const orders = db
    .prepare(
      `SELECT o.*, s.status AS shipment_status, s.courier_partner, s.tracking_number, s.tracking_url
       FROM orders o
       LEFT JOIN shipments s ON s.order_id = o.id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`
    )
    .all(req.user!.id);
  res.json({ orders });
});

ordersRouter.get('/:orderNumber', requireAuth, (req, res) => {
  const db = getDb();
  const orderNumber = paramStr(req.params.orderNumber);
  const order = db
    .prepare(
      `SELECT o.*, s.status AS shipment_status, s.courier_partner, s.tracking_number, s.tracking_url
       FROM orders o
       LEFT JOIN shipments s ON s.order_id = o.id
       WHERE o.order_number = ? OR o.id = ?`
    )
    .get(orderNumber, orderNumber) as
    | {
        id: string;
        user_id: string | null;
        shipping_address_json: string;
        [key: string]: unknown;
      }
    | undefined;

  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const isStaff = hasAnyRole(req.user, ['super_admin', 'admin', 'order_manager']);
  if (!isStaff && order.user_id !== req.user!.id) {
    res.status(403).json({ error: 'You are not authorized to view this order.' });
    return;
  }

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  const payment = db
    .prepare(
      'SELECT id, provider, provider_order_id, provider_payment_id, signature_verified, amount_paise, status, created_at FROM payments WHERE order_id = ?'
    )
    .get(order.id);

  res.json({
    order: {
      ...order,
      shippingAddress: JSON.parse(order.shipping_address_json),
    },
    items,
    payment,
  });
});

ordersRouter.post(
  '/:id/cancel',
  requireAuth,
  validateBody(z.object({ reason: z.string().min(3).max(400) })),
  (req, res) => {
    const db = getDb();
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(paramStr(req.params.id)) as
      | {
          id: string;
          user_id: string | null;
          order_status: string;
          payment_status: string;
        }
      | undefined;

    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    const isStaff = hasAnyRole(req.user, ['super_admin', 'admin', 'order_manager']);
    if (!isStaff && order.user_id !== req.user!.id) {
      res.status(403).json({ error: 'You are not authorized to cancel this order.' });
      return;
    }

    if (['shipped', 'delivered', 'cancelled', 'refunded'].includes(order.order_status)) {
      res.status(400).json({ error: `Cannot cancel order in status: ${order.order_status}` });
      return;
    }

    const items = db
      .prepare('SELECT variant_id, quantity FROM order_items WHERE order_id = ?')
      .all(order.id) as Array<{ variant_id: string | null; quantity: number }>;

    db.exec('BEGIN');
    try {
      const nextRefund = order.payment_status === 'paid' ? 'requested' : 'none';
      db.prepare(
        `UPDATE orders
         SET order_status = 'cancelled', cancellation_reason = ?, refund_status = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(sanitizePlainText(req.body.reason), nextRefund, order.id);

      for (const item of items) {
        if (!item.variant_id) continue;
        if (order.order_status === 'pending') {
          db.prepare(
            `UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?), updated_at = datetime('now') WHERE variant_id = ?`
          ).run(item.quantity, item.variant_id);
        } else {
          db.prepare(
            `UPDATE inventory SET stock_quantity = stock_quantity + ?, updated_at = datetime('now') WHERE variant_id = ?`
          ).run(item.quantity, item.variant_id);
          db.prepare(
            `INSERT INTO inventory_movements (id, variant_id, delta, reason, reference_id, actor_id, notes)
             VALUES (?, ?, ?, 'order_released', ?, ?, 'Order cancelled')`
          ).run(crypto.randomUUID(), item.variant_id, item.quantity, order.id, req.user!.id);
        }
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.json({ ok: true, orderStatus: 'cancelled' });
  }
);
