import { getCookieConsent } from '../components/layout/CookieConsentBanner';
import { getCartSessionToken } from './api';

export type AnalyticsEventName =
  | 'page_view'
  | 'product_view'
  | 'add_to_cart'
  | 'checkout_started'
  | 'purchase'
  | 'ai_chat_opened'
  | 'cta_click'
  | 'search'
  | 'generate_lead';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let ga4Initialized = false;

function ensureGa4Loaded(): void {
  const measurementId = import.meta.env.VITE_GA4_MEASUREMENT_ID as string | undefined;
  if (!measurementId || ga4Initialized) return;

  ga4Initialized = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer!.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, { send_page_view: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
}

const GA4_EVENT_MAP: Record<AnalyticsEventName, string> = {
  page_view: 'page_view',
  product_view: 'view_item',
  add_to_cart: 'add_to_cart',
  checkout_started: 'begin_checkout',
  purchase: 'purchase',
  ai_chat_opened: 'ai_chat_opened',
  cta_click: 'select_promotion',
  search: 'search',
  generate_lead: 'generate_lead',
};

export function trackEvent(
  eventName: AnalyticsEventName,
  path: string,
  metadata?: Record<string, string | number | boolean>
): void {
  const consent = getCookieConsent();
  if (!consent?.analytics) return;

  ensureGa4Loaded();

  if (typeof window.gtag === 'function') {
    const gaEvent = GA4_EVENT_MAP[eventName] || eventName;
    const payload: Record<string, unknown> = {
      page_path: path,
      currency: 'INR',
      ...metadata,
    };
    if (typeof metadata?.totalPaise === 'number') {
      payload.value = Number((metadata.totalPaise / 100).toFixed(2));
    }
    window.gtag('event', gaEvent, payload);
  }

  // First-party conversion & telemetry endpoint (supports existing schema event names)
  const serverEventName = eventName === 'generate_lead' ? 'cta_click' : eventName;
  try {
    void fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      credentials: 'include',
      body: JSON.stringify({
        eventName: serverEventName,
        path,
        sessionToken: getCartSessionToken(),
        metadata,
      }),
    });
  } catch {
    // non-fatal telemetry
  }
}
