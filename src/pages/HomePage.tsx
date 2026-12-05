import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgePercent,
  Check,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Lock,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { trackEvent } from '../lib/analytics';
import { formatDate, formatInr } from '../lib/format';
import { Link, useRouter } from '../lib/router';
import type { StorefrontData } from '../types';
import { ProductCard } from '../components/store/ProductCard';
import { TopBrandsMarquee } from '../components/store/TopBrandsMarquee';
import { Button, Skeleton } from '../components/ui/Primitives';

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
  const [shelfTab, setShelfTab] = useState<'bestSellers' | 'newArrivals'>('bestSellers');
  const [heroSlide, setHeroSlide] = useState(0);

  const bestSellers = storefront?.bestSellers || [];
  const newArrivals = storefront?.newArrivals || [];
  const activeShelf = shelfTab === 'bestSellers' ? bestSellers : newArrivals;

  const stackShowcase = useMemo(() => {
    const whey =
      bestSellers.find((p) => p.category.slug === 'whey-protein') || bestSellers[0];
    const creatine =
      bestSellers.find((p) => p.category.slug === 'creatine') ||
      newArrivals.find((p) => p.category.slug === 'creatine') ||
      bestSellers[1];
    const pre =
      bestSellers.find((p) => p.category.slug === 'pre-workout') ||
      newArrivals.find((p) => p.category.slug === 'pre-workout') ||
      bestSellers[2];
    return [whey, creatine, pre].filter(Boolean);
  }, [bestSellers, newArrivals]);

  const heroSets = useMemo(() => {
    const setOne = stackShowcase;
    const setTwo = bestSellers.slice(2, 5);
    return [setOne, setTwo.length > 0 ? setTwo : setOne];
  }, [stackShowcase, bestSellers]);

  const currentHeroProducts = heroSets[heroSlide] || stackShowcase;
  const maxDiscount = storefront?.maxDiscountPercent ?? 0;
  const freeThreshold = storefront?.shippingTax?.freeShippingThresholdPaise ?? 149900;
  const recentReviews = storefront?.recentReviews || [];

  return (
    <div className="bg-white text-[#050807]">
      {/* C2. Running Top Brands Logo Marquee Strip */}
      <TopBrandsMarquee brands={storefront?.brands || []} />

      {/* D. Cinematic Forest-Green & Black Hero Banner */}
      <section className="relative nk-hero-bg text-white overflow-hidden border-b border-white/10">
        {/* Athlete visual positioned on the right with clean dark fade */}
        <div className="hidden md:block absolute inset-y-0 right-0 w-[68%] pointer-events-none select-none">
          <img
            src="/images/real/hero-athlete.webp"
            alt="Athlete training in NutriKart fitness studio"
            fetchPriority="high"
            className="w-full h-full object-cover object-[65%_20%] opacity-85"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #050807 0%, rgba(5,8,7,0.72) 28%, rgba(5,8,7,0.12) 68%, rgba(5,8,7,0.55) 100%)',
            }}
          />
        </div>

        <div className="relative nk-wrap py-12 sm:py-16 lg:py-20 min-h-[480px] lg:min-h-[540px] flex flex-col justify-center">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            {/* Hero Headline Column */}
            <div className="lg:col-span-6 space-y-5 z-10">
              <div
                className="nk-hero-enter flex items-center gap-3"
                style={{ '--d': '0ms' } as React.CSSProperties}
              >
                <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#39F06A]">
                  Premium Sports Nutrition
                </span>
                <span className="w-8 h-[2px] bg-[#39F06A]/70" aria-hidden="true" />
              </div>

              <h1
                className="nk-hero-enter text-4xl sm:text-6xl lg:text-[66px] font-display font-black leading-[1.02] tracking-tight text-white"
                style={{ '--d': '90ms' } as React.CSSProperties}
              >
                Fuel Your <span className="text-[#39F06A]">Best</span>
              </h1>

              <p
                className="nk-hero-enter text-base sm:text-xl text-neutral-200 max-w-md leading-relaxed"
                style={{ '--d': '180ms' } as React.CSSProperties}
              >
                Premium Supplements. Better Performance. A Healthier You.
              </p>

              <div
                className="nk-hero-enter flex flex-wrap items-center gap-4 pt-2"
                style={{ '--d': '270ms' } as React.CSSProperties}
              >
                <Button
                  variant="lime"
                  size="lg"
                  onClick={() => {
                    trackEvent('cta_click', '/', { cta: 'hero_shop_now' });
                    navigate('/shop');
                  }}
                >
                  Shop Now
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Link
                  to="/categories"
                  className="text-sm font-semibold text-white/90 hover:text-[#39F06A] px-3 py-2 transition-colors"
                >
                  Browse Categories
                </Link>
              </div>
            </div>

            {/* Hero Right Foreground Product Trio + Discount Tag */}
            <div
              className="nk-hero-enter lg:col-span-6 relative z-10 flex flex-col items-end justify-end pt-4 lg:pt-8"
              style={{ '--d': '200ms' } as React.CSSProperties}
            >
              {maxDiscount > 0 && (
                <div className="mb-3 self-end px-3.5 py-1.5 rounded-xl bg-[#39F06A] text-[#050807] font-display font-black text-xs sm:text-sm tracking-tight shadow-lg tabular-nums">
                  UP TO {maxDiscount}% OFF
                </div>
              )}

              {loading ? (
                <div className="grid grid-cols-3 gap-3 w-full max-w-lg">
                  <Skeleton className="h-44 !bg-white/10" />
                  <Skeleton className="h-44 !bg-white/10" />
                  <Skeleton className="h-44 !bg-white/10" />
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 w-full max-w-lg">
                  {currentHeroProducts.map((prod) => (
                    <Link
                      key={prod.id}
                      to={`/product/${prod.slug}`}
                      className="nk-card group bg-white rounded-2xl p-2.5 sm:p-3 border border-white/20 shadow-2xl flex flex-col justify-between"
                    >
                      <div className="aspect-square flex items-center justify-center overflow-hidden">
                        <img
                          src={prod.imageUrl}
                          alt={`${prod.brand.name} ${prod.name}`}
                          fetchPriority="high"
                          width={260}
                          height={260}
                          className="nk-zoom w-full h-full object-contain p-1"
                        />
                      </div>
                      <div className="pt-2 border-t border-black/8">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#064E2B] truncate">
                          {prod.brand.name}
                        </p>
                        <p className="text-xs font-bold text-[#050807] line-clamp-1 group-hover:text-[#064E2B]">
                          {prod.name}
                        </p>
                        <p className="text-xs font-extrabold text-[#0C8A3E] mt-0.5 tabular-nums">
                          {formatInr(prod.defaultVariant.salePricePaise)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              <div className="mt-4 flex items-center gap-2 self-center lg:self-end">
                {[0, 1].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Hero slide ${idx + 1}`}
                    onClick={() => setHeroSlide(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      heroSlide === idx ? 'w-6 bg-[#39F06A]' : 'w-2 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
                <button
                  type="button"
                  aria-label="Previous featured trio"
                  onClick={() => setHeroSlide((s) => (s === 0 ? 1 : 0))}
                  className="ml-2 w-8 h-8 rounded-full bg-[#101713]/90 border border-white/20 flex items-center justify-center text-white hover:border-[#39F06A] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next featured trio"
                  onClick={() => setHeroSlide((s) => (s === 0 ? 1 : 0))}
                  className="w-8 h-8 rounded-full bg-[#101713]/90 border border-white/20 flex items-center justify-center text-white hover:border-[#39F06A] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* E. Trust & Benefits Horizontal Strip */}
      <section className="bg-[#F5F7F5] border-b border-black/8">
        <div className="nk-wrap py-5 grid grid-cols-2 lg:grid-cols-4 gap-4 lg:divide-x lg:divide-black/10">
          {[
            {
              icon: ShieldCheck,
              title: 'Authentic Products',
              sub: 'Sourced from authorized distributors',
            },
            {
              icon: Lock,
              title: 'Secure Payments',
              sub: 'Razorpay UPI, Cards & COD',
            },
            {
              icon: Truck,
              title: 'Fast & Free Delivery',
              sub: `Free above ${formatInr(freeThreshold)}`,
            },
            {
              icon: Headphones,
              title: 'Dedicated Support',
              sub: 'Mon – Sat, 10 AM – 7 PM IST',
            },
          ].map((item, idx) => (
            <div
              key={item.title}
              className={`flex items-center gap-3.5 ${idx > 0 ? 'lg:pl-6' : ''}`}
            >
              <span className="w-10 h-10 rounded-xl bg-emerald-100 text-[#064E2B] flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs sm:text-sm font-bold text-[#050807]">{item.title}</p>
                <p className="text-[11px] sm:text-xs text-[#525860] tabular-nums">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* F. Premium Dark Category Tiles */}
      <section className="bg-white py-10 sm:py-12">
        <div className="nk-wrap">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {loading
              ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-36" />)
              : (storefront?.categories || []).slice(0, 7).map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${cat.slug}`}
                    className="nk-tile group rounded-2xl bg-[#101713] border border-[#064E2B]/50 hover:border-[#39F06A] p-3 flex flex-col items-center justify-between gap-2.5 text-center transition-colors"
                  >
                    <div className="w-full h-24 rounded-xl bg-white p-2 flex items-center justify-center overflow-hidden">
                      {cat.image_url && (
                        <img
                          src={cat.image_url}
                          alt={`${cat.name} category`}
                          loading="lazy"
                          decoding="async"
                          width={160}
                          height={160}
                          className="nk-zoom w-full h-full object-contain"
                        />
                      )}
                    </div>
                    <span className="text-xs font-bold text-white group-hover:text-[#39F06A] leading-tight line-clamp-1">
                      {cat.name}
                    </span>
                  </Link>
                ))}

            {!loading && (
              <Link
                to="/shop?onSale=true"
                className="nk-tile group rounded-2xl bg-[#050807] border border-[#39F06A]/40 hover:border-[#39F06A] p-3 flex flex-col items-center justify-between gap-2.5 text-center transition-colors"
              >
                <div className="w-full h-24 rounded-xl bg-[#064E2B]/50 flex items-center justify-center">
                  <span className="w-12 h-12 rounded-2xl bg-[#39F06A] text-[#050807] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                    <BadgePercent className="w-6 h-6" aria-hidden="true" />
                  </span>
                </div>
                <span className="text-xs font-bold text-[#39F06A] leading-tight">Offers</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* G. Best Sellers & New Arrivals Showcase */}
      <section className="bg-[#F5F7F5] py-14 sm:py-16 border-y border-black/8">
        <div className="nk-wrap grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-3 space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#0C8A3E]">
                <span className="w-4 h-[2px] bg-[#0C8A3E]" aria-hidden="true" />
                <span>Our Bestsellers</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-display font-black text-[#050807] mt-2 leading-[1.1]">
                Shop Top Rated Picks
              </h2>
              <p className="text-sm text-[#525860] mt-3 leading-relaxed">
                Verified whey isolates, micronised creatine, and recovery formulas ready for fast
                Pan-India dispatch.
              </p>
            </div>

            <div className="inline-flex rounded-xl bg-white p-1 border border-black/10">
              <button
                type="button"
                onClick={() => setShelfTab('bestSellers')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  shelfTab === 'bestSellers'
                    ? 'bg-[#050807] text-[#39F06A]'
                    : 'text-[#525860] hover:text-[#050807]'
                }`}
              >
                Best Sellers
              </button>
              <button
                type="button"
                onClick={() => setShelfTab('newArrivals')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  shelfTab === 'newArrivals'
                    ? 'bg-[#050807] text-[#39F06A]'
                    : 'text-[#525860] hover:text-[#050807]'
                }`}
              >
                New Arrivals
              </button>
            </div>

            <div>
              <Button
                variant="emerald"
                size="lg"
                onClick={() => navigate('/shop')}
              >
                View All Products
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[390px]" />)
              : activeShelf
                  .slice(0, 4)
                  .map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* H. Trusted Brands Horizontal Showcase */}
      <section className="bg-white py-12 sm:py-14">
        <div className="nk-wrap grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-3 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#0C8A3E]">
              <span className="w-4 h-[2px] bg-[#0C8A3E]" aria-hidden="true" />
              <span>Top Brands</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-black text-[#050807] leading-tight">
              Trusted Brands You Love
            </h2>
            <Link
              to="/brands"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#064E2B] hover:underline pt-1"
            >
              View all brands <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="lg:col-span-9 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {(storefront?.brands || [])
              .filter((b) => b.is_featured)
              .slice(0, 6)
              .map((brand) => (
                <Link
                  key={brand.id}
                  to={`/shop?brand=${brand.slug}`}
                  className="nk-card group bg-white rounded-2xl border border-black/10 p-3.5 shadow-xs hover:border-[#0C8A3E] flex flex-col justify-between items-center gap-2.5 text-center"
                >
                  <div className="w-full h-14 flex items-center justify-center overflow-hidden">
                    {brand.logo_url ? (
                      <img
                        src={brand.logo_url}
                        alt={`${brand.name} official logo`}
                        loading="lazy"
                        decoding="async"
                        width={160}
                        height={56}
                        className="max-h-12 max-w-[130px] w-auto h-auto object-contain transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <span className="font-display font-extrabold text-sm text-[#050807]">
                        {brand.name}
                      </span>
                    )}
                  </div>
                  <div className="w-full pt-2 border-t border-black/6">
                    <p className="font-display font-bold text-xs text-[#050807] truncate group-hover:text-[#064E2B]">
                      {brand.name}
                    </p>
                    <p className="text-[11px] font-medium text-[#525860] tabular-nums">
                      {brand.origin_country} · {brand.product_count ?? 0} SKUs
                    </p>
                  </div>
                </Link>
              ))}
          </div>
        </div>
      </section>

      {/* I. Build Your Stack Cinematic Dark-Green Promo Banner */}
      <section className="bg-white pb-14">
        <div className="nk-wrap">
          <div className="nk-stack-bg rounded-3xl border border-[#064E2B] text-white p-8 sm:p-10 lg:px-12 lg:py-12 grid lg:grid-cols-12 gap-8 items-center overflow-hidden shadow-2xl">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#39F06A]">
                <span className="w-5 h-[2px] bg-[#39F06A]" aria-hidden="true" />
                <span>Build Your Stack</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-display font-black text-white leading-[1.08]">
                Complete Your Fitness Journey
              </h2>
              <p className="text-sm text-neutral-200 leading-relaxed max-w-md">
                Combine Whey Protein, Micronised Creatine, and Pre-Workout from authorized brands —
                matched to your training goal and INR budget.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button variant="lime" size="lg" onClick={() => navigate('/shop')}>
                  Explore Collections
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <button
                  type="button"
                  onClick={onOpenAI}
                  className="px-4 py-2.5 rounded-full border border-white/25 hover:border-[#39F06A] text-xs font-bold text-white hover:text-[#39F06A] transition-colors cursor-pointer"
                >
                  Ask AI Stack Advisor
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 flex items-center justify-center gap-2 sm:gap-3">
              {stackShowcase.slice(0, 3).map((item, idx) => (
                <Link
                  key={item.id}
                  to={`/product/${item.slug}`}
                  className={`bg-white rounded-2xl p-2.5 border border-white/20 shadow-xl hover:-translate-y-1 transition-transform ${
                    idx === 0 ? 'w-32 sm:w-36 z-10' : 'w-24 sm:w-28 opacity-95'
                  }`}
                >
                  <img
                    src={item.imageUrl}
                    alt={`${item.brand.name} ${item.name}`}
                    loading="lazy"
                    width={160}
                    height={160}
                    className="w-full aspect-square object-contain"
                  />
                  <p className="mt-1.5 text-[10px] font-bold text-[#050807] line-clamp-1 text-center">
                    {item.category.name}
                  </p>
                </Link>
              ))}
            </div>

            <div className="lg:col-span-3 space-y-3.5 lg:pl-4">
              {[
                'Authorized Distributor Lots',
                'Transparent FSSAI Labeling',
                'Fast Pan-India Dispatch',
              ].map((perk) => (
                <div key={perk} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-md bg-[#39F06A] text-[#050807] flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold text-white">{perk}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* J. Real Verified Customer Reviews Section (Zero Fabricated Reviews) */}
      <section className="bg-[#F5F7F5] py-14 sm:py-16 border-t border-black/8">
        <div className="nk-wrap grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-3 space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#0C8A3E]">
              <span className="w-4 h-[2px] bg-[#0C8A3E]" aria-hidden="true" />
              <span>Real Reviews</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-display font-black text-[#050807] leading-[1.1]">
              What Our Customers Say
            </h2>
            <p className="text-sm text-[#525860] leading-relaxed">
              NutriKart displays genuine customer reviews submitted directly on product pages —
              never synthetic testimonials.
            </p>
            <Button variant="emerald" size="lg" onClick={() => navigate('/shop')}>
              Browse Reviewed Items
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentReviews.length > 0 ? (
              recentReviews.slice(0, 3).map((rev) => (
                <Link
                  key={rev.id}
                  to={`/product/${rev.product_slug}`}
                  className="bg-white rounded-2xl border border-black/10 p-5 shadow-xs hover:border-[#0C8A3E] transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-[#050807]">
                        {rev.author_name}
                      </span>
                      <span className="text-[11px] text-[#525860] tabular-nums">
                        {formatDate(rev.created_at)}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    {rev.title && (
                      <p className="text-xs font-bold text-[#050807]">{rev.title}</p>
                    )}
                    <p className="text-xs text-[#525860] leading-relaxed line-clamp-3">
                      {rev.body}
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-black/6 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#064E2B] truncate">
                      {rev.product_name}
                    </span>
                    {rev.is_verified_purchase === 1 && (
                      <span className="text-[#0C8A3E] font-bold shrink-0">✓ Verified Buyer</span>
                    )}
                  </div>
                </Link>
              ))
            ) : (
              bestSellers.slice(0, 3).map((item) => (
                <Link
                  key={item.id}
                  to={`/product/${item.slug}`}
                  className="bg-white rounded-2xl border border-black/10 p-5 shadow-xs hover:border-[#0C8A3E] transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      loading="lazy"
                      width={56}
                      height={56}
                      className="w-14 h-14 object-contain rounded-xl bg-white border border-black/8 p-1 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase text-[#0C8A3E]">
                        {item.brand.name}
                      </p>
                      <p className="font-display font-bold text-sm text-[#050807] line-clamp-2 leading-snug">
                        {item.name}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-[#525860] leading-relaxed">
                    Be among the first verified buyers to review seal integrity, mixability, and
                    delivery speed on this SKU.
                  </p>
                  <div className="pt-2.5 border-t border-black/6 flex items-center justify-between text-xs font-bold text-[#064E2B]">
                    <span>Leave a Verified Review</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
