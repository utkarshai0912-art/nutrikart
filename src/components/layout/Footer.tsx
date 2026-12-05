import React, { useState } from 'react';
import { Headphones, Lock, Mail, Truck } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Link } from '../../lib/router';
import { triggerCookieSettings } from './CookieConsentBanner';

export function Footer() {
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [renderedAt] = useState(() => Date.now());
  const [status, setStatus] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (!email.trim()) return;
    try {
      await apiFetch('/api/catalog/inquiries', {
        method: 'POST',
        bodyJson: {
          fullName: 'Newsletter Subscriber',
          email: email.trim(),
          source: 'website_inquiry',
          message: 'Subscribed to NutriKart restock and promotional updates.',
          consentCaptured: true,
          website: honeypot,
          formRenderedAt: renderedAt,
        },
      });
      setEmail('');
      setStatus('Subscribed for catalog restocks and INR offers.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to subscribe.');
    }
  };

  return (
    <footer className="bg-[#050807] text-white border-t border-white/10">
      <div className="nk-wrap py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Brand column */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#39F06A] to-[#16C75A] text-[#050807] flex items-center justify-center font-display font-black text-lg tracking-tighter">
              N
            </span>
            <div>
              <span className="block font-display font-extrabold text-xl leading-none">
                NutriKart
              </span>
              <span className="block text-[11px] text-[#A7B0AA] mt-0.5">Fuel Your Best</span>
            </div>
          </div>
          <p className="text-sm text-[#A7B0AA] leading-relaxed max-w-sm">
            Authorized Indian sports nutrition retailer stocking sealed domestic and imported
            supplements complying with FSSAI labeling guidelines.
          </p>
          <p className="text-xs text-[#A7B0AA] leading-relaxed">
            3/153/32/98 b Satya Nagar Colony, Rui Ki Mandi, Shahganj, Agra, Uttar Pradesh – 282010
          </p>
        </div>

        {/* Quick Links */}
        <div className="lg:col-span-2">
          <h3 className="text-sm font-bold text-white mb-4">Quick Links</h3>
          <ul className="space-y-2.5 text-sm text-[#A7B0AA]">
            <li><Link to="/" className="hover:text-[#39F06A] transition-colors">Home</Link></li>
            <li><Link to="/shop" className="hover:text-[#39F06A] transition-colors">Shop</Link></li>
            <li><Link to="/categories" className="hover:text-[#39F06A] transition-colors">Categories</Link></li>
            <li><Link to="/brands" className="hover:text-[#39F06A] transition-colors">Brands</Link></li>
            <li><Link to="/about" className="hover:text-[#39F06A] transition-colors">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-[#39F06A] transition-colors">Contact Us</Link></li>
          </ul>
        </div>

        {/* Customer Support */}
        <div className="lg:col-span-3">
          <h3 className="text-sm font-bold text-white mb-4">Customer Support</h3>
          <ul className="space-y-2.5 text-sm text-[#A7B0AA]">
            <li><Link to="/shipping" className="hover:text-[#39F06A] transition-colors">Shipping Policy</Link></li>
            <li><Link to="/returns" className="hover:text-[#39F06A] transition-colors">Return Policy (48h)</Link></li>
            <li><Link to="/privacy" className="hover:text-[#39F06A] transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-[#39F06A] transition-colors">Terms &amp; Conditions</Link></li>
            <li>
              <button
                type="button"
                onClick={triggerCookieSettings}
                className="hover:text-[#39F06A] underline underline-offset-4 cursor-pointer transition-colors"
              >
                Cookie Preferences
              </button>
            </li>
          </ul>
          <div className="mt-4 pt-3 border-t border-white/10 text-xs text-[#A7B0AA] space-y-1">
            <p className="flex items-center gap-1.5 text-white">
              <Mail className="w-3.5 h-3.5 text-[#39F06A]" aria-hidden="true" />
              support@nutrikart.co.in
            </p>
            <p className="tabular-nums">WhatsApp: +91-9084321009</p>
            <p>Mon – Sat, 10:00 AM – 7:00 PM IST</p>
          </div>
        </div>

        {/* Newsletter Subscription */}
        <div className="lg:col-span-3 space-y-3">
          <h3 className="text-sm font-bold text-white">Subscribe for Exclusive Offers</h3>
          <p className="text-xs text-[#A7B0AA] leading-relaxed">
            Get notified when imported whey batches restock or seasonal coupon codes drop.
          </p>
          <form onSubmit={handleSubscribe} className="flex overflow-hidden rounded-xl border border-white/15 bg-white">
            <div className="hidden" aria-hidden="true">
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              aria-label="Email for newsletter updates"
              className="flex-1 min-w-0 h-11 px-3.5 text-xs text-[#050807] placeholder:text-[#525860] focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 h-11 bg-[#39F06A] hover:bg-[#2be05c] text-[#050807] text-xs font-extrabold tracking-tight transition-colors cursor-pointer shrink-0"
            >
              Subscribe
            </button>
          </form>
          {status && (
            <p className="text-xs text-[#39F06A]" role="status">
              {status}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Trust Bar */}
      <div className="bg-[#101713] border-t border-white/10 py-4">
        <div className="nk-wrap flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#A7B0AA]">
          <p>© {new Date().getFullYear()} NutriKart. All rights reserved. Supplements comply with FSSAI guidelines.</p>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-white">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#39F06A]" aria-hidden="true" />
              Secure Razorpay &amp; COD
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#39F06A]" aria-hidden="true" />
              1–3 Day Pan-India Dispatch
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Headphones className="w-3.5 h-3.5 text-[#39F06A]" aria-hidden="true" />
              Mon–Sat Support
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
