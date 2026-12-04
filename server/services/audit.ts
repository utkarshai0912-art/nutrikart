import crypto from 'node:crypto';
import { getDb } from '../db/sqlite.js';

export interface AuditEntry {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
}

export function writeAuditLog(entry: AuditEntry): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, actor_email, action, entity_type, entity_id, details_json, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    entry.actorId ?? null,
    entry.actorEmail ?? null,
    entry.action,
    entry.entityType,
    entry.entityId ?? null,
    entry.details ? JSON.stringify(entry.details) : null,
    entry.ipAddress ?? null
  );
}
