import { ArrowRight } from 'lucide-react';
import { Link } from '../../lib/router';
import { buildTopBrandStripItems } from '../../lib/topBrands';
import type { Brand } from '../../types';

/**
 * Clean light-surface continuous running Top Brands strip inspired by
 * real NutriKart storefront brand marquee + Nutrabay white/grey hierarchy.
 */
export function TopBrandsMarquee({ brands }: { brands: Brand[] }) {
  const items = buildTopBrandStripItems(brands);
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Top Supplement Brands"
      className="bg-[#F7F7F7] text-[#111111] border-b border-[#E5E5E5] overflow-hidden"
    >
      <div className="nk-wrap py-2.5 flex items-center gap-3 sm:gap-4">
        <Link
          to="/brands"
          className="shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#1E604A] hover:bg-[#164837] text-white transition-colors"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] whitespace-nowrap">
            Top Brands
          </span>
        </Link>

        <div className="nk-marquee-wrap relative flex-1 min-w-0 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-5 sm:w-8 z-10 bg-gradient-to-r from-[#F7F7F7] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-5 sm:w-8 z-10 bg-gradient-to-l from-[#F7F7F7] to-transparent"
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
                    className="group h-10 sm:h-11 px-3.5 sm:px-4 rounded-lg bg-white border border-[#E5E5E5] hover:border-[#1E604A] shadow-2xs flex items-center justify-center shrink-0 transition-transform duration-150 hover:-translate-y-0.5"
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

        <Link
          to="/brands"
          className="hidden md:inline-flex items-center gap-1 text-xs font-bold text-[#1E604A] hover:text-[#164837] transition-colors shrink-0 whitespace-nowrap"
        >
          <span>All Brands</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
