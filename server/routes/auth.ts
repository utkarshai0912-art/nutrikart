import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/sqlite.js';
import {
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  loadUserWithRoles,
  requireAuth,
  setSessionCookie,
  verifyPassword,
} from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { isBotSubmission, paramStr, sanitizePlainText, validateBody } from '../middleware/validate.js';
import { writeAuditLog } from '../services/audit.js';

export const authRouter = Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 40,
  keyPrefix: 'auth',
});

const signupSchema = z.object({
  email: z.string().email().max(160),
  fullName: z.string().min(2).max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number').optional(),
  password: z.string().min(8).max(128),
  website: z.string().max(200).optional(),
  formRenderedAt: z.number().optional(),
});

const loginSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(1).max(128),
});

const profileSchema = z.object({
  fullName: z.string().min(2).max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number').nullable().optional(),
});

const addressSchema = z.object({
  label: z.string().min(1).max(40).default('Home'),
  recipientName: z.string().min(2).max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  line1: z.string().min(4).max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian pincode'),
  isDefault: z.boolean().optional(),
});

authRouter.post('/signup', authLimiter, validateBody(signupSchema), (req, res) => {
  const botReason = isBotSubmission(req.body);
  if (botReason) {
    res.status(400).json({ error: botReason });
    return;
  }
  const db = getDb();
  const email = req.body.email.trim().toLowerCase();
  const fullName = sanitizePlainText(req.body.fullName);
  const phone = req.body.phone ? req.body.phone.trim() : null;

  const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(email) as
    | { id: string }
    | undefined;
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const userId = crypto.randomUUID();
  const passwordHash = hashPassword(req.body.password);

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO profiles (id, email, full_name, phone, password_hash, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`
    ).run(userId, email, fullName, phone, passwordHash);

    // Public signup ALWAYS assigns customer role only
    db.prepare(`INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, 'customer')`).run(
      crypto.randomUUID(),
      userId
    );

    db.prepare(`INSERT INTO wishlists (id, user_id) VALUES (?, ?)`).run(
      crypto.randomUUID(),
      userId
    );

    db.prepare(
      `INSERT INTO customers (id, user_id, full_name, email, phone)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET user_id = excluded.user_id, full_name = excluded.full_name, phone = COALESCE(excluded.phone, customers.phone)`
    ).run(crypto.randomUUID(), userId, fullName, email, phone);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const user = loadUserWithRoles(userId);
  const token = createSessionToken(userId);
  setSessionCookie(res, token);

  writeAuditLog({
    actorId: userId,
    actorEmail: email,
    action: 'customer_signup',
    entityType: 'profiles',
    entityId: userId,
    ipAddress: req.ip || null,
  });

  res.status(201).json({ user, token });
});

authRouter.post('/login', authLimiter, validateBody(loginSchema), (req, res) => {
  const db = getDb();
  const email = req.body.email.trim().toLowerCase();

  const row = db
    .prepare('SELECT id, password_hash, is_active FROM profiles WHERE email = ?')
    .get(email) as { id: string; password_hash: string; is_active: number } | undefined;

  if (!row || row.is_active !== 1 || !verifyPassword(req.body.password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const user = loadUserWithRoles(row.id);
  if (!user) {
    res.status(401).json({ error: 'Account unavailable.' });
    return;
  }

  const token = createSessionToken(user.id);
  setSessionCookie(res, token);

  writeAuditLog({
    actorId: user.id,
    actorEmail: user.email,
    action: 'user_login',
    entityType: 'profiles',
    entityId: user.id,
    ipAddress: req.ip || null,
  });

  res.json({ user, token });
});

authRouter.post('/logout', (req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

authRouter.get('/me', (req, res) => {
  if (!req.user) {
    res.json({ user: null });
    return;
  }
  res.json({ user: req.user });
});

authRouter.get('/admin-status', (_req, res) => {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM user_roles
       WHERE role IN ('super_admin', 'admin', 'crm_staff', 'order_manager')`
    )
    .get() as { cnt: number };
  res.json({ hasStaffAccount: row.cnt > 0 });
});

authRouter.patch('/profile', requireAuth, validateBody(profileSchema), (req, res) => {
  const db = getDb();
  const fullName = sanitizePlainText(req.body.fullName);
  const phone = req.body.phone ? req.body.phone.trim() : null;

  db.prepare(
    `UPDATE profiles SET full_name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(fullName, phone, req.user!.id);

  db.prepare(
    `UPDATE customers SET full_name = ?, phone = ?, updated_at = datetime('now') WHERE user_id = ?`
  ).run(fullName, phone, req.user!.id);

  const user = loadUserWithRoles(req.user!.id);
  res.json({ user });
});

authRouter.get('/addresses', requireAuth, (req, res) => {
  const db = getDb();
  const addresses = db
    .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC')
    .all(req.user!.id);
  res.json({ addresses });
});

authRouter.post('/addresses', requireAuth, validateBody(addressSchema), (req, res) => {
  const db = getDb();
  const id = crypto.randomUUID();

  db.exec('BEGIN');
  try {
    if (req.body.isDefault) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user!.id);
    }
    db.prepare(
      `INSERT INTO addresses (id, user_id, label, recipient_name, phone, line1, line2, city, state, pincode, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.user!.id,
      sanitizePlainText(req.body.label),
      sanitizePlainText(req.body.recipientName),
      req.body.phone.trim(),
      sanitizePlainText(req.body.line1),
      req.body.line2 ? sanitizePlainText(req.body.line2) : null,
      sanitizePlainText(req.body.city),
      sanitizePlainText(req.body.state),
      req.body.pincode.trim(),
      req.body.isDefault ? 1 : 0
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const created = db.prepare('SELECT * FROM addresses WHERE id = ?').get(id);
  res.status(201).json({ address: created });
});

authRouter.delete('/addresses/:id', requireAuth, (req, res) => {
  const db = getDb();
  const result = db
    .prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?')
    .run(paramStr(req.params.id), req.user!.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Address not found' });
    return;
  }
  res.json({ ok: true });
});

authRouter.post(
  '/password-reset/request',
  authLimiter,
  validateBody(z.object({ email: z.string().email() })),
  (req, res) => {
    const db = getDb();
    const email = req.body.email.trim().toLowerCase();
    const row = db.prepare('SELECT id FROM profiles WHERE email = ?').get(email) as
      | { id: string }
      | undefined;

    if (row) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      db.prepare(
        `UPDATE profiles SET reset_token_hash = ?, reset_token_expires_at = ? WHERE id = ?`
      ).run(tokenHash, expiresAt, row.id);

      writeAuditLog({
        actorId: row.id,
        actorEmail: email,
        action: 'password_reset_requested',
        entityType: 'profiles',
        entityId: row.id,
        ipAddress: req.ip || null,
      });

      // Only return token in non-production for automated testing/local dev without SMTP
      if (process.env.NODE_ENV !== 'production') {
        res.json({
          message: 'If that email exists, a password reset link has been issued.',
          devResetToken: rawToken,
        });
        return;
      }
    }

    res.json({
      message: 'If that email exists, a password reset link has been issued.',
    });
  }
);

authRouter.post(
  '/password-reset/confirm',
  authLimiter,
  validateBody(
    z.object({
      token: z.string().min(16),
      newPassword: z.string().min(8).max(128),
    })
  ),
  (req, res) => {
    const db = getDb();
    const tokenHash = crypto.createHash('sha256').update(req.body.token).digest('hex');
    const row = db
      .prepare(
        `SELECT id, email, reset_token_expires_at FROM profiles WHERE reset_token_hash = ?`
      )
      .get(tokenHash) as
      | { id: string; email: string; reset_token_expires_at: string | null }
      | undefined;

    if (
      !row ||
      !row.reset_token_expires_at ||
      new Date(row.reset_token_expires_at).getTime() < Date.now()
    ) {
      res.status(400).json({ error: 'Invalid or expired reset token.' });
      return;
    }

    const passwordHash = hashPassword(req.body.newPassword);
    db.prepare(
      `UPDATE profiles SET password_hash = ?, reset_token_hash = NULL, reset_token_expires_at = NULL, updated_at = datetime('now') WHERE id = ?`
    ).run(passwordHash, row.id);

    writeAuditLog({
      actorId: row.id,
      actorEmail: row.email,
      action: 'password_reset_completed',
      entityType: 'profiles',
      entityId: row.id,
      ipAddress: req.ip || null,
    });

    res.json({ ok: true });
  }
);
