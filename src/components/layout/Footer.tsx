import React, { useState } from 'react';
import { Headphones, Lock, Mail, ShieldCheck, Truck } from 'lucide-react';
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
    <footer className="bg-[#111111] text-white border-t border-[#E5E5E5]/15">
      {/* Top 4-Pillar Trust Strip Matching Nutrabay Pre-Footer */}
      <div className="bg-[#F7F7F7] text-[#111111] border-y border-[#E5E5E5]">
        <div className="nk-wrap py-7 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: ShieldCheck,
              title: '100% Authentic Supplements',
              desc: 'Sourced from authorized Indian brand distributors',
            },
            {
              icon: Truck,
              title: 'Fast Pan-India Dispatch',
              desc: 'Dispatched sealed within 1–3 working days',
            },
            {
              icon: Lock,
              title: 'Safe & Secure Payments',
              desc: 'Razorpay UPI, Cards, NetBanking & Eligible COD',
            },
            {
              icon: Headphones,
              title: 'Dedicated Nutrition Support',
              desc: 'Mon – Sat, 10:00 AM – 7:00 PM IST',
            },
          ].map((pillar) => (
            <div key={pillar.title} className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-lg bg-[#EAF4F0] text-[#1E604A] flex items-center justify-center shrink-0">
                <pillar.icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs sm:text-sm font-bold text-[#111111]">{pillar.title}</p>
                <p className="text-[11px] sm:text-xs text-[#555555] mt-0.5 leading-snug">
                  {pillar.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Dark Footer Grid */}
      <div className="nk-wrap py-12 lg:py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Brand column */}
        <div className="lg:col-span-4 space-y-4">
          <div className="inline-flex items-center px-3 py-2 rounded-lg bg-white">
            <img
              src="/images/nutrikart-logo.png"
              alt="NutriKart Logo"
              loading="lazy"
              decoding="async"
              width={140}
              height={32}
              className="h-7 w-auto object-contain"
            />
          </div>
          <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-sm">
            Authorized Indian sports nutrition store stocking sealed domestic and imported
            supplements complying with FSSAI labeling guidelines.
          </p>
          <p className="text-xs text-neutral-400 leading-relaxed">
            3/153/32/98 b Satya Nagar Colony, Rui Ki Mandi, Shahganj, Agra, Uttar Pradesh – 282010
          </p>
          <div className="pt-2 space-y-1 text-xs text-neutral-300">
            <p className="flex items-center gap-1.5 text-white font-medium">
              <Mail className="w-3.5 h-3.5 text-[#1E604A]" aria-hidden="true" />
              support@nutrikart.co.in
            </p>
            <p className="tabular-nums text-neutral-400">WhatsApp: +91-9084321009</p>
          </div>
        </div>

        {/* NutriKart Links */}
        <div className="lg:col-span-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">NutriKart</h3>
          <ul className="space-y-2.5 text-xs sm:text-sm text-neutral-300">
            <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
            <li><Link to="/shop" className="hover:text-white transition-colors">All Supplements</Link></li>
            <li><Link to="/categories" className="hover:text-white transition-colors">Categories</Link></li>
            <li><Link to="/brands" className="hover:text-white transition-colors">Authorized Brands</Link></li>
            <li><Link to="/shop?onSale=true" className="hover:text-white transition-colors">Deals &amp; Offers</Link></li>
          </ul>
        </div>

        {/* Popular Categories */}
        <div className="lg:col-span-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Categories</h3>
          <ul className="space-y-2.5 text-xs sm:text-sm text-neutral-300">
            <li><Link to="/shop?category=whey-protein" className="hover:text-white transition-colors">Whey Protein</Link></li>
            <li><Link to="/shop?category=creatine" className="hover:text-white transition-colors">Creatine</Link></li>
            <li><Link to="/shop?category=pre-workout" className="hover:text-white transition-colors">Pre-Workout</Link></li>
            <li><Link to="/shop?category=mass-gainer" className="hover:text-white transition-colors">Mass Gainers</Link></li>
            <li><Link to="/shop?category=vitamins-wellness" className="hover:text-white transition-colors">Vitamins &amp; Fish Oil</Link></li>
            <li><Link to="/shop?category=oats-muesli" className="hover:text-white transition-colors">Oats &amp; Muesli</Link></li>
          </ul>
        </div>

        {/* Customer Policies */}
        <div className="lg:col-span-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Policies &amp; Account</h3>
          <ul className="space-y-2.5 text-xs sm:text-sm text-neutral-300">
            <li><Link to="/account" className="hover:text-white transition-colors">My Account</Link></li>
            <li><Link to="/orders" className="hover:text-white transition-colors">Track Order</Link></li>
            <li><Link to="/shipping" className="hover:text-white transition-colors">Shipping Policy</Link></li>
            <li><Link to="/returns" className="hover:text-white transition-colors">Return Policy (48h)</Link></li>
            <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-white transition-colors">Terms of Use</Link></li>
            <li>
              <button
                type="button"
                onClick={triggerCookieSettings}
                className="hover:text-white underline underline-offset-4 cursor-pointer transition-colors whitespace-nowrap"
              >
                Cookie Settings
              </button>
            </li>
          </ul>
        </div>

        {/* Newsletter Subscription */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">Stay Updated</h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Subscribe for restock alerts and exclusive discount codes.
          </p>
          <form onSubmit={handleSubscribe} className="space-y-2">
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
              className="w-full h-10 px-3 text-xs bg-white text-[#111111] placeholder:text-[#555555] rounded-lg border border-transparent focus:outline-none focus:ring-2 focus:ring-[#1E604A]"
            />
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#1E604A] hover:bg-[#164837] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Subscribe
            </button>
          </form>
          {status && (
            <p className="text-xs text-emerald-300" role="status">
              {status}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Copyright & Payment Bar */}
      <div className="border-t border-white/10 py-4">
        <div className="nk-wrap flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-neutral-400">
          <p>© {new Date().getFullYear()} NutriKart. All rights reserved. Supplements comply with FSSAI guidelines.</p>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-neutral-300">
            <span className="px-2.5 py-1 rounded bg-white/10">UPI</span>
            <span className="px-2.5 py-1 rounded bg-white/10">Cards</span>
            <span className="px-2.5 py-1 rounded bg-white/10">NetBanking</span>
            <span className="px-2.5 py-1 rounded bg-white/10">Razorpay</span>
            <span className="px-2.5 py-1 rounded bg-white/10">COD</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
