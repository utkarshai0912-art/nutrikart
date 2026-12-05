import { useEffect, useState } from 'react';
import { Cookie, X } from 'lucide-react';
import { Link } from '../../lib/router';
import { Button } from '../ui/Primitives';

export interface CookieConsentState {
  essential: true;
  analytics: boolean;
  updatedAt: string;
}

const STORAGE_KEY = 'nk_cookie_consent';
const OPEN_EVENT = 'nk:open-cookie-settings';

export function getCookieConsent(): CookieConsentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CookieConsentState;
  } catch {
    return null;
  }
}

export function triggerCookieSettings(): void {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT));
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);

  useEffect(() => {
    const existing = getCookieConsent();
    if (!existing) {
      setVisible(true);
    } else {
      setAnalyticsEnabled(existing.analytics);
    }

    const onOpen = () => {
      const current = getCookieConsent();
      if (current) setAnalyticsEnabled(current.analytics);
      setShowDetails(true);
      setVisible(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  const saveConsent = (analytics: boolean) => {
    const state: CookieConsentState = {
      essential: true,
      analytics,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
    setAnalyticsEnabled(analytics);
    setVisible(false);
    setShowDetails(false);
  };

  if (!visible) return null;

  return (
    <section
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-40 bg-white text-[#111111] border border-[#E5E5E5] rounded-xl p-4 sm:p-5 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-[#1E604A]">
          <Cookie className="w-4 h-4 shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#111111]">Cookie &amp; Privacy Preferences</h2>
        </div>
        <button
          type="button"
          onClick={() => saveConsent(false)}
          aria-label="Dismiss with essential cookies only"
          className="p-1 rounded-lg text-[#555555] hover:bg-[#F7F7F7] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-[#555555] mt-2 leading-relaxed">
        NutriKart uses essential cookies for sign-in sessions and cart persistence, plus optional
        first-party analytics to understand page load and catalog usage. See our{' '}
        <Link to="/privacy" className="text-[#1E604A] font-semibold underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>

      {showDetails && (
        <div className="mt-3 p-3 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span>Essential (Auth &amp; Cart)</span>
            <span className="text-[#1E604A] font-semibold">Always On</span>
          </div>
          <label className="flex items-center justify-between cursor-pointer">
            <span>First-Party Store Analytics</span>
            <input
              type="checkbox"
              checked={analyticsEnabled}
              onChange={(e) => setAnalyticsEnabled(e.target.checked)}
              className="accent-[#1E604A] w-4 h-4"
            />
          </label>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm" onClick={() => saveConsent(true)}>
          Accept All
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => saveConsent(false)}
        >
          Essential Only
        </Button>
        {showDetails ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => saveConsent(analyticsEnabled)}
          >
            Save Preferences
          </Button>
        ) : (
          <button
            type="button"
            onClick={() => setShowDetails(true)}
            className="text-xs text-[#555555] underline ml-auto cursor-pointer hover:text-[#111111]"
          >
            Manage Preferences
          </button>
        )}
      </div>
    </section>
  );
}
