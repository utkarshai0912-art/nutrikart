import { ArrowRight } from 'lucide-react';
import { Link } from '../lib/router';
import { PARTNER_BRAND_SHOWCASE } from '../lib/topBrands';
import type { Brand, Category } from '../types';

export function CategoriesPage({ categories }: { categories: Category[] }) {
  return (
    <div className="bg-[#F5F7F5] min-h-[75vh] py-12 sm:py-16">
      <div className="nk-wrap space-y-10">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#0C8A3E]">
            Catalog Architecture
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-black text-[#050807] mt-1.5">
            Supplement Categories
          </h1>
          <p className="text-sm text-[#525860] mt-2 leading-relaxed">
            Browse verified sports nutrition and daily wellness categories stocked across NutriKart.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="nk-card group rounded-2xl bg-[#101713] border border-[#064E2B]/50 hover:border-[#39F06A] p-4 flex flex-col justify-between gap-4 transition-colors shadow-sm"
            >
              <div className="aspect-square rounded-xl bg-white flex items-center justify-center overflow-hidden p-4">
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
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-base text-white group-hover:text-[#39F06A]">
                    {cat.name}
                  </h2>
                  <ArrowRight className="w-4 h-4 text-[#39F06A] shrink-0" />
                </div>
                {cat.description && (
                  <p className="text-xs text-[#A7B0AA] line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                )}
                <p className="text-xs font-semibold text-[#39F06A] pt-1 tabular-nums">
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
    <div className="bg-[#F5F7F5] min-h-[75vh] py-12 sm:py-16">
      <div className="nk-wrap space-y-10">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#0C8A3E]">
            Authorized Distributors
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-black text-[#050807] mt-1.5">
            Authorized Brands
          </h1>
          <p className="text-sm text-[#525860] mt-2 leading-relaxed">
            Domestic and imported nutrition labels stocked from authorized Indian distributors.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {brands.map((brand) => (
            <Link
              key={brand.id}
              to={`/shop?brand=${brand.slug}`}
              className="nk-card group rounded-2xl bg-white border border-black/10 p-6 hover:border-[#0C8A3E] shadow-xs transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="h-14 px-3 py-2 rounded-xl bg-white border border-black/8 flex items-center justify-center">
                    {brand.logo_url ? (
                      <img
                        src={brand.logo_url}
                        alt={`${brand.name} official logo`}
                        loading="lazy"
                        decoding="async"
                        width={160}
                        height={52}
                        className="max-h-10 max-w-[140px] w-auto h-auto object-contain"
                      />
                    ) : (
                      <span className="font-display font-extrabold text-sm text-[#050807]">
                        {brand.name}
                      </span>
                    )}
                  </div>
                  {brand.origin_country && (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-[#F5F7F5] border border-black/10 text-[#050807] shrink-0">
                      {brand.origin_country}
                    </span>
                  )}
                </div>
                <div>
                  <h2 className="font-display font-extrabold text-lg text-[#050807] group-hover:text-[#064E2B]">
                    {brand.name}
                  </h2>
                  <p className="text-sm text-[#525860] leading-relaxed mt-1">{brand.description}</p>
                </div>
              </div>
              <div className="pt-3 border-t border-black/8 flex items-center justify-between text-xs font-bold text-[#064E2B] tabular-nums">
                <span>{brand.product_count ?? 0} product(s)</span>
                <ArrowRight className="w-4 h-4 text-[#0C8A3E]" />
              </div>
            </Link>
          ))}
        </div>

        {/* Additional NutriKart Partner Brands Directory */}
        <section id="partner-brands" className="pt-6 border-t border-black/10 space-y-6">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#0C8A3E]">
              Expanded Brand Directory
            </p>
            <h2 className="text-2xl font-display font-black text-[#050807] mt-1">
              More Featured Indian &amp; Global Labels
            </h2>
            <p className="text-sm text-[#525860] mt-1.5 leading-relaxed">
              Popular nutrition brands showcased in the top brand strip — message us for bulk or
              upcoming batch availability.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {PARTNER_BRAND_SHOWCASE.map((partner) => (
              <div
                key={partner.slug}
                className="rounded-2xl bg-white border border-black/10 p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-14 px-3 py-2 rounded-xl bg-white border border-black/8 flex items-center justify-center">
                      <img
                        src={partner.logo_url}
                        alt={`${partner.name} official logo`}
                        loading="lazy"
                        decoding="async"
                        width={160}
                        height={52}
                        className="max-h-10 max-w-[140px] w-auto h-auto object-contain"
                      />
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-[#F5F7F5] border border-black/10 text-[#050807] shrink-0">
                      {partner.origin_country}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display font-extrabold text-base text-[#050807]">
                      {partner.name}
                    </h3>
                    <p className="text-xs text-[#525860] leading-relaxed mt-1">{partner.focus}</p>
                  </div>
                </div>
                <div className="pt-3 border-t border-black/8 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#525860]">Partner Showcase Brand</span>
                  <Link
                    to="/shop"
                    className="font-bold text-[#064E2B] hover:text-[#0C8A3E] inline-flex items-center gap-1"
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
