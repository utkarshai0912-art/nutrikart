import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  PackageCheck,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { trackEvent } from '../lib/analytics';
import { apiFetch } from '../lib/api';
import { formatInr } from '../lib/format';
import { Link, useRouter } from '../lib/router';
import type { StorefrontData } from '../types';
import { ProductCard } from '../components/store/ProductCard';
import { Badge, Button, Skeleton } from '../components/ui/Primitives';

const GOALS = [
  { label: 'Muscle Gain', note: 'Whey & mass gainers', slug: 'Muscle Gain' },
  { label: 'Strength & Performance', note: 'Creatine & pre-workouts', slug: 'Strength & Performance' },
  { label: 'Fat Loss', note: 'Isolates & high-protein oats', slug: 'Fat Loss' },
  { label: 'Immunity & Wellness', note: 'Multivitamins & omega-3', slug: 'Immunity & Wellness' },
  { label: 'Bone & Joint Care', note: 'Omega-3 & recovery support', slug: 'Bone & Joint Care' },
];

export function HomePage({
  storefront,
  loading,
  onOpenAI,
}: {
  storefront: StorefrontData | null;
  loading: boolean;
  onOpenAI: () => void;
}) {
  const { navigate } = useRouter();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterHoneypot, setNewsletterHoneypot] = useState('');
  const [newsletterRenderedAt] = useState(() => Date.now());
  const [newsletterStatus, setNewsletterStatus] = useState<string | null>(null);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterStatus(null);
    try {
      await apiFetch('/api/catalog/inquiries', {
        method: 'POST',
        bodyJson: {
          fullName: 'Newsletter Subscriber',
          email: newsletterEmail,
          source: 'website_inquiry',
          message: 'Subscribed to NutriKart restock and pricing updates.',
          consentCaptured: true,
          website: newsletterHoneypot,
          formRenderedAt: newsletterRenderedAt,
        },
      });
      setNewsletterEmail('');
      setNewsletterStatus('Subscribed. You will receive restock and catalog updates.');
    } catch (err) {
      setNewsletterStatus(err instanceof Error ? err.message : 'Unable to subscribe.');
    }
  };

  const cms = storefront?.cmsHome;
  const heroItems = storefront?.bestSellers.slice(0, 4) || [];

  return (
    <div>
      {/* C. Hero Section */}
      <section className="relative bg-[#111315] text-white overflow-hidden border-b border-white/10">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <Badge tone="lime">{cms?.heroEyebrow || 'AUTHORIZED INDIAN & IMPORTED NUTRITION'}</Badge>
            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-display font-extrabold leading-[1.06] tracking-tight text-white">
              {cms?.heroTitle || 'Sports Nutrition Built on Verified Sourcing.'}
            </h1>
            <p className="text-base sm:text-lg text-neutral-300 max-w-xl leading-relaxed">
              {cms?.heroSubtitle ||
                'Genuine whey proteins, micronised creatine, gainers, and daily wellness staples sourced from authorized brand distributors with FSSAI-compliant labeling.'}
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Button
                variant="lime"
                size="lg"
                onClick={() => {
                  trackEvent('cta_click', '/', { cta: 'hero_shop_supplements' });
                  navigate('/shop');
                }}
              >
                {cms?.heroPrimaryCta || 'Shop Supplements'}
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Link
                to="/categories"
                className="text-sm font-semibold text-neutral-200 underline underline-offset-4 hover:text-[#C6F36B]"
              >
                {cms?.heroSecondaryCta || 'Explore Categories'}
              </Link>
            </div>
            <div className="pt-5 grid grid-cols-3 gap-4 max-w-lg border-t border-white/10 text-xs text-[#B2B8C2]">
              <div>
                <p className="text-white font-semibold">Sealed Stock</p>
                <p>Authorized distributors</p>
              </div>
              <div>
                <p className="text-white font-semibold">1–3 Day Dispatch</p>
                <p>Pan-India delivery</p>
              </div>
              <div>
                <p className="text-white font-semibold">48-Hour Claim</p>
                <p>Damage &amp; wrong-item support</p>
              </div>
            </div>
          </div>

          {/* Real Product Studio 2x2 Showcase */}
          <div className="lg:col-span-6">
            <div className="bg-[#1A1D21] border border-white/10 rounded-2xl p-4 sm:p-5 grid grid-cols-2 gap-3.5 shadow-2xl">
              {heroItems.length > 0
                ? heroItems.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug}`}
                      className="group bg-[#111315] rounded-xl p-3 border border-white/10 hover:border-[#C6F36B] transition-[border-color,transform] duration-200 flex flex-col justify-between"
                    >
                      <div className="bg-white rounded-lg aspect-square p-2.5 overflow-hidden ring-1 ring-inset ring-black/5">
                        <img
                          src={item.imageUrl}
                          alt={`${item.brand.name} ${item.name}`}
                          decoding="async"
                          width={240}
                          height={240}
                          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="pt-2.5 space-y-0.5">
                        <p className="text-[10px] text-[#C6F36B] font-bold uppercase tracking-wider truncate">
                          {item.brand.name}
                        </p>
                        <p className="text-xs font-semibold text-white line-clamp-1">
                          {item.name}
                        </p>
                        <p className="text-xs font-bold text-neutral-200 tabular-nums">
                          {formatInr(item.defaultVariant.salePricePaise)}
                        </p>
                      </div>
                    </Link>
                  ))
                : Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="aspect-square bg-white/10" />
                  ))}
            </div>
          </div>
        </div>
      </section>

      {/* D. Category Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#525860]">Catalog</p>
            <h2 className="text-2xl sm:text-3xl font-display font-bold mt-1">
              Shop by Category
            </h2>
          </div>
          <Link to="/categories" className="text-sm font-semibold text-[#111315] hover:underline">
            All categories
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-56" />)
            : storefront?.categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/shop?category=${cat.slug}`}
                  className="group bg-[#F6F7F5] border border-black/10 rounded-2xl p-3.5 flex flex-col justify-between hover:border-[#111315] hover:shadow-sm transition-[border-color,box-shadow] duration-200"
                >
                  <div className="bg-white rounded-xl h-36 p-3 flex items-center justify-center ring-1 ring-inset ring-black/6 overflow-hidden">
                    <img
                      src={cat.image_url || '/images/real/cat-whey.webp'}
                      alt={`${cat.name} supplements category`}
                      loading="lazy"
                      decoding="async"
                      width={240}
                      height={144}
                      className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-3 px-0.5">
                    <h3 className="font-semibold text-sm text-[#111315]">{cat.name}</h3>
                    <p className="text-xs text-[#525860] mt-0.5 tabular-nums">
                      {cat.product_count ?? 0} product{(cat.product_count ?? 0) === 1 ? '' : 's'}
                    </p>
                  </div>
                </Link>
              ))}
        </div>
      </section>

      {/* E. Best Sellers */}
      <section className="bg-[#F6F7F5] py-16 border-y border-black/6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#525860]">
                Catalog Highlights
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-bold mt-1">Best Sellers</h2>
            </div>
            <Link to="/shop" className="text-sm font-semibold text-[#111315] hover:underline">
              View all products
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-80" />)
              : storefront?.bestSellers.slice(0, 4).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
          </div>
        </div>
      </section>

      {/* G. Shop by Goal */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#525860]">Training Focus</p>
          <h2 className="text-2xl sm:text-3xl font-display font-bold mt-1">Shop by Goal</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {GOALS.map((g) => (
            <Link
              key={g.label}
              to={`/shop?goal=${encodeURIComponent(g.slug)}`}
              className="p-5 rounded-2xl border border-black/10 bg-white hover:bg-[#111315] hover:text-white transition-colors duration-200 group flex flex-col justify-between"
            >
              <div>
                <p className="font-display font-bold text-base">{g.label}</p>
                <p className="text-xs text-[#525860] group-hover:text-neutral-300 mt-1">{g.note}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold mt-5 text-[#111315] group-hover:text-[#C6F36B]">
                Browse <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* F. New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#525860]">
              Latest Additions
            </p>
            <h2 className="text-2xl sm:text-3xl font-display font-bold mt-1">New Arrivals</h2>
          </div>
          <Link to="/shop?sort=newest" className="text-sm font-semibold hover:underline">
            Explore newest
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {storefront?.newArrivals.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* I. AI Shopping Assistant Promo */}
      <section className="bg-[#111315] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C6F36B]">
              <Bot className="w-4 h-4" />
              <span>AI Shopping Assistant</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold">
              {cms?.promoBannerTitle || 'Ask the NutriKart AI Shopping Assistant'}
            </h2>
            <p className="text-sm sm:text-base text-neutral-300">
              {cms?.promoBannerBody ||
                'Compare products side by side, filter by your budget in INR, check live stock, or inspect your signed-in order tracking.'}
            </p>
          </div>
          <Button variant="lime" size="lg" onClick={onOpenAI}>
            <Bot className="w-4 h-4" />
            Launch Assistant
          </Button>
        </div>
      </section>

      {/* H. Featured Brands */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#525860]">
              Authorized Stockists
            </p>
            <h2 className="text-2xl sm:text-3xl font-display font-bold mt-1">Featured Brands</h2>
          </div>
          <Link to="/brands" className="text-sm font-semibold hover:underline">
            View all brands
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {storefront?.brands.slice(0, 8).map((brand) => (
            <Link
              key={brand.id}
              to={`/shop?brand=${brand.slug}`}
              className="p-4 rounded-xl bg-[#F6F7F5] border border-black/10 hover:border-[#111315] transition-colors flex flex-col justify-between"
            >
              <p className="font-display font-bold text-sm text-[#111315]">{brand.name}</p>
              <p className="text-xs text-[#525860] mt-1 tabular-nums">
                {brand.origin_country || 'Authorized'} · {brand.product_count ?? 0} SKU(s)
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* J. Verified Trust Section */}
      <section className="bg-[#F6F7F5] border-y border-black/6 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-black/10 space-y-2.5">
            <ShieldCheck className="w-6 h-6 text-[#111315]" />
            <h3 className="font-display font-bold text-base">Authorized Distributor Stock</h3>
            <p className="text-sm text-[#525860]">
              Indian and imported nutraceuticals sourced directly through authorized brand
              distributors in compliance with FSSAI guidelines.
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-black/10 space-y-2.5">
            <Truck className="w-6 h-6 text-[#111315]" />
            <h3 className="font-display font-bold text-base">1–3 Working Day Dispatch</h3>
            <p className="text-sm text-[#525860]">
              Pan-India shipping with courier tracking shared via email and WhatsApp, plus COD on
              eligible pin codes.
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-black/10 space-y-2.5">
            <PackageCheck className="w-6 h-6 text-[#111315]" />
            <h3 className="font-display font-bold text-base">48-Hour Claim Protection</h3>
            <p className="text-sm text-[#525860]">
              Damaged, leaking, wrong, or expired sealed items are eligible for return or
              replacement within 48 hours of delivery with unboxing video proof.
            </p>
          </div>
        </div>
      </section>

      {/* L. Newsletter Signup */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16">
        <div className="bg-white border border-black/15 rounded-2xl p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold">
              Restock &amp; Pricing Updates
            </h2>
            <p className="text-sm text-[#525860] mt-1">
              Get notified when new batches or seasonal offers go live on NutriKart.
            </p>
          </div>
          <form onSubmit={handleNewsletter} className="w-full md:w-auto flex flex-col sm:flex-row gap-2">
            <div className="sr-only" aria-hidden="true">
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={newsletterHoneypot}
                onChange={(e) => setNewsletterHoneypot(e.target.value)}
              />
            </div>
            <input
              required
              type="email"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email"
              className="px-4 py-2.5 text-sm bg-[#F6F7F5] border border-black/15 rounded-xl min-w-[260px]"
            />
            <Button type="submit">Subscribe</Button>
          </form>
        </div>
        {newsletterStatus && (
          <p className="mt-2 text-xs text-emerald-800 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            {newsletterStatus}
          </p>
        )}
      </section>
    </div>
  );
}
