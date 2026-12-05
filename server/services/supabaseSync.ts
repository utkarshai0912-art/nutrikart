import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { getDb } from '../db/sqlite.js';

const STORAGE_BUCKET = 'nutrikart-media';

export function isSupabaseConfigured(): boolean {
  return Boolean(config.supabaseUrl && config.supabaseServiceRoleKey);
}

export function getSupabaseStatus() {
  const configured = isSupabaseConfigured();
  let projectRef: string | null = null;
  if (config.supabaseUrl) {
    try {
      const host = new URL(config.supabaseUrl).hostname;
      projectRef = host.split('.')[0] || null;
    } catch {
      projectRef = null;
    }
  }
  return {
    configured,
    supabaseUrlSet: Boolean(config.supabaseUrl),
    serviceRoleKeySet: Boolean(config.supabaseServiceRoleKey),
    projectRef,
    message: configured
      ? `Connected to Supabase project (${projectRef || 'custom'}) — admin writes mirror to PostgreSQL & Storage.`
      : 'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are empty in .env — admin writes are stored in local SQLite until configured.',
  };
}

function supabaseHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: config.supabaseServiceRoleKey,
    Authorization: `Bearer ${config.supabaseServiceRoleKey}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

function parseJsonSafe(raw: unknown, fallback: unknown = null) {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function toBool(v: unknown): boolean {
  return v === 1 || v === true;
}

function serializeForSupabase(table: string, row: Record<string, unknown>): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...row };
  switch (table) {
    case 'profiles':
      copy.is_active = toBool(row.is_active);
      break;
    case 'categories':
      copy.is_active = toBool(row.is_active);
      break;
    case 'brands':
      copy.is_featured = toBool(row.is_featured);
      copy.is_active = toBool(row.is_active);
      break;
    case 'products':
      copy.goal_tags = parseJsonSafe(row.goal_tags_json, []);
      delete copy.goal_tags_json;
      copy.nutrition_facts_json = parseJsonSafe(row.nutrition_facts_json, null);
      copy.is_published = toBool(row.is_published);
      copy.is_best_seller = toBool(row.is_best_seller);
      copy.is_new_arrival = toBool(row.is_new_arrival);
      copy.is_featured = toBool(row.is_featured);
      break;
    case 'product_variants':
      copy.is_default = toBool(row.is_default);
      copy.is_active = toBool(row.is_active);
      break;
    case 'product_images':
      copy.is_primary = toBool(row.is_primary);
      break;
    case 'coupons':
      copy.is_active = toBool(row.is_active);
      break;
    case 'customers':
      copy.tags = parseJsonSafe(row.tags_json, []);
      delete copy.tags_json;
      break;
    case 'orders':
      copy.shipping_address_json = parseJsonSafe(row.shipping_address_json, {});
      break;
    case 'payments':
      copy.signature_verified = toBool(row.signature_verified);
      copy.raw_meta_json = parseJsonSafe(row.raw_meta_json, null);
      break;
    case 'reviews':
      copy.is_verified_purchase = toBool(row.is_verified_purchase);
      copy.is_approved = toBool(row.is_approved);
      break;
    case 'crm_leads':
      copy.consent_captured = toBool(row.consent_captured);
      break;
    case 'crm_activities':
      copy.metadata_json = parseJsonSafe(row.metadata_json, null);
      break;
    case 'chat_conversations':
      copy.consent_to_log = toBool(row.consent_to_log);
      copy.human_handoff_requested = toBool(row.human_handoff_requested);
      break;
    case 'chat_messages':
      copy.recommended_product_ids = parseJsonSafe(row.recommended_product_ids_json, []);
      delete copy.recommended_product_ids_json;
      break;
    case 'ai_knowledge_base':
      copy.is_active = toBool(row.is_active);
      break;
    case 'store_settings':
      copy.value_json = parseJsonSafe(row.value_json, {});
      break;
    case 'audit_logs':
      copy.details_json = parseJsonSafe(row.details_json, null);
      break;
    default:
      break;
  }
  return copy;
}

const TABLE_CONFLICT_COL: Record<string, string> = {
  store_settings: 'key',
};

export async function syncTableRows(table: string, rows: Array<Record<string, unknown>>): Promise<void> {
  if (!isSupabaseConfigured() || rows.length === 0) return;
  const payload = rows.map((r) => serializeForSupabase(table, r));
  const conflictCol = TABLE_CONFLICT_COL[table] || 'id';
  const res = await fetch(`${config.supabaseUrl}/rest/v1/${table}?on_conflict=${conflictCol}`, {
    method: 'POST',
    headers: supabaseHeaders({
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase sync failed on ${table} (${res.status}): ${text}`);
  }
}

export async function syncRowByKey(table: string, col: string, value: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const db = getDb();
  const row = db.prepare(`SELECT * FROM ${table} WHERE ${col} = ?`).get(value) as
    | Record<string, unknown>
    | undefined;
  if (!row) return;
  await syncTableRows(table, [row]);
}

export async function deleteInSupabase(table: string, col: string, value: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const url = `${config.supabaseUrl}/rest/v1/${table}?${encodeURIComponent(col)}=eq.${encodeURIComponent(value)}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: supabaseHeaders(),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase delete failed on ${table} (${res.status}): ${text}`);
  }
}

export function mirrorSync(fn: () => Promise<void>): void {
  if (!isSupabaseConfigured()) return;
  void fn().catch((err) => {
    console.warn('[supabase-sync]', err instanceof Error ? err.message : err);
  });
}

const SYNC_ORDER = [
  'profiles',
  'user_roles',
  'categories',
  'brands',
  'products',
  'product_variants',
  'product_images',
  'inventory',
  'inventory_movements',
  'coupons',
  'customers',
  'orders',
  'order_items',
  'payments',
  'shipments',
  'reviews',
  'crm_leads',
  'crm_notes',
  'crm_tasks',
  'crm_activities',
  'chat_conversations',
  'chat_messages',
  'ai_knowledge_base',
  'store_settings',
  'audit_logs',
];

export async function syncAllAdminTablesToSupabase(): Promise<{
  ok: boolean;
  configured: boolean;
  syncedCounts: Record<string, number>;
  errors: string[];
}> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      configured: false,
      syncedCounts: {},
      errors: [
        'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are empty in .env. Configure them and run supabase/migrations/0001_initial_schema.sql in Supabase first.',
      ],
    };
  }

  const db = getDb();
  const syncedCounts: Record<string, number> = {};
  const errors: string[] = [];

  for (const table of SYNC_ORDER) {
    try {
      const rows = db.prepare(`SELECT * FROM ${table}`).all() as Array<Record<string, unknown>>;
      if (rows.length > 0) {
        await syncTableRows(table, rows);
      }
      syncedCounts[table] = rows.length;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : `Failed syncing ${table}`);
    }
  }

  return {
    ok: errors.length === 0,
    configured: true,
    syncedCounts,
    errors,
  };
}

export function detectImageMimeFromMagicBytes(buf: Buffer): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export async function saveAndMirrorUploadedImage(params: {
  baseName: string;
  buffer: Buffer;
  detectedMime: 'image/png' | 'image/jpeg' | 'image/webp';
}): Promise<{ imageUrl: string; storage: 'supabase' | 'local'; byteSize: number }> {
  const safeBase =
    params.baseName
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'product';
  const idPart = crypto.randomBytes(5).toString('hex');
  const uploadsDir = path.resolve(process.cwd(), 'public/images/uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });

  let finalFilename = `${safeBase}-${idPart}.webp`;
  let finalBuf = params.buffer;
  let finalMime = 'image/webp';

  const ext = params.detectedMime === 'image/png' ? 'png' : params.detectedMime === 'image/jpeg' ? 'jpg' : 'webp';
  const tmpRaw = path.join('/tmp', `${safeBase}-${idPart}.${ext}`);
  const outLocal = path.join(uploadsDir, finalFilename);

  try {
    fs.writeFileSync(tmpRaw, params.buffer);
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        tmpRaw,
        '-vf',
        "scale='min(900,iw)':'min(900,ih)':force_original_aspect_ratio=decrease",
        '-c:v',
        'libwebp',
        '-quality',
        '84',
        outLocal,
      ],
      { stdio: 'ignore' }
    );
    finalBuf = fs.readFileSync(outLocal);
  } catch {
    finalFilename = `${safeBase}-${idPart}.${ext}`;
    finalMime = params.detectedMime;
    fs.writeFileSync(path.join(uploadsDir, finalFilename), params.buffer);
  } finally {
    if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
  }

  const localUrl = `/images/uploads/${finalFilename}`;

  if (isSupabaseConfigured()) {
    try {
      await fetch(`${config.supabaseUrl}/storage/v1/bucket`, {
        method: 'POST',
        headers: supabaseHeaders(),
        body: JSON.stringify({ id: STORAGE_BUCKET, name: STORAGE_BUCKET, public: true }),
      }).catch(() => {});

      const uploadRes = await fetch(
        `${config.supabaseUrl}/storage/v1/object/${STORAGE_BUCKET}/${finalFilename}`,
        {
          method: 'POST',
          headers: {
            apikey: config.supabaseServiceRoleKey,
            Authorization: `Bearer ${config.supabaseServiceRoleKey}`,
            'Content-Type': finalMime,
            'x-upsert': 'true',
          },
          body: new Uint8Array(finalBuf),
        }
      );

      if (uploadRes.ok) {
        return {
          imageUrl: `${config.supabaseUrl}/storage/v1/object/public/${STORAGE_BUCKET}/${finalFilename}`,
          storage: 'supabase',
          byteSize: finalBuf.length,
        };
      }
    } catch (err) {
      console.warn('[supabase-storage]', err instanceof Error ? err.message : err);
    }
  }

  return {
    imageUrl: localUrl,
    storage: 'local',
    byteSize: finalBuf.length,
  };
}
