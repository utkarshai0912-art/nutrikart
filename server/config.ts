import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// Load workspace .env automatically when not running inside Vitest
if (process.env.VITEST !== 'true') {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

const ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
const ephemeralDevPepper = crypto.randomBytes(16).toString('hex');

const isProd = process.env.NODE_ENV === 'production';

if (isProd && !process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET environment variable is required in production');
}

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  forceHttps: process.env.FORCE_HTTPS === 'true' || isProd,
  port: Number(process.env.PORT || 3001),
  appUrl: process.env.APP_URL || 'http://localhost:3001',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  sqlitePath: process.env.SQLITE_PATH || path.resolve(process.cwd(), 'data/nutrikart.sqlite'),
  supabaseUrl: (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, ''),
  supabaseAnonKey: (process.env.SUPABASE_ANON_KEY || '').trim(),
  supabaseServiceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
  sessionSecret: process.env.SESSION_SECRET || ephemeralDevSecret,
  passwordPepper: process.env.PASSWORD_PEPPER || ephemeralDevPepper,
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_nutrikart_sim',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  aiProvider: (process.env.AI_PROVIDER || 'grounded-local') as
    | 'grounded-local'
    | 'openai-compatible'
    | 'gemini'
    | 'anthropic',
  aiModel: process.env.AI_MODEL || 'nutrikart-grounded-v1',
  aiApiKey: process.env.AI_API_KEY || '',
  aiBaseUrl: process.env.AI_BASE_URL || '',
};
