import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Link } from '../lib/router';
import { PARTNER_BRAND_SHOWCASE } from '../lib/topBrands';
import type { Brand, Category } from '../types';

export function CategoriesPage({ categories }: { categories: Category[] }) {
  return (
    <div className="bg-[#F7F7F7] min-h-[75vh] py-8 sm:py-12">
      <div className="nk-wrap space-y-8">
        <div className="space-y-2">
          <nav className="text-xs text-[#555555] flex items-center gap-2" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-[#1E604A]">Home</Link>
            <span>/</span>
            <span className="text-[#111111] font-semibold">Categories</span>
          </nav>
          <div className="bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1E604A]">
                Catalog Directory
              </p>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#111111] mt-1">
                Shop By Supplement Category
              </h1>
              <p className="text-sm text-[#555555] mt-1.5 leading-relaxed">
                Explore authentic Whey Proteins, Mass Gainers, Creatine, Pre-Workouts, Vitamins,
                and Functional Breakfast Foods stocked across NutriKart.
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1E604A] hover:bg-[#164837] text-white text-xs font-bold transition-colors shrink-0 w-fit"
            >
              <span>View All Supplements</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="nk-card group rounded-xl bg-white border border-[#E5E5E5] hover:border-[#1E604A] p-4 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="aspect-square rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] flex items-center justify-center overflow-hidden p-4">
                <img
                  src={cat.image_url || '/images/real/cat-whey.webp'}
                  alt={`${cat.name} supplement category`}
                  loading="lazy"
                  decoding="async"
                  width={300}
                  height={300}
                  className="nk-zoom w-full h-full object-contain"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-base text-[#111111] group-hover:text-[#1E604A]">
                    {cat.name}
                  </h2>
                  <ArrowRight className="w-4 h-4 text-[#1E604A] shrink-0" />
                </div>
                {cat.description && (
                  <p className="text-xs text-[#555555] line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                )}
                <p className="text-xs font-bold text-[#1E604A] pt-1 tabular-nums">
                  {cat.product_count ?? 0} product{(cat.product_count ?? 0) === 1 ? '' : 's'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BrandsPage({ brands }: { brands: Brand[] }) {
  return (
    <div className="bg-[#F7F7F7] min-h-[75vh] py-8 sm:py-12">
      <div className="nk-wrap space-y-10">
        <div className="space-y-2">
          <nav className="text-xs text-[#555555] flex items-center gap-2" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-[#1E604A]">Home</Link>
            <span>/</span>
            <span className="text-[#111111] font-semibold">Brands</span>
          </nav>
          <div className="bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1E604A]">
                100% Authorized Brand Sourcing
              </p>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#111111] mt-1">
                Authorized Supplement Brands
              </h1>
              <p className="text-sm text-[#555555] mt-1.5 leading-relaxed">
                Domestic and imported sports nutrition labels stocked via official Indian brand
                distributors.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#EAF4F0] text-[#1E604A] text-xs font-bold shrink-0 w-fit">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>FSSAI Compliant Stock</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {brands.map((brand) => (
            <Link
              key={brand.id}
              to={`/shop?brand=${brand.slug}`}
              className="nk-card group min-w-0 rounded-xl bg-white border border-[#E5E5E5] p-3 sm:p-5 hover:border-[#1E604A] transition-colors flex flex-col justify-between gap-3 sm:gap-4"
            >
              <div className="space-y-3 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="h-11 sm:h-14 max-w-full px-2.5 py-1.5 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] flex items-center justify-center overflow-hidden">
                    {brand.logo_url ? (
                      <img
                        src={brand.logo_url}
                        alt={`${brand.name} official logo`}
                        loading="lazy"
                        decoding="async"
                        width={160}
                        height={52}
                        className="max-h-8 sm:max-h-10 max-w-full w-auto h-auto object-contain"
                      />
                    ) : (
                      <span className="font-display font-bold text-xs sm:text-sm text-[#111111]">
                        {brand.name}
                      </span>
                    )}
                  </div>
                  {brand.origin_country && (
                    <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded bg-[#F7F7F7] border border-[#E5E5E5] text-[#111111] shrink-0">
                      {brand.origin_country}
                    </span>
                  )}
                </div>
                <div>
                  <h2 className="font-display font-bold text-sm sm:text-lg text-[#111111] group-hover:text-[#1E604A] truncate">
                    {brand.name}
                  </h2>
                  <p className="text-[11px] sm:text-sm text-[#555555] leading-relaxed mt-1 line-clamp-2 sm:line-clamp-none">
                    {brand.description}
                  </p>
                </div>
              </div>
              <div className="pt-3 border-t border-[#E5E5E5] flex items-center justify-between text-xs font-bold text-[#1E604A] tabular-nums">
                <span>{brand.product_count ?? 0} product(s)</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          ))}
        </div>

        {/* Additional Partner Directory */}
        <section id="partner-brands" className="pt-8 border-t border-[#E5E5E5] space-y-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1E604A]">
              Expanded Brand Directory
            </p>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[#111111] mt-1">
              More Featured Indian &amp; Global Labels
            </h2>
            <p className="text-xs sm:text-sm text-[#555555] mt-1 leading-relaxed">
              Popular nutrition brands showcased in the top brand strip — message us for bulk or
              upcoming batch availability.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            {PARTNER_BRAND_SHOWCASE.map((partner) => (
              <div
                key={partner.slug}
                className="min-w-0 rounded-xl bg-white border border-[#E5E5E5] p-3 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4"
              >
                <div className="space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="h-11 sm:h-14 max-w-full px-2.5 py-1.5 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] flex items-center justify-center overflow-hidden">
                      <img
                        src={partner.logo_url}
                        alt={`${partner.name} official logo`}
                        loading="lazy"
                        decoding="async"
                        width={160}
                        height={52}
                        className="max-h-8 sm:max-h-10 max-w-full w-auto h-auto object-contain"
                      />
                    </div>
                    <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded bg-[#F7F7F7] border border-[#E5E5E5] text-[#111111] shrink-0">
                      {partner.origin_country}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-sm sm:text-base text-[#111111] truncate">
                      {partner.name}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-[#555555] leading-relaxed mt-1 line-clamp-2 sm:line-clamp-none">
                      {partner.focus}
                    </p>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#E5E5E5] flex items-center justify-between text-xs">
                  <span className="font-medium text-[#555555]">Partner Showcase Brand</span>
                  <Link
                    to="/shop"
                    className="font-bold text-[#1E604A] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Browse Stock</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
