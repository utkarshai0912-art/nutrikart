import { useEffect } from 'react';

export interface MetaProps {
  title: string;
  description: string;
  canonicalPath?: string;
  noIndex?: boolean;
  structuredData?: Record<string, unknown> | null;
}

function upsertMeta(selector: string, attrs: Record<string, string>, content: string) {
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function MetaTags({
  title,
  description,
  canonicalPath = '/',
  noIndex = false,
  structuredData = null,
}: MetaProps) {
  useEffect(() => {
    document.title = title;
    const canonicalUrl = `https://www.nutrikart.co.in${canonicalPath}`;

    upsertMeta('meta[name="description"]', { name: 'description' }, description);
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, title);
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, description);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, title);
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, description);
    upsertMeta(
      'meta[name="robots"]',
      { name: 'robots' },
      noIndex ? 'noindex, nofollow' : 'index, follow'
    );

    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const ldId = 'nk-structured-data';
    let ldEl = document.getElementById(ldId) as HTMLScriptElement | null;
    if (structuredData) {
      if (!ldEl) {
        ldEl = document.createElement('script');
        ldEl.id = ldId;
        ldEl.type = 'application/ld+json';
        document.head.appendChild(ldEl);
      }
      ldEl.textContent = JSON.stringify(structuredData);
    } else if (ldEl) {
      ldEl.remove();
    }
  }, [title, description, canonicalPath, noIndex, structuredData]);

  return null;
}
