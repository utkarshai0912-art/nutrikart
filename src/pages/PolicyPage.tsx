import React, { useRef, useState } from 'react';
import { trackEvent } from '../lib/analytics';
import { apiFetch } from '../lib/api';
import { Link } from '../lib/router';
import { Button } from '../components/ui/Primitives';
import { TurnstileWidget } from '../components/ui/TurnstileWidget';
import type { StorefrontData } from '../types';

export function PolicyPage({
  page,
  storefront,
}: {
  page: 'about' | 'contact' | 'shipping' | 'returns' | 'privacy' | 'terms';
  storefront: StorefrontData | null;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const renderedAtRef = useRef<number>(Date.now());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<string | null>(null);

  const info = storefront?.storeInfo;
  const pol = storefront?.policies;

  const validateContact = () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Enter your full name (at least 2 characters).';
    if (!email.trim() && !phone.trim()) {
      next.contact = 'Provide either an email address or a 10-digit mobile number.';
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (phone.trim() && !/^[6-9]\d{9}$/.test(phone.trim())) {
      next.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (message.trim().length < 5) {
      next.message = 'Please enter at least 5 characters describing your inquiry.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (!validateContact()) return;
    try {
      await apiFetch('/api/catalog/inquiries', {
        method: 'POST',
        bodyJson: {
          fullName: name.trim(),
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          source: 'contact_form',
          message: message.trim(),
          consentCaptured: true,
          website: honeypot,
          formRenderedAt: renderedAtRef.current,
          captchaToken: captchaToken || undefined,
        },
      });
      trackEvent('generate_lead', '/contact', { source: 'contact_form' });
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setErrors({});
      setStatus('Inquiry recorded. Support responds Mon–Sat, 10:00 AM – 7:00 PM IST.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to send inquiry');
    }
  };

  return (
    <div className="bg-[#F7F7F7] min-h-[75vh] py-10 sm:py-12">
      <div className="nk-wrap">
        <div className="max-w-4xl bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-10 space-y-6">
          {page === 'about' && (
            <>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#111111]">About NutriKart</h1>
              <p className="text-sm sm:text-base text-[#555555] leading-relaxed">
                {info?.tagline ||
                  'NutriKart is an Indian health and nutrition store offering genuine Indian and imported nutraceutical products sourced from authorized distributors.'}
              </p>
              <p className="text-sm sm:text-base text-[#555555] leading-relaxed">{info?.compliance_note}</p>
              <div className="p-5 rounded-xl bg-[#F7F7F7] border border-[#E5E5E5] text-sm space-y-1">
                <p className="font-bold text-[#111111]">Registered Address</p>
                <p className="text-[#555555]">{info?.address}</p>
              </div>
            </>
          )}

      {page === 'shipping' && (
        <>
          <h1 className="text-3xl font-display font-bold">Shipping Policy</h1>
          <div className="space-y-4 text-neutral-700 leading-relaxed">
            <p><strong>Coverage:</strong> {pol?.shipping.coverage}</p>
            <p><strong>Dispatch:</strong> {pol?.shipping.dispatch_window}</p>
            <p><strong>Tracking:</strong> {pol?.shipping.tracking}</p>
            <p><strong>Cash on Delivery:</strong> {pol?.shipping.cod}</p>
          </div>
        </>
      )}

      {page === 'returns' && (
        <>
          <h1 className="text-3xl font-display font-bold">Return, Refund & Replacement Policy</h1>
          <div className="space-y-4 text-neutral-700 leading-relaxed">
            <p>{pol?.returns.summary}</p>
            <ul className="list-disc pl-5 space-y-1">
              {pol?.returns.eligible_reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p><strong>Conditions:</strong> {pol?.returns.conditions}</p>
            <p><strong>Prepaid Refunds:</strong> {pol?.returns.refund_timelines.prepaid}</p>
            <p><strong>COD Refunds:</strong> {pol?.returns.refund_timelines.cod}</p>
          </div>
        </>
      )}

      {page === 'privacy' && (
        <article className="space-y-6 text-neutral-800 leading-relaxed">
          <div>
            <h1 className="text-3xl font-display font-bold text-[#111315]">Privacy Policy</h1>
            <p className="text-xs text-[#525860] mt-1">
              Applies to NutriKart (nutrikart.co.in) · Last updated December 2026
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-display font-bold text-[#111315]">1. Information We Collect</h2>
            <p className="text-sm">
              {pol?.privacy ||
                'NutriKart collects contact, shipping, and order details necessary to fulfill orders, verify Cash on Delivery eligibility, provide shipment tracking, and support customer accounts.'}
            </p>
            <ul className="list-disc pl-5 text-sm space-y-1">
              <li>Account details: full name, email address, phone number, and hashed credentials.</li>
              <li>Order & delivery records: Indian shipping address, 6-digit pincode, and order items.</li>
              <li>Support & CRM inquiries: messages submitted voluntarily via Contact forms or AI handoff.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-display font-bold text-[#111315]">2. Payment Security</h2>
            <p className="text-sm">
              Prepaid transactions are processed via Razorpay. NutriKart never collects, processes, or
              stores raw credit/debit card numbers, CVVs, or UPI PINs on our application servers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-display font-bold text-[#111315]">3. Cookies, Analytics & AI Assistant Consent</h2>
            <p className="text-sm">
              Essential cookies maintain your signed-in session (<code>nk_session</code>, HttpOnly)
              and shopping cart (<code>nk_cart_sid</code>). Optional first-party analytics events and
              AI Shopping Assistant conversation logs are recorded only when you grant consent.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-display font-bold text-[#111315]">4. Data Rights & Contact</h2>
            <p className="text-sm">
              You may request updates or deletion of your customer account data by writing to{' '}
              <a href="mailto:support@nutrikart.co.in" className="underline font-semibold">
                support@nutrikart.co.in
              </a>{' '}
              or contacting us via the <Link to="/contact" className="underline font-semibold">Contact page</Link>.
            </p>
          </section>
        </article>
      )}

      {page === 'terms' && (
        <article className="space-y-6 text-neutral-800 leading-relaxed">
          <div>
            <h1 className="text-3xl font-display font-bold text-[#111315]">Terms & Conditions</h1>
            <p className="text-xs text-[#525860] mt-1">
              Applies to purchases made on NutriKart · Governed by the laws of India
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-display font-bold text-[#111315]">1. Eligibility & Account Responsibility</h2>
            <p className="text-sm">
              {pol?.terms ||
                'Customers must be at least 18 years old to place orders on NutriKart. You are responsible for maintaining the confidentiality of your account credentials.'}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-display font-bold text-[#111315]">2. Product Authenticity & Dietary Disclaimer</h2>
            <p className="text-sm">
              Products stocked on NutriKart are dietary and sports nutrition supplements sourced from
              authorized distributors and complying with FSSAI guidelines. They are not medicines and
              are not intended to diagnose, treat, cure, or prevent any disease. Consult a qualified
              physician before use if you have a pre-existing condition or take medication.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-display font-bold text-[#111315]">3. Orders, Pricing & Cancellation</h2>
            <p className="text-sm">
              All prices are listed in Indian Rupees (INR). Orders are confirmed only after payment
              signature verification (for prepaid Razorpay orders) or phone confirmation (for COD).
              Unshipped orders may be cancelled from your <Link to="/account" className="underline font-semibold">Account</Link>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-display font-bold text-[#111315]">4. Returns & Disputes</h2>
            <p className="text-sm">
              Returns are governed by our <Link to="/returns" className="underline font-semibold">48-Hour Return Policy</Link>{' '}
              (mandatory unboxing video for damaged, leaking, or wrong items in sealed condition).
              Disputes are subject to jurisdiction in Agra, Uttar Pradesh, India.
            </p>
          </section>
        </article>
      )}

      {page === 'contact' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-4">
            <h1 className="text-3xl font-display font-bold">Contact NutriKart</h1>
            <div className="text-sm space-y-2 text-neutral-700">
              <p><strong>Hours:</strong> {info?.support_hours}</p>
              <p><strong>Support Email:</strong> {info?.support_email}</p>
              <p><strong>Business:</strong> {info?.business_email}</p>
              <p><strong>WhatsApp:</strong> {info?.whatsapp}</p>
              <p><strong>Address:</strong> {info?.address}</p>
            </div>
          </div>

          <form
            noValidate
            onSubmit={submitContact}
            className="md:col-span-7 p-6 rounded-xl bg-[#F7F7F7] border border-[#E5E5E5] space-y-4"
          >
            <h2 className="font-display font-bold text-lg text-[#111111]">Send an Inquiry</h2>
            {/* Honeypot anti-spam field */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="contact-website">Leave this blank</label>
              <input
                id="contact-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div>
              <input
                required
                type="text"
                placeholder="Full Name"
                aria-invalid={Boolean(errors.name)}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-black/15 rounded-lg"
              />
              {errors.name && <p className="text-xs text-red-700 mt-1">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <input
                  type="email"
                  placeholder="Email"
                  aria-invalid={Boolean(errors.email || errors.contact)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-black/15 rounded-lg"
                />
                {errors.email && <p className="text-xs text-red-700 mt-1">{errors.email}</p>}
              </div>
              <div>
                <input
                  type="tel"
                  placeholder="10-digit Mobile"
                  aria-invalid={Boolean(errors.phone || errors.contact)}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-black/15 rounded-lg"
                />
                {errors.phone && <p className="text-xs text-red-700 mt-1">{errors.phone}</p>}
              </div>
            </div>
            {errors.contact && <p className="text-xs text-red-700">{errors.contact}</p>}

            <div>
              <textarea
                required
                rows={4}
                placeholder="Order inquiry, bulk inquiry, or product question..."
                aria-invalid={Boolean(errors.message)}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-black/15 rounded-lg"
              />
              {errors.message && <p className="text-xs text-red-700 mt-1">{errors.message}</p>}
            </div>

            <TurnstileWidget onToken={setCaptchaToken} />

            <Button type="submit">Submit Inquiry</Button>
            {status && <p className="text-xs text-[#1E604A] font-semibold">{status}</p>}
          </form>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
