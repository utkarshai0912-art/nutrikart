import { ArrowRight } from 'lucide-react';
import { Link } from '../../lib/router';
import { buildTopBrandStripItems } from '../../lib/topBrands';
import type { Brand } from '../../types';

/**
 * Continuous top-of-page running marquee showcasing official supplement brand logos
 * inspired by the real NutriKart storefront top brand strip.
 */
export function TopBrandsMarquee({ brands }: { brands: Brand[] }) {
  const items = buildTopBrandStripItems(brands);
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Top Supplement Brands"
      className="bg-[#0B120E] text-white border-b border-white/10 overflow-hidden"
    >
      <div className="nk-wrap py-2.5 flex items-center gap-3 sm:gap-4">
        {/* Left Title Pill */}
        <Link
          to="/brands"
          className="shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#101713] border border-[#39F06A]/35 hover:border-[#39F06A] transition-colors"
        >
          <span className="w-2 h-2 rounded-full bg-[#39F06A] animate-pulse" aria-hidden="true" />
          <span className="text-[11px] font-display font-extrabold uppercase tracking-[0.14em] text-[#39F06A] whitespace-nowrap">
            Top Brands
          </span>
        </Link>

        {/* Running Logo Marquee Viewport */}
        <div className="nk-marquee-wrap relative flex-1 min-w-0 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-6 sm:w-10 z-10 bg-gradient-to-r from-[#0B120E] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-6 sm:w-10 z-10 bg-gradient-to-l from-[#0B120E] to-transparent"
          />

          <div
            className="nk-marquee-track"
            style={{ '--nk-marquee-duration': '44s' } as React.CSSProperties}
          >
            {[0, 1].map((trackIdx) => (
              <div
                key={trackIdx}
                aria-hidden={trackIdx === 1 ? 'true' : undefined}
                className="flex items-center gap-2.5 sm:gap-3 pr-2.5 sm:pr-3 shrink-0"
              >
                {items.map((brand) => (
                  <Link
                    key={`${trackIdx}-${brand.key}`}
                    to={brand.to}
                    tabIndex={trackIdx === 1 ? -1 : undefined}
                    title={`${brand.name} (${brand.origin})`}
                    aria-label={trackIdx === 0 ? `Shop ${brand.name} supplements` : undefined}
                    className="group h-10 sm:h-11 px-3.5 sm:px-4 rounded-xl bg-white border border-white/15 hover:border-[#39F06A] shadow-xs flex items-center justify-center shrink-0 transition-transform duration-150 hover:-translate-y-0.5"
                  >
                    <img
                      src={brand.logoUrl}
                      alt={`${brand.name} official logo`}
                      loading="eager"
                      decoding="async"
                      width={110}
                      height={36}
                      className="max-h-6 sm:max-h-7 max-w-[92px] sm:max-w-[108px] w-auto h-auto object-contain transition-transform duration-200 group-hover:scale-105"
                    />
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Right Quick Link */}
        <Link
          to="/brands"
          className="hidden md:inline-flex items-center gap-1 text-xs font-bold text-[#A7B0AA] hover:text-[#39F06A] transition-colors shrink-0 whitespace-nowrap"
        >
          <span>All Brands</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
