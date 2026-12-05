import { handleStaticFallback } from './netlifyFallback';

const CART_SESSION_KEY = 'nk_cart_session_token';
const AUTH_TOKEN_KEY = 'nk_cross_origin_token';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function setCrossOriginToken(token: string | null): void {
  if (!API_BASE) return;
  try {
    if (token) sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    else sessionStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getCartSessionToken(): string {
  let token = localStorage.getItem(CART_SESSION_KEY);
  if (!token) {
    token = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    localStorage.setItem(CART_SESSION_KEY, token);
  }
  return token;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { bodyJson?: unknown } = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('x-cart-session', getCartSessionToken());
  if (API_BASE && !headers.has('Authorization')) {
    const token = sessionStorage.getItem(AUTH_TOKEN_KEY);
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  let body = options.body;
  if (options.bodyJson !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.bodyJson);
  }

  const targetUrl = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const res = await fetch(targetUrl, {
    ...options,
    headers,
    body,
    credentials: 'include',
  });

  const contentType = res.headers.get('content-type') || '';
  if (!API_BASE && (res.status === 404 || contentType.includes('text/html'))) {
    return handleStaticFallback(path, options) as T;
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const errObj = data as { error?: string; details?: unknown } | null;
    throw new ApiError(res.status, errObj?.error || `Request failed (${res.status})`, errObj?.details);
  }

  return data as T;
}
