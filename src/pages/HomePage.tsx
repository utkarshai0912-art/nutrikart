import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgePercent,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Headphones,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { trackEvent } from '../lib/analytics';
import { apiFetch } from '../lib/api';
import { formatDate, formatInr } from '../lib/format';
import { Link, useRouter } from '../lib/router';
import type {
  HeroSlideConfig,
  ProductSummary,
  RunningAdConfig,
  StorefrontData,
} from '../types';
import { ProductCard } from '../components/store/ProductCard';
import { TopBrandsMarquee } from '../components/store/TopBrandsMarquee';
import { Button, Skeleton } from '../components/ui/Primitives';

const DEFAULT_HERO_SLIDES: HeroSlideConfig[] = [
  {
    id: 'default-hero-1',
    eyebrow: '100% Authentic Supplements',
    headline: 'Fuel Every Workout With Verified Nutrition',
    sub: 'Whey Protein, Micronised Creatine, Pre-Workouts & Vitamins sourced from authorized Indian brand distributors.',
    ctaText: 'Shop Supplements',
    ctaTo: '/shop',
    imageUrl: '/images/real/hero-athlete.webp',
    enabled: true,
  },
  {
    id: 'default-hero-2',
    eyebrow: 'Extra 10% OFF · Code: NUTRI10',
    headline: 'Limited Time Deals on Protein & Stacks',
    sub: 'Fast 1–3 day Pan-India dispatch, COD eligible, and FSSAI-compliant factory sealed tubs.',
    ctaText: 'Explore Offers',
    ctaTo: '/shop?onSale=true',
    imageUrl: '/images/real/hero-athlete.webp',
    enabled: true,
  },
];

const DEFAULT_RUNNING_ADS: RunningAdConfig[] = [
  {
    id: 'ad-whey-sale',
    tag: 'Featured Offer',
    title: 'Authorized Whey Protein Collection',
    subtitle: 'Direct distributor lots across MuscleBlaze, ON, Dymatize & ATOM.',
    ctaText: 'Shop Whey',
    ctaTo: '/shop?category=whey-protein',
    imageUrl: '/images/real/cat-whey.webp',
    placement: 'mid_banner',
    enabled: true,
  },
  {
    id: 'ad-creatine-stack',
    tag: 'Strength Stack',
    title: 'Micronised Creatine Starting ₹399',
    subtitle: 'Clean, lab-tested creatine monohydrate for daily strength gains.',
    ctaText: 'Shop Creatine',
    ctaTo: '/shop?category=creatine',
    imageUrl: '/images/real/cat-creatine.webp',
    placement: 'mid_banner',
    enabled: true,
  },
  {
    id: 'ad-daily-wellness',
    tag: 'Daily Essentials',
    title: 'High-Protein Oats & Multivitamins',
    subtitle: 'Extra 10% OFF orders above ₹1,500 using coupon code NUTRI10.',
    ctaText: 'Explore Deals',
    ctaTo: '/shop?onSale=true',
    imageUrl: '/images/real/cat-oats.webp',
    placement: 'mid_banner',
    enabled: true,
  },
];

const SHOWCASE_TABS = [
  { id: 'all', label: 'Bestsellers' },
  { id: 'whey-protein', label: 'Proteins' },
  { id: 'creatine', label: 'Creatine' },
  { id: 'pre-workout', label: 'Pre-Workout' },
  { id: 'mass-gainer', label: 'Mass Gainers' },
  { id: 'wellness', label: 'Vitamins & Oats' },
] as const;

const GOAL_CARDS = [
  {
    title: 'Muscle Gain',
    sub: 'Whey isolates, concentrates & high-calorie gainers',
    goal: 'Muscle Gain',
    icon: Dumbbell,
  },
  {
    title: 'Strength & Power',
    sub: 'Pure creatine monohydrate & pre-workout matrices',
    goal: 'Strength & Performance',
    icon: Zap,
  },
  {
    title: 'Lean & Fat Loss',
    sub: 'High-protein oats, clean isolates & calorie control',
    goal: 'Fat Loss',
    icon: Flame,
  },
  {
    title: 'Recovery & Amino',
    sub: 'BCAA, EAA & post-training hydration support',
    goal: 'Recovery & Performance',
    icon: Sparkles,
  },
  {
    title: 'Immunity & Wellness',
    sub: 'Daily multivitamins & Omega-3 fish oil essentials',
    goal: 'Immunity & Wellness',
    icon: HeartHandshake,
  },
];

function ProductHorizontalCarousel({
  products,
  loading,
  label,
}: {
  products: ProductSummary[];
  loading: boolean;
  label: string;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);

  const scrollRail = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(280, Math.round(el.clientWidth * 0.75)), behavior: 'smooth' });
  };

  return (
    <div className="relative group/rail">
      <button
        type="button"
        aria-label={`Scroll ${label} left`}
        onClick={() => scrollRail(-1)}
        className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-[#E5E5E5] shadow-md items-center justify-center text-[#111111] hover:border-[#1E604A] hover:text-[#1E604A] cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div
        ref={railRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto nk-no-scrollbar scroll-smooth snap-x snap-mandatory pb-1"
      >
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="w-[164px] sm:w-[216px] lg:w-[230px] h-[310px] shrink-0" />
            ))
          : products.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                className="w-[164px] sm:w-[216px] lg:w-[230px] shrink-0 snap-start"
              />
            ))}
      </div>

      <button
        type="button"
        aria-label={`Scroll ${label} right`}
        onClick={() => scrollRail(1)}
        className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-[#E5E5E5] shadow-md items-center justify-center text-[#111111] hover:border-[#1E604A] hover:text-[#1E604A] cursor-pointer"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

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
  const [heroSlide, setHeroSlide] = useState(0);
  const [activeTab, setActiveTab] = useState<(typeof SHOWCASE_TABS)[number]['id']>('all');
  const [fullCatalog, setFullCatalog] = useState<ProductSummary[]>([]);

  useEffect(() => {
    let active = true;
    apiFetch<{ products: ProductSummary[] }>('/api/catalog/products?limit=24')
      .then((res) => {
        if (active && res.products) setFullCatalog(res.products);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const bestSellers = storefront?.bestSellers || [];
  const newArrivals = storefront?.newArrivals || [];

  const combinedCatalog = useMemo(() => {
    const map = new Map<string, ProductSummary>();
    for (const p of [...bestSellers, ...newArrivals, ...fullCatalog]) {
      if (!map.has(p.id)) map.set(p.id, p);
    }
    return Array.from(map.values());
  }, [bestSellers, newArrivals, fullCatalog]);

  const tabProducts = useMemo(() => {
    if (activeTab === 'all') {
      const top = bestSellers.length >= 6 ? bestSellers : combinedCatalog;
      return top.slice(0, 10);
    }
    if (activeTab === 'wellness') {
      const matched = combinedCatalog.filter((p) =>
        ['vitamins-wellness', 'oats-muesli', 'recovery-performance', 'amino-acids'].includes(
          p.category.slug
        )
      );
      return matched.length > 0 ? matched : combinedCatalog.slice(0, 8);
    }
    const matched = combinedCatalog.filter((p) => p.category.slug === activeTab);
    return matched.length > 0 ? matched : combinedCatalog.slice(0, 8);
  }, [activeTab, bestSellers, combinedCatalog]);

  const vitaminsAndHealthRow = useMemo(() => {
    const matched = combinedCatalog.filter((p) =>
      ['vitamins-wellness', 'oats-muesli', 'recovery-performance', 'amino-acids', 'creatine'].includes(
        p.category.slug
      )
    );
    return (matched.length >= 5 ? matched : combinedCatalog).slice(0, 10);
  }, [combinedCatalog]);

  const dealsRow = useMemo(() => {
    const byDiscount = [...combinedCatalog].sort(
      (a, b) => b.defaultVariant.discountPercent - a.defaultVariant.discountPercent
    );
    return byDiscount.slice(0, 10);
  }, [combinedCatalog]);

  const stackShowcase = useMemo(() => {
    const whey = combinedCatalog.find((p) => p.category.slug === 'whey-protein') || bestSellers[0];
    const creatine = combinedCatalog.find((p) => p.category.slug === 'creatine') || bestSellers[1];
    const pre = combinedCatalog.find((p) => p.category.slug === 'pre-workout') || bestSellers[2];
    return [whey, creatine, pre].filter(Boolean);
  }, [combinedCatalog, bestSellers]);

  const heroProducts = useMemo(() => {
    if (heroSlide === 0) return stackShowcase;
    return dealsRow.slice(0, 3);
  }, [heroSlide, stackShowcase, dealsRow]);

  const activeHeroSlides = useMemo(() => {
    const configured = (storefront?.cmsHome?.heroSlides || []).filter((s) => s.enabled !== false);
    if (configured.length > 0) return configured;
    const base = [...DEFAULT_HERO_SLIDES];
    if (storefront?.cmsHome?.heroTitle) {
      base[0] = {
        ...base[0],
        eyebrow: storefront.cmsHome.heroEyebrow || base[0].eyebrow,
        headline: storefront.cmsHome.heroTitle || base[0].headline,
        sub: storefront.cmsHome.heroSubtitle || base[0].sub,
        ctaText: storefront.cmsHome.heroPrimaryCta || base[0].ctaText,
      };
    }
    return base;
  }, [storefront?.cmsHome]);

  const activeRunningAds = useMemo(() => {
    const hasConfiguredAds = Array.isArray(storefront?.cmsHome?.runningAds);
    if (hasConfiguredAds) {
      return (storefront?.cmsHome?.runningAds || []).filter((a) => a.enabled !== false);
    }
    return DEFAULT_RUNNING_ADS;
  }, [storefront?.cmsHome]);

  const topStripAds = useMemo(
    () => activeRunningAds.filter((a) => a.placement === 'top_strip'),
    [activeRunningAds]
  );

  const midBannerAds = useMemo(
    () => activeRunningAds.filter((a) => a.placement !== 'top_strip'),
    [activeRunningAds]
  );

  const safeSlideIdx = heroSlide % Math.max(1, activeHeroSlides.length);
  const slideCopy = activeHeroSlides[safeSlideIdx] || DEFAULT_HERO_SLIDES[0];
  const maxDiscount = storefront?.maxDiscountPercent ?? 0;
  const freeThreshold = storefront?.shippingTax?.freeShippingThresholdPaise ?? 149900;
  const recentReviews = storefront?.recentReviews || [];

  return (
    <div className="bg-white text-[#111111]">
      {/* 1. Running Top Brands Logo Marquee Strip */}
      <TopBrandsMarquee brands={storefront?.brands || []} />

      {/* 1b. Admin-Controlled Top Strip Running Promo Ads (when enabled) */}
      {topStripAds.length > 0 && (
        <section
          aria-label="Promotional Offers"
          className="bg-[#EAF4F0] border-b border-[#1E604A]/20 py-2"
        >
          <div className="nk-wrap flex items-center gap-3 overflow-x-auto nk-no-scrollbar">
            {topStripAds.map((ad) => (
              <Link
                key={ad.id}
                to={ad.ctaTo || '/shop'}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white border border-[#1E604A]/25 hover:border-[#1E604A] text-xs shrink-0 transition-colors"
              >
                <span className="px-1.5 py-0.5 rounded bg-[#1E604A] text-white text-[10px] font-bold uppercase">
                  {ad.tag || 'Ad'}
                </span>
                <span className="font-bold text-[#111111] whitespace-nowrap">{ad.title}</span>
                {ad.ctaText && (
                  <span className="text-[#1E604A] font-bold whitespace-nowrap">{ad.ctaText} →</span>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 2. Nutrabay-Style Visual Category Directory (4-col Mobile / 8-col Desktop) */}
      <section className="bg-white border-b border-[#E5E5E5] py-4 sm:py-5">
        <div className="nk-wrap">
          <div className="grid grid-cols-4 lg:grid-cols-8 gap-2 sm:gap-3.5 items-start">
            {loading
              ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24 sm:h-28" />)
              : (storefront?.categories || []).slice(0, 7).map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${cat.slug}`}
                    className="nk-tile group flex flex-col items-center text-center gap-1.5"
                  >
                    <div className="w-full aspect-square rounded-xl bg-[#F7F7F7] border border-[#E5E5E5] group-hover:border-[#1E604A] group-hover:bg-[#EAF4F0]/50 p-1.5 sm:p-2.5 flex items-center justify-center overflow-hidden transition-colors">
                      {cat.image_url && (
                        <img
                          src={cat.image_url}
                          alt={`${cat.name} category`}
                          loading="eager"
                          decoding="async"
                          width={140}
                          height={140}
                          className="nk-zoom w-full h-full object-contain"
                        />
                      )}
                    </div>
                    <span className="text-[10px] sm:text-xs font-semibold text-[#111111] group-hover:text-[#1E604A] leading-tight line-clamp-2">
                      {cat.name}
                    </span>
                  </Link>
                ))}

            {!loading && (
              <Link
                to="/shop?onSale=true"
                className="nk-tile group flex flex-col items-center text-center gap-1.5"
              >
                <div className="w-full aspect-square rounded-xl bg-[#EAF4F0] border border-[#1E604A]/25 group-hover:border-[#1E604A] p-2 sm:p-3 flex items-center justify-center transition-colors">
                  <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-[#1E604A] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                    <BadgePercent className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                  </span>
                </div>
                <span className="text-[10px] sm:text-xs font-bold text-[#1E604A] leading-tight">
                  Offers
                </span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 3. Sleek Compact Promotional Hero Banner Carousel (Landscape Mobile + Desktop) */}
      <section className="bg-white py-3.5 sm:py-5">
        <div className="nk-wrap">
          <div className="relative rounded-xl overflow-hidden bg-[#111111] text-white border border-[#E5E5E5]">
            <div className="hidden md:block absolute inset-y-0 right-0 w-[62%] pointer-events-none select-none">
              <img
                src={slideCopy.imageUrl || '/images/real/hero-athlete.webp'}
                alt="Athlete training with NutriKart supplements"
                fetchPriority="high"
                className="w-full h-full object-cover object-[65%_20%] opacity-65"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, #111111 0%, rgba(17,17,17,0.88) 32%, rgba(30,96,74,0.45) 75%, rgba(17,17,17,0.7) 100%)',
                }}
              />
            </div>

            <div className="relative p-4 sm:p-8 lg:px-10 lg:py-9 grid md:grid-cols-12 gap-5 items-center">
              {/* Left Copy */}
              <div className="md:col-span-6 space-y-2.5 sm:space-y-3.5 z-10">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#1E604A] text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                  {slideCopy.eyebrow}
                </span>

                <h1 className="nk-hero-enter text-xl sm:text-3xl lg:text-[36px] font-display font-extrabold leading-[1.15] text-white">
                  {slideCopy.headline}
                </h1>

                <p className="hidden sm:block text-sm text-neutral-200 max-w-lg leading-relaxed">
                  {slideCopy.sub}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Button
                    variant="primary"
                    size="sm"
                    className="sm:!min-h-[44px] sm:!px-5 sm:!text-sm"
                    onClick={() => {
                      trackEvent('cta_click', '/', { cta: 'hero_shop_now' });
                      navigate(slideCopy.ctaTo);
                    }}
                  >
                    {slideCopy.ctaText}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                  <button
                    type="button"
                    onClick={() => navigate('/categories')}
                    className="min-h-[38px] sm:min-h-[44px] px-3.5 sm:px-4 py-2 rounded-lg border border-white/25 hover:border-white text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Categories
                  </button>
                  {maxDiscount > 0 && (
                    <span className="md:hidden ml-auto px-2.5 py-1 rounded bg-[#1E604A] text-white font-bold text-[10px] tracking-wide tabular-nums">
                      UP TO {maxDiscount}% OFF
                    </span>
                  )}
                </div>
              </div>

              {/* Desktop Highlight Trio */}
              <div className="hidden md:flex md:col-span-6 z-10 flex-col items-end justify-center">
                {maxDiscount > 0 && (
                  <div className="mb-2.5 self-end px-3 py-1 rounded bg-[#1E604A] text-white font-bold text-xs tracking-wide tabular-nums shadow">
                    UP TO {maxDiscount}% OFF
                  </div>
                )}

                {loading ? (
                  <div className="grid grid-cols-3 gap-3 w-full max-w-md">
                    <Skeleton className="h-36 !bg-white/10" />
                    <Skeleton className="h-36 !bg-white/10" />
                    <Skeleton className="h-36 !bg-white/10" />
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3 w-full max-w-md">
                    {heroProducts.map((prod) => (
                      <Link
                        key={prod.id}
                        to={`/product/${prod.slug}`}
                        className="nk-card group bg-white rounded-lg p-2 border border-[#E5E5E5] shadow-lg flex flex-col justify-between"
                      >
                        <div className="aspect-square flex items-center justify-center overflow-hidden bg-[#FAFAFA] rounded">
                          <img
                            src={prod.imageUrl}
                            alt={`${prod.brand.name} ${prod.name}`}
                            fetchPriority="high"
                            width={180}
                            height={180}
                            className="nk-zoom w-full h-full object-contain p-1"
                          />
                        </div>
                        <div className="pt-1.5">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-[#1E604A] truncate">
                            {prod.brand.name}
                          </p>
                          <p className="text-[11px] font-semibold text-[#111111] line-clamp-1 group-hover:text-[#1E604A]">
                            {prod.name}
                          </p>
                          <p className="text-xs font-bold text-[#111111] mt-0.5 tabular-nums">
                            {formatInr(prod.defaultVariant.salePricePaise)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex items-center gap-2 self-end">
                  {activeHeroSlides.map((s, idx) => (
                    <button
                      key={s.id || idx}
                      type="button"
                      aria-label={`Show hero slide ${idx + 1}`}
                      onClick={() => setHeroSlide(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        safeSlideIdx === idx ? 'w-6 bg-white' : 'w-2 bg-white/40 hover:bg-white/75'
                      }`}
                    />
                  ))}
                  {activeHeroSlides.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous hero slide"
                        onClick={() =>
                          setHeroSlide((s) => (s - 1 + activeHeroSlides.length) % activeHeroSlides.length)
                        }
                        className="ml-1 w-7 h-7 rounded-full bg-white/15 hover:bg-[#1E604A] flex items-center justify-center text-white transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next hero slide"
                        onClick={() => setHeroSlide((s) => (s + 1) % activeHeroSlides.length)}
                        className="w-7 h-7 rounded-full bg-white/15 hover:bg-[#1E604A] flex items-center justify-center text-white transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Nutrabay Signature Tabbed Product Slider (5+ Desktop / 2.2+ Mobile Side-by-Side) */}
      <section className="bg-white py-6 sm:py-8">
        <div className="nk-wrap space-y-4 sm:space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg sm:text-2xl font-display font-bold text-[#111111]">
              Bestsellers in Performance Nutrition
            </h2>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#1E604A] hover:text-[#164837] shrink-0 whitespace-nowrap"
            >
              <span>All</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="border-b border-[#E5E5E5] overflow-x-auto nk-no-scrollbar">
            <div className="flex items-center gap-5 sm:gap-8 min-w-max">
              {SHOWCASE_TABS.map((t) => {
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`pb-2 text-xs sm:text-sm font-semibold border-b-[3px] transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'text-[#111111] border-[#1E604A] font-bold'
                        : 'text-[#555555] border-transparent hover:text-[#111111]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <ProductHorizontalCarousel
            products={tabProducts}
            loading={loading}
            label="Bestsellers"
          />
        </div>
      </section>

      {/* 5. Trust & Assurance Strip */}
      <section className="bg-[#F7F7F7] border-y border-[#E5E5E5]">
        <div className="nk-wrap py-4 grid grid-cols-2 lg:grid-cols-4 gap-3.5 lg:divide-x lg:divide-[#E5E5E5]">
          {[
            {
              icon: ShieldCheck,
              title: '100% Authentic Products',
              sub: 'Authorized distributor supply',
            },
            {
              icon: Lock,
              title: 'Secure Checkout',
              sub: 'Razorpay UPI, Cards & COD',
            },
            {
              icon: Truck,
              title: 'Free Pan-India Shipping',
              sub: `Above ${formatInr(freeThreshold)}`,
            },
            {
              icon: Headphones,
              title: 'Dedicated Support',
              sub: 'Mon – Sat, 10 AM – 7 PM IST',
            },
          ].map((item, idx) => (
            <div
              key={item.title}
              className={`flex items-center gap-2.5 sm:gap-3 ${idx > 0 ? 'lg:pl-6' : ''}`}
            >
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#EAF4F0] text-[#1E604A] flex items-center justify-center shrink-0">
                <item.icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-bold text-[#111111] truncate">{item.title}</p>
                <p className="text-[10px] sm:text-[11px] text-[#555555] truncate tabular-nums">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Bestsellers in Vitamins, Aminos & Daily Nutrition Carousel */}
      <section className="bg-white py-8 sm:py-10">
        <div className="nk-wrap space-y-4 sm:space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg sm:text-2xl font-display font-bold text-[#111111]">
              Bestsellers in Vitamins, Creatine &amp; Health Foods
            </h2>
            <Link
              to="/shop?category=vitamins-wellness"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#1E604A] hover:text-[#164837] shrink-0 whitespace-nowrap"
            >
              <span>All</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <ProductHorizontalCarousel
            products={vitaminsAndHealthRow}
            loading={loading}
            label="Vitamins and Health Foods"
          />
        </div>
      </section>

      {/* 7. Discover Latest Launches & Top Deals Carousel */}
      <section className="bg-[#F7F7F7] py-8 sm:py-10 border-y border-[#E5E5E5]">
        <div className="nk-wrap space-y-4 sm:space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#1E604A]">
                Unbeatable Value
              </p>
              <h2 className="text-lg sm:text-2xl font-display font-bold text-[#111111] mt-0.5">
                Limited Time Deals &amp; Trending Offers
              </h2>
            </div>
            <Link
              to="/shop?onSale=true"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#1E604A] hover:text-[#164837] shrink-0 whitespace-nowrap"
            >
              <span>All Deals</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <ProductHorizontalCarousel
            products={dealsRow}
            loading={loading}
            label="Deals"
          />
        </div>
      </section>

      {/* 7b. Admin-Controlled Running Ads & Promotional Campaign Cards */}
      {midBannerAds.length > 0 && (
        <section aria-label="Featured Campaigns" className="bg-white py-6 sm:py-8 border-b border-[#E5E5E5]">
          <div className="nk-wrap space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#1E604A]">
                  Sponsored &amp; Highlighted Campaigns
                </p>
                <h2 className="text-lg sm:text-xl font-display font-bold text-[#111111]">
                  Featured Offers &amp; Active Store Promotions
                </h2>
              </div>
              <Link
                to="/shop?onSale=true"
                className="text-xs sm:text-sm font-bold text-[#1E604A] hover:underline shrink-0 whitespace-nowrap"
              >
                All Offers →
              </Link>
            </div>

            <div className="flex md:grid md:grid-cols-3 gap-3 sm:gap-4 overflow-x-auto nk-no-scrollbar snap-x pb-1">
              {midBannerAds.map((ad, idx) => (
                <Link
                  key={ad.id}
                  to={ad.ctaTo || '/shop'}
                  className={`nk-card group min-w-[270px] sm:min-w-[300px] md:min-w-0 snap-start rounded-xl border p-4 sm:p-5 flex items-center justify-between gap-4 ${
                    idx % 2 === 0
                      ? 'bg-[#EAF4F0] border-[#1E604A]/25 hover:border-[#1E604A]'
                      : 'bg-[#F7F7F7] border-[#E5E5E5] hover:border-[#1E604A]'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded bg-[#1E604A] text-white text-[10px] font-bold uppercase tracking-wider">
                      {ad.tag || 'Promo'}
                    </span>
                    <h3 className="font-display font-bold text-sm sm:text-base text-[#111111] group-hover:text-[#1E604A] leading-snug">
                      {ad.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-[#555555] line-clamp-2 leading-relaxed">
                      {ad.subtitle}
                    </p>
                    <span className="inline-flex items-center gap-1 pt-1 text-xs font-bold text-[#1E604A]">
                      <span>{ad.ctaText || 'Shop Now'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  {ad.imageUrl && (
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg bg-white border border-[#E5E5E5] p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                      <img
                        src={ad.imageUrl}
                        alt={ad.title}
                        loading="lazy"
                        width={96}
                        height={96}
                        className="nk-zoom w-full h-full object-contain"
                      />
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Shop By Fitness Goal Strip */}
      <section className="bg-white py-8 sm:py-10">
        <div className="nk-wrap space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#1E604A]">
                Targeted Nutrition
              </p>
              <h2 className="text-lg sm:text-2xl font-display font-bold text-[#111111] mt-0.5">
                Shop By Fitness Goal
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#1E604A] hover:text-[#164837] whitespace-nowrap"
            >
              <span>Explore Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {GOAL_CARDS.map((card) => (
              <Link
                key={card.goal}
                to={`/shop?goal=${encodeURIComponent(card.goal)}`}
                className="nk-card group p-3.5 sm:p-4 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] hover:border-[#1E604A] hover:bg-white flex flex-col justify-between gap-2.5"
              >
                <span className="w-9 h-9 rounded-lg bg-[#EAF4F0] text-[#1E604A] group-hover:bg-[#1E604A] group-hover:text-white flex items-center justify-center transition-colors">
                  <card.icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display font-bold text-xs sm:text-sm text-[#111111] group-hover:text-[#1E604A]">
                    {card.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#555555] mt-1 leading-relaxed">
                    {card.sub}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Authorized Featured Brands Showcase */}
      <section className="bg-[#F7F7F7] py-8 sm:py-10 border-y border-[#E5E5E5]">
        <div className="nk-wrap space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#1E604A]">
                Direct Brand Sourcing
              </p>
              <h2 className="text-lg sm:text-2xl font-display font-bold text-[#111111] mt-0.5">
                Featured Supplement Brands
              </h2>
            </div>
            <Link
              to="/brands"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#1E604A] hover:text-[#164837] shrink-0 whitespace-nowrap"
            >
              <span>View All Brands</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
            {(storefront?.brands || [])
              .filter((b) => b.is_featured)
              .slice(0, 6)
              .map((brand) => (
                <Link
                  key={brand.id}
                  to={`/shop?brand=${brand.slug}`}
                  className="nk-card group bg-white rounded-lg border border-[#E5E5E5] hover:border-[#1E604A] p-3 sm:p-4 flex flex-col justify-between items-center gap-2 text-center"
                >
                  <div className="w-full h-11 sm:h-14 flex items-center justify-center overflow-hidden">
                    {brand.logo_url ? (
                      <img
                        src={brand.logo_url}
                        alt={`${brand.name} official logo`}
                        loading="lazy"
                        decoding="async"
                        width={160}
                        height={56}
                        className="max-h-9 sm:max-h-12 max-w-[95px] sm:max-w-[128px] w-auto h-auto object-contain transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <span className="font-display font-bold text-xs sm:text-sm text-[#111111]">
                        {brand.name}
                      </span>
                    )}
                  </div>
                  <div className="w-full pt-2 border-t border-[#E5E5E5]">
                    <p className="font-display font-bold text-[11px] sm:text-xs text-[#111111] truncate group-hover:text-[#1E604A]">
                      {brand.name}
                    </p>
                    <p className="text-[10px] sm:text-[11px] font-medium text-[#555555] tabular-nums truncate">
                      {brand.origin_country} · {brand.product_count ?? 0} SKUs
                    </p>
                  </div>
                </Link>
              ))}
          </div>
        </div>
      </section>

      {/* 10. Dual Promotional Stack + Authenticity Banner */}
      <section className="bg-white py-8 sm:py-10">
        <div className="nk-wrap grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl bg-[#1E604A] text-white p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <span className="inline-block px-2.5 py-0.5 rounded bg-white/15 text-xs font-bold uppercase tracking-wider">
                Custom Supplement Guidance
              </span>
              <h2 className="text-xl sm:text-3xl font-display font-extrabold text-white leading-tight">
                {storefront?.cmsHome?.promoBannerTitle || 'Build Your Goal-Matched Protein & Creatine Stack'}
              </h2>
              <p className="text-xs sm:text-sm text-white/90 max-w-lg leading-relaxed">
                {storefront?.cmsHome?.promoBannerBody ||
                  'Combine Whey Protein, Micronised Creatine, and Pre-Workouts tailored to your INR budget — or chat with our AI Stack Advisor grounded in real live stock.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenAI}
                className="min-h-[42px] px-4 sm:px-5 py-2 rounded-lg bg-white text-[#1E604A] hover:bg-[#F7F7F7] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                Ask AI Stack Advisor
              </button>
              <Link
                to="/shop"
                className="min-h-[42px] px-4 sm:px-5 py-2 rounded-lg border border-white/35 hover:border-white text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-1.5"
              >
                Browse All Packs <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#111111] text-white p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <span className="inline-block px-2.5 py-0.5 rounded bg-[#1E604A] text-white text-xs font-bold uppercase tracking-wider">
                Direct Distributor Sourcing
              </span>
              <h2 className="text-xl sm:text-2xl font-display font-extrabold text-white leading-tight">
                Every Batch Verified Sealed &amp; FSSAI Compliant
              </h2>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-neutral-200">
              {[
                'Factory-sealed tubs sourced via authorized brand channels',
                '48-hour damaged/wrong item replacement guarantee',
                'Transparent INR pricing inclusive of applicable GST',
              ].map((perk) => (
                <li key={perk} className="flex items-start gap-2.5">
                  <span className="mt-0.5 w-5 h-5 rounded bg-[#1E604A] text-white flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                  </span>
                  <span className="leading-snug">{perk}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/about"
              className="text-xs font-bold text-white hover:underline inline-flex items-center gap-1.5"
            >
              Read our sourcing standards <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 11. Genuine Customer Reviews */}
      <section className="bg-[#F7F7F7] py-8 sm:py-10 border-t border-[#E5E5E5]">
        <div className="nk-wrap space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E604A]">
                Verified Feedback
              </p>
              <h2 className="text-lg sm:text-2xl font-display font-bold text-[#111111] mt-0.5">
                Tried, Tested &amp; Reviewed by Customers
              </h2>
            </div>
            <Button variant="primary" size="sm" onClick={() => navigate('/shop')}>
              Browse Reviewed Items <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentReviews.length > 0
              ? recentReviews.slice(0, 3).map((rev) => (
                  <Link
                    key={rev.id}
                    to={`/product/${rev.product_slug}`}
                    className="bg-white rounded-lg border border-[#E5E5E5] hover:border-[#1E604A] p-4 sm:p-5 transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm text-[#111111]">
                          {rev.author_name}
                        </span>
                        <span className="text-[11px] text-[#555555] tabular-nums">
                          {formatDate(rev.created_at)}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 text-[#1E604A]">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      {rev.title && (
                        <p className="text-xs font-bold text-[#111111]">{rev.title}</p>
                      )}
                      <p className="text-xs text-[#555555] leading-relaxed line-clamp-3">
                        {rev.body}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[#E5E5E5] flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#111111] truncate">
                        {rev.product_name}
                      </span>
                      {rev.is_verified_purchase === 1 && (
                        <span className="text-[#1E604A] font-bold shrink-0">✓ Verified Buyer</span>
                      )}
                    </div>
                  </Link>
                ))
              : bestSellers.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    to={`/product/${item.slug}`}
                    className="bg-white rounded-lg border border-[#E5E5E5] hover:border-[#1E604A] p-4 sm:p-5 transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        loading="lazy"
                        width={56}
                        height={56}
                        className="w-12 h-12 sm:w-14 sm:h-14 object-contain rounded-lg bg-[#FAFAFA] border border-[#E5E5E5] p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-[11px] font-bold uppercase text-[#1E604A]">
                          {item.brand.name}
                        </p>
                        <p className="font-display font-bold text-xs sm:text-sm text-[#111111] line-clamp-2 leading-snug">
                          {item.name}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-[#555555] leading-relaxed">
                      NutriKart displays real verified buyer feedback directly submitted on product
                      pages. Inspect packaging seal and review this SKU.
                    </p>
                    <div className="pt-2 border-t border-[#E5E5E5] flex items-center justify-between text-xs font-bold text-[#1E604A]">
                      <span>View Product &amp; Reviews</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </Link>
                ))}
          </div>
        </div>
      </section>

      {/* 12. Authentic Storefront Overview */}
      <section className="bg-white py-7 border-t border-[#E5E5E5]">
        <div className="nk-wrap text-xs text-[#555555] leading-relaxed space-y-1.5">
          <h2 className="text-sm font-display font-bold text-[#111111]">
            NutriKart — Authentic Online Supplement Store for Whey Protein, Creatine &amp; Fitness Essentials
          </h2>
          <p>
            Every supplement listed on NutriKart is sourced through authorized Indian distributors
            and complies with FSSAI labeling standards. Browse genuine whey isolates, micronised
            creatine, mass gainers, high-protein breakfast oats, and daily micronutrients with
            transparent INR pricing and Pan-India dispatch.
          </p>
        </div>
      </section>
    </div>
  );
}
