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
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-lg z-40 bg-[#050807] text-white border border-[#16C75A]/30 rounded-2xl p-4 sm:p-5 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-[#39F06A]">
          <Cookie className="w-4 h-4 shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-bold text-white">Cookie & Privacy Preferences</h2>
        </div>
        <button
          type="button"
          onClick={() => saveConsent(false)}
          aria-label="Dismiss with essential cookies only"
          className="p-1 rounded-lg text-neutral-300 hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-neutral-300 mt-2 leading-relaxed">
        NutriKart uses essential cookies for sign-in sessions and cart persistence, plus optional
        first-party analytics to understand page load and catalog usage. See our{' '}
        <Link to="/privacy" className="text-[#39F06A] underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>

      {showDetails && (
        <div className="mt-3 p-3 rounded-xl bg-[#1A1D21] border border-white/10 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span>Essential (Auth & Cart)</span>
            <span className="text-[#C6F36B] font-semibold">Always On</span>
          </div>
          <label className="flex items-center justify-between cursor-pointer">
            <span>First-Party Store Analytics</span>
            <input
              type="checkbox"
              checked={analyticsEnabled}
              onChange={(e) => setAnalyticsEnabled(e.target.checked)}
              className="accent-[#C6F36B] w-4 h-4"
            />
          </label>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="lime" size="sm" onClick={() => saveConsent(true)}>
          Accept All
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="!bg-[#1A1D21] !text-white !border-white/20 hover:!border-white"
          onClick={() => saveConsent(false)}
        >
          Essential Only
        </Button>
        {showDetails ? (
          <Button
            variant="ghost"
            size="sm"
            className="!text-neutral-200 hover:!bg-white/10"
            onClick={() => saveConsent(analyticsEnabled)}
          >
            Save Preferences
          </Button>
        ) : (
          <button
            type="button"
            onClick={() => setShowDetails(true)}
            className="text-xs text-neutral-300 underline ml-auto cursor-pointer hover:text-white"
          >
            Manage Preferences
          </button>
        )}
      </div>
    </section>
  );
}
