import crypto from 'node:crypto';
import { getDb, runMigrations, closeDb } from '../server/db/sqlite.js';
import { hashPassword, type AppRole } from '../server/middleware/auth.js';

/**
 * CLI-only admin/staff provisioning script.
 * Never hardcodes passwords or exposes public admin signup.
 *
 * Usage:
 *   PROVISION_ADMIN_EMAIL=admin@nutrikart.co.in \
 *   PROVISION_ADMIN_NAME="Admin User" \
 *   PROVISION_ADMIN_PASSWORD="strong-password" \
 *   PROVISION_ROLE=super_admin \
 *   npm run provision:admin
 */
const email = (process.env.PROVISION_ADMIN_EMAIL || '').trim().toLowerCase();
const fullName = (process.env.PROVISION_ADMIN_NAME || 'NutriKart Admin').trim();
const password = process.env.PROVISION_ADMIN_PASSWORD || '';
const role = (process.env.PROVISION_ROLE || 'super_admin') as AppRole;

const allowedRoles: AppRole[] = ['super_admin', 'admin', 'crm_staff', 'order_manager'];

if (!email || !password || password.length < 10) {
  console.error(
    'Error: Provide PROVISION_ADMIN_EMAIL and PROVISION_ADMIN_PASSWORD (min 10 chars).'
  );
  process.exit(1);
}

if (!allowedRoles.includes(role)) {
  console.error(`Error: PROVISION_ROLE must be one of ${allowedRoles.join(', ')}`);
  process.exit(1);
}

runMigrations();
const db = getDb();

const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(email) as
  | { id: string }
  | undefined;

const userId = existing?.id || crypto.randomUUID();
const passwordHash = hashPassword(password);

db.exec('BEGIN');
try {
  if (existing) {
    db.prepare(
      `UPDATE profiles SET full_name = ?, password_hash = ?, is_active = 1, updated_at = datetime('now') WHERE id = ?`
    ).run(fullName, passwordHash, userId);
  } else {
    db.prepare(
      `INSERT INTO profiles (id, email, full_name, password_hash, is_active) VALUES (?, ?, ?, ?, 1)`
    ).run(userId, email, fullName, passwordHash);
  }

  db.prepare(
    `INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, ?) ON CONFLICT(user_id, role) DO NOTHING`
  ).run(crypto.randomUUID(), userId, role);

  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, actor_email, action, entity_type, entity_id, details_json)
     VALUES (?, ?, ?, 'admin_provisioned_cli', 'user_roles', ?, ?)`
  ).run(crypto.randomUUID(), userId, email, userId, JSON.stringify({ role }));

  db.exec('COMMIT');
  console.log(`Provisioned ${role} account for ${email} (${userId}).`);
} catch (err) {
  db.exec('ROLLBACK');
  throw err;
} finally {
  closeDb();
}
