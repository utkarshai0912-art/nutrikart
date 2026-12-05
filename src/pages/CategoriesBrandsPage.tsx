import { ArrowRight } from 'lucide-react';
import { Link } from '../lib/router';
import type { Brand, Category } from '../types';

export function CategoriesPage({ categories }: { categories: Category[] }) {
  return (
    <div className="nk-wrap py-12 sm:py-16 space-y-10">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#525860]">
          Catalog Architecture
        </p>
        <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-[#111315] mt-1.5">
          Supplement Categories
        </h1>
        <p className="text-sm text-[#525860] mt-2 leading-relaxed">
          Browse verified sports nutrition and daily wellness categories stocked across NutriKart.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-black/10 border border-black/10 rounded-2xl overflow-hidden">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            to={`/shop?category=${cat.slug}`}
            className="nk-tile group bg-white p-6 flex flex-col justify-between gap-5 hover:bg-[#F6F7F5]/60 transition-colors"
          >
            <div className="aspect-square flex items-center justify-center overflow-hidden bg-white">
              <img
                src={cat.image_url || '/images/real/cat-whey.webp'}
                alt={`${cat.name} supplement category`}
                loading="lazy"
                decoding="async"
                width={300}
                height={300}
                className="nk-zoom w-full h-full object-contain p-3"
              />
            </div>
            <div className="pt-4 border-t border-black/8 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-base text-[#111315] group-hover:underline">
                  {cat.name}
                </h2>
                <ArrowRight className="w-4 h-4 text-[#525860] group-hover:text-[#111315] shrink-0" />
              </div>
              {cat.description && (
                <p className="text-xs text-[#525860] line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
              )}
              <p className="text-xs font-semibold text-[#111315] pt-1 tabular-nums">
                {cat.product_count ?? 0} product{(cat.product_count ?? 0) === 1 ? '' : 's'}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function BrandsPage({ brands }: { brands: Brand[] }) {
  return (
    <div className="nk-wrap py-12 sm:py-16 space-y-10">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#525860]">
          Authorized Distributors
        </p>
        <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-[#111315] mt-1.5">
          Authorized Brands
        </h1>
        <p className="text-sm text-[#525860] mt-2 leading-relaxed">
          Domestic and imported nutrition labels stocked from authorized Indian distributors.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-black/10 border border-black/10 rounded-2xl overflow-hidden">
        {brands.map((brand) => (
          <Link
            key={brand.id}
            to={`/shop?brand=${brand.slug}`}
            className="group bg-white p-6 hover:bg-[#F6F7F5]/70 transition-colors flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-lg text-[#111315] group-hover:underline">
                  {brand.name}
                </h2>
                {brand.origin_country && (
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-[#F6F7F5] border border-black/10 text-[#111315]">
                    {brand.origin_country}
                  </span>
                )}
              </div>
              <p className="text-sm text-[#525860] leading-relaxed">{brand.description}</p>
            </div>
            <div className="pt-3 border-t border-black/8 flex items-center justify-between text-xs font-semibold text-[#111315] tabular-nums">
              <span>{brand.product_count ?? 0} product(s)</span>
              <ArrowRight className="w-4 h-4 text-[#525860] group-hover:text-[#111315]" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
