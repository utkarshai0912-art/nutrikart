import React, { useMemo, useState } from 'react';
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
import type { ProductSummary, StorefrontData } from '../types';
import { ProductCard } from '../components/store/ProductCard';
import { Badge, Button, Skeleton } from '../components/ui/Primitives';

const GOALS = [
  {
    label: 'Muscle Gain',
    note: 'Concentrate & isolate proteins plus calorie-dense mass formulas for daily recovery.',
    slug: 'Muscle Gain',
  },
  {
    label: 'Strength & Performance',
    note: 'Micronised creatine monohydrate and pre-workout blends for training output.',
    slug: 'Strength & Performance',
  },
  {
    label: 'Fat Loss',
    note: 'Low-sugar protein isolates and high-protein breakfast oats that fit macro targets.',
    slug: 'Fat Loss',
  },
  {
    label: 'Immunity & Wellness',
    note: 'Daily multivitamin complexes and essential micronutrients for active schedules.',
    slug: 'Immunity & Wellness',
  },
  {
    label: 'Bone & Joint Care',
    note: 'Omega-3 fish oil and foundational wellness support for steady joint mobility.',
    slug: 'Bone & Joint Care',
  },
];

const AI_PROMPTS = [
  'Best whey protein under ₹2,500',
  'Creatine monohydrate for beginners',
  'Lean stack with protein & omega-3',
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
  const [selectedGoal, setSelectedGoal] = useState(GOALS[0].slug);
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
  const heroItems = storefront?.bestSellers.slice(0, 3) || [];

  const allLoadedProducts = useMemo(() => {
    if (!storefront) return [];
    const seen = new Map<string, ProductSummary>();
    for (const p of [...storefront.bestSellers, ...storefront.newArrivals]) {
      seen.set(p.id, p);
    }
    return Array.from(seen.values());
  }, [storefront]);

  const goalProducts = useMemo(() => {
    const matched = allLoadedProducts.filter((p) =>
      p.goalTags.some((g) => g.toLowerCase() === selectedGoal.toLowerCase())
    );
    return (matched.length > 0 ? matched : allLoadedProducts).slice(0, 3);
  }, [allLoadedProducts, selectedGoal]);

  const activeGoalObj = GOALS.find((g) => g.slug === selectedGoal) || GOALS[0];

  return (
    <div>
      {/* 1. Full-Viewport First Screen Hero Stage */}
      <section className="relative bg-[#111315] text-white border-b border-white/10 min-h-[calc(100svh-104px)] flex items-center">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.045] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />
        <div className="relative nk-wrap py-12 sm:py-16 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="nk-hero-enter flex items-center gap-2.5" style={{ '--d': '0ms' } as React.CSSProperties}>
              <span className="w-2 h-2 rounded-full bg-[#C6F36B]" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#C6F36B]">
                {cms?.heroEyebrow || 'Authorized Indian & Imported Nutrition'}
              </span>
            </div>

            <h1
              className="nk-hero-enter text-3xl sm:text-5xl lg:text-[54px] font-display font-extrabold leading-[1.05] tracking-tight text-white"
              style={{ '--d': '90ms' } as React.CSSProperties}
            >
              {cms?.heroTitle || 'Sports Nutrition Built on Verified Sourcing.'}
            </h1>

            <p
              className="nk-hero-enter text-base sm:text-lg text-[#B2B8C2] max-w-xl leading-relaxed"
              style={{ '--d': '180ms' } as React.CSSProperties}
            >
              {cms?.heroSubtitle ||
                '17 verified SKUs across 11 brands — sealed whey protein, micronised creatine, mass gainers, and daily wellness staples dispatched in 1–3 working days.'}
            </p>

            <div
              className="nk-hero-enter flex flex-wrap items-center gap-6 pt-1"
              style={{ '--d': '270ms' } as React.CSSProperties}
            >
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
                className="nk-link inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#C6F36B] py-2 transition-colors"
              >
                {cms?.heroSecondaryCta || 'Browse Categories'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div
              className="nk-hero-enter pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-[#B2B8C2]"
              style={{ '--d': '360ms' } as React.CSSProperties}
            >
              <div>
                <p className="text-white font-semibold">Distributor Direct</p>
                <p className="mt-0.5">Batch-sealed stock</p>
              </div>
              <div>
                <p className="text-white font-semibold">FSSAI Compliant</p>
                <p className="mt-0.5">MRP &amp; importer label</p>
              </div>
              <div>
                <p className="text-white font-semibold tabular-nums">1–3 Working Days</p>
                <p className="mt-0.5">Pan-India dispatch</p>
              </div>
              <div>
                <p className="text-white font-semibold">COD &amp; Razorpay</p>
                <p className="mt-0.5">48h issue resolution</p>
              </div>
            </div>
          </div>

          <div
            className="nk-hero-enter lg:col-span-6"
            style={{ '--d': '200ms' } as React.CSSProperties}
          >
            {loading ? (
              <div className="grid grid-cols-2 gap-4">
                <Skeleton className="h-[380px] col-span-2 sm:col-span-1 !bg-white/10" />
                <div className="space-y-4">
                  <Skeleton className="h-[182px] !bg-white/10" />
                  <Skeleton className="h-[182px] !bg-white/10" />
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-12 gap-3.5 items-stretch">
                {heroItems[0] && (
                  <Link
                    to={`/product/${heroItems[0].slug}`}
                    className="nk-card group sm:col-span-7 bg-white text-[#111315] rounded-2xl p-5 flex flex-col justify-between border border-white/15"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="lime">{heroItems[0].brand.name}</Badge>
                      <span className="text-xs font-semibold text-[#525860] tabular-nums">
                        {heroItems[0].defaultVariant.sizeLabel}
                      </span>
                    </div>
                    <div className="my-4 aspect-square flex items-center justify-center overflow-hidden">
                      <img
                        src={heroItems[0].imageUrl}
                        alt={`${heroItems[0].brand.name} ${heroItems[0].name} featured pack`}
                        fetchPriority="high"
                        width={520}
                        height={520}
                        className="nk-zoom w-full h-full object-contain max-h-[260px]"
                      />
                    </div>
                    <div className="pt-3 border-t border-black/10 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display font-bold text-base text-[#111315] line-clamp-2 leading-snug">
                          {heroItems[0].name}
                        </p>
                      </div>
                      <span className="font-display font-extrabold text-lg text-[#111315] tabular-nums shrink-0">
                        {formatInr(heroItems[0].defaultVariant.salePricePaise)}
                      </span>
                    </div>
                  </Link>
                )}

                <div className="sm:col-span-5 grid grid-cols-2 sm:grid-cols-1 gap-3.5">
                  {heroItems.slice(1, 3).map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug}`}
                      className="nk-card group bg-white text-[#111315] rounded-2xl p-4 flex flex-col justify-between border border-white/15"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#525860] truncate">
                          {item.brand.name}
                        </span>
                        <span className="text-xs font-bold text-[#111315] tabular-nums">
                          {formatInr(item.defaultVariant.salePricePaise)}
                        </span>
                      </div>
                      <div className="h-28 my-2 flex items-center justify-center overflow-hidden">
                        <img
                          src={item.imageUrl}
                          alt={`${item.brand.name} ${item.name}`}
                          fetchPriority="high"
                          width={320}
                          height={320}
                          className="nk-zoom w-full h-full object-contain"
                        />
                      </div>
                      <p className="text-xs font-semibold text-[#111315] line-clamp-1 group-hover:underline">
                        {item.name}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Categories Flush Hairline Grid (#FFFFFF ground) */}
      <section className="bg-white py-16 sm:py-20">
        <div className="nk-wrap">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#525860]">
                Catalog Architecture
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[#111315] mt-1.5">
                Shop by Category
              </h2>
            </div>
            <Link
              to="/categories"
              className="nk-link inline-flex items-center gap-1.5 text-sm font-semibold text-[#111315]"
            >
              View all categories <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-black/10 border border-black/10 rounded-2xl overflow-hidden">
            {loading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="bg-white p-5">
                    <Skeleton className="h-44 w-full" />
                  </div>
                ))
              : storefront?.categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${cat.slug}`}
                    className="nk-tile group bg-white p-5 flex flex-col justify-between gap-4 hover:bg-[#F6F7F5]/60 transition-colors"
                  >
                    <div className="aspect-square flex items-center justify-center overflow-hidden bg-white">
                      {cat.image_url && (
                        <img
                          src={cat.image_url}
                          alt={`${cat.name} sports nutrition category`}
                          loading="lazy"
                          decoding="async"
                          width={320}
                          height={320}
                          className="nk-zoom w-full h-full object-contain p-3"
                        />
                      )}
                    </div>
                    <div className="flex items-end justify-between gap-2 pt-2 border-t border-black/6">
                      <div>
                        <h3 className="font-display font-bold text-sm text-[#111315] group-hover:underline">
                          {cat.name}
                        </h3>
                        <p className="text-xs text-[#525860] mt-0.5 tabular-nums">
                          {cat.product_count ?? 0} SKUs
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#525860] group-hover:text-[#111315] transition-colors shrink-0" />
                    </div>
                  </Link>
                ))}
          </div>
        </div>
      </section>

      {/* 3. Best Sellers Grid (#F6F7F5 alternating ground) */}
      <section className="bg-[#F6F7F5] py-16 sm:py-24">
        <div className="nk-wrap">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#525860]">
                Most Ordered
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[#111315] mt-1.5">
                Best Sellers
              </h2>
            </div>
            <Link
              to="/shop?sort=bestseller"
              className="nk-link inline-flex items-center gap-1.5 text-sm font-semibold text-[#111315]"
            >
              Shop best sellers <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[400px]" />)
              : storefront?.bestSellers
                  .slice(0, 8)
                  .map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* 4. Interactive Dealt Moment: Fitness Goal Stack Switcher (#FFFFFF ground) */}
      <section className="bg-white py-16 sm:py-24">
        <div className="nk-wrap">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#525860]">
                  Goal-Based Selection
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[#111315] mt-1.5">
                  Select Your Training Focus
                </h2>
                <p className="text-sm text-[#525860] mt-3 leading-relaxed">
                  {activeGoalObj.note}
                </p>
              </div>

              <div className="border-t border-black/10 divide-y divide-black/10">
                {GOALS.map((goal) => {
                  const isActive = goal.slug === selectedGoal;
                  return (
                    <button
                      key={goal.slug}
                      type="button"
                      onClick={() => setSelectedGoal(goal.slug)}
                      aria-pressed={isActive}
                      className={`w-full min-h-[48px] px-3 py-3 flex items-center justify-between text-left text-sm font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#111315] text-white'
                          : 'bg-white text-[#111315] hover:bg-[#F6F7F5]'
                      }`}
                    >
                      <span>{goal.label}</span>
                      <ArrowRight
                        className={`w-4 h-4 ${isActive ? 'text-[#C6F36B]' : 'text-[#525860]'}`}
                      />
                    </button>
                  );
                })}
              </div>

              <Button
                variant="secondary"
                onClick={() => navigate(`/shop?goal=${encodeURIComponent(selectedGoal)}`)}
                className="w-full sm:w-auto"
              >
                View all {selectedGoal} items
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="lg:col-span-8">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {loading
                  ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-[380px]" />)
                  : goalProducts.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. New Arrivals (#F6F7F5 ground) */}
      <section className="bg-[#F6F7F5] py-16 sm:py-24">
        <div className="nk-wrap">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#525860]">
                Fresh Stock
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[#111315] mt-1.5">
                New Arrivals
              </h2>
            </div>
            <Link
              to="/shop?sort=newest"
              className="nk-link inline-flex items-center gap-1.5 text-sm font-semibold text-[#111315]"
            >
              See all arrivals <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[400px]" />)
              : storefront?.newArrivals
                  .slice(0, 4)
                  .map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* 6. AI Supplement Advisor Split (#111315 ground) */}
      <section className="bg-[#111315] text-white py-16 sm:py-24">
        <div className="nk-wrap grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#C6F36B]">
              <Bot className="w-4 h-4" aria-hidden="true" />
              <span>Catalog Stack Assistant</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-white">
              Need Help Choosing Between Concentrates, Isolates &amp; Creatine?
            </h2>
            <p className="text-sm sm:text-base text-[#B2B8C2] max-w-2xl leading-relaxed">
              Ask NutriKart AI for supplement recommendations matched strictly to live in-stock
              inventory, pack sizes, and your target INR budget.
            </p>
            <div className="pt-2">
              <Button variant="lime" size="lg" onClick={onOpenAI}>
                <Bot className="w-4 h-4" />
                Open AI Supplement Assistant
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#1A1D21] border border-white/10 rounded-2xl p-6 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#B2B8C2]">
              Quick Prompts
            </p>
            <div className="space-y-2.5">
              {AI_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={onOpenAI}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#111315] border border-white/10 hover:border-[#C6F36B] text-left text-sm text-white flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <span>{prompt}</span>
                  <ArrowRight className="w-4 h-4 text-[#C6F36B] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Featured Brands + Standards + Calm Restock Newsletter (#FFFFFF & #F6F7F5) */}
      <section className="bg-white py-16 sm:py-20 border-b border-black/10">
        <div className="nk-wrap space-y-16">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#525860]">
                  Verified Partners
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[#111315] mt-1.5">
                  Authorized Brands
                </h2>
              </div>
              <Link
                to="/brands"
                className="nk-link inline-flex items-center gap-1.5 text-sm font-semibold text-[#111315]"
              >
                All brands <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-black/10 border border-black/10 rounded-2xl overflow-hidden">
              {storefront?.brands
                .filter((b) => b.is_featured)
                .slice(0, 6)
                .map((brand) => (
                  <Link
                    key={brand.id}
                    to={`/shop?brand=${brand.slug}`}
                    className="bg-white p-5 hover:bg-[#F6F7F5] transition-colors flex flex-col justify-between gap-2"
                  >
                    <p className="font-display font-bold text-sm text-[#111315]">{brand.name}</p>
                    <p className="text-xs text-[#525860] tabular-nums">
                      {brand.origin_country} · {brand.product_count ?? 0} SKUs
                    </p>
                  </Link>
                ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pt-10 border-t border-black/10">
            {[
              {
                icon: ShieldCheck,
                title: 'Sealed Distributor Stock',
                body: 'Procured directly from brand-authorized Indian importers with verifiable batch tags.',
              },
              {
                icon: CheckCircle2,
                title: 'Transparent Labeling',
                body: 'Clear INR pricing, MRP comparison, manufacturer dates, and FSSAI guidelines.',
              },
              {
                icon: Truck,
                title: 'Fast Pan-India Dispatch',
                body: 'Dispatched from Agra within 1–3 working days via trackable courier partners.',
              },
              {
                icon: PackageCheck,
                title: '48-Hour Issue Support',
                body: 'Photo-verified replacement or refund for transit damage, leaking seals, or wrong SKU.',
              },
            ].map((item) => (
              <div key={item.title} className="space-y-2.5">
                <item.icon className="w-5 h-5 text-[#111315]" aria-hidden="true" />
                <h3 className="font-display font-bold text-base text-[#111315]">{item.title}</h3>
                <p className="text-sm text-[#525860] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#F6F7F5] py-14 sm:py-16">
        <div className="nk-wrap flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="max-w-lg space-y-2">
            <h2 className="text-xl sm:text-2xl font-display font-extrabold text-[#111315]">
              Restock Alerts &amp; Price Drops
            </h2>
            <p className="text-sm text-[#525860]">
              Receive restock notices on imported whey lots and seasonal INR savings — no spam.
            </p>
          </div>
          <form onSubmit={handleNewsletter} className="flex w-full md:w-auto gap-2.5">
            <div className="hidden" aria-hidden="true">
              <label htmlFor="newsletter-website">Leave blank</label>
              <input
                id="newsletter-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={newsletterHoneypot}
                onChange={(e) => setNewsletterHoneypot(e.target.value)}
              />
            </div>
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email for restock notifications"
              className="flex-1 md:w-72 h-11 px-4 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#111315]"
            />
            <Button type="submit" variant="primary" size="md">
              Notify Me
            </Button>
          </form>
        </div>
        {newsletterStatus && (
          <div className="nk-wrap mt-3">
            <p className="text-xs font-medium text-[#111315]" role="status">
              {newsletterStatus}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
