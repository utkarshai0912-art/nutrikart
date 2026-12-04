import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/sqlite.js';
import { requireRoles } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { sanitizePlainText, validateBody } from '../middleware/validate.js';

export const analyticsRouter = Router();

const analyticsLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 120,
  keyPrefix: 'analytics',
});

const eventSchema = z.object({
  eventName: z.enum([
    'page_view',
    'product_view',
    'add_to_cart',
    'checkout_started',
    'purchase',
    'ai_chat_opened',
    'cta_click',
    'search',
  ]),
  path: z.string().min(1).max(200),
  sessionToken: z.string().max(100).optional(),
  metadata: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
});

analyticsRouter.post('/event', analyticsLimiter, validateBody(eventSchema), (req, res) => {
  const db = getDb();
  db.prepare(
    `INSERT INTO analytics_events (id, event_name, path, session_token, user_id, metadata_json)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    req.body.eventName,
    sanitizePlainText(req.body.path),
    req.body.sessionToken ? sanitizePlainText(req.body.sessionToken) : null,
    req.user?.id ?? null,
    req.body.metadata ? JSON.stringify(req.body.metadata) : null
  );
  res.status(201).json({ ok: true });
});

analyticsRouter.get(
  '/summary',
  requireRoles('super_admin', 'admin'),
  (_req, res) => {
    const db = getDb();
    const byEvent = db
      .prepare(
        `SELECT event_name, COUNT(*) AS count
         FROM analytics_events
         GROUP BY event_name
         ORDER BY count DESC`
      )
      .all();

    const topPages = db
      .prepare(
        `SELECT path, COUNT(*) AS views
         FROM analytics_events
         WHERE event_name = 'page_view'
         GROUP BY path
         ORDER BY views DESC
         LIMIT 10`
      )
      .all();

    res.json({ byEvent, topPages });
  }
);
