import { Link } from '../lib/router';
import type { Brand, Category } from '../types';

export function CategoriesPage({ categories }: { categories: Category[] }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold">Supplement Categories</h1>
        <p className="text-sm text-[#525860] mt-1">
          Browse verified sports nutrition and wellness categories stocked on NutriKart.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            to={`/shop?category=${cat.slug}`}
            className="group p-4 rounded-2xl bg-[#F6F7F5] border border-black/10 hover:border-[#111315] transition-colors flex flex-col justify-between"
          >
            <div className="bg-white rounded-xl h-44 p-3 flex items-center justify-center ring-1 ring-inset ring-black/6 overflow-hidden">
              <img
                src={cat.image_url || '/images/real/cat-whey.webp'}
                alt={`${cat.name} supplement category`}
                loading="lazy"
                decoding="async"
                width={240}
                height={160}
                className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="mt-4 space-y-1">
              <h2 className="font-display font-bold text-base text-[#111315]">{cat.name}</h2>
              {cat.description && (
                <p className="text-xs text-[#525860] line-clamp-2">{cat.description}</p>
              )}
              <p className="text-xs font-semibold text-[#111315] pt-2">
                {cat.product_count ?? 0} product{(cat.product_count ?? 0) === 1 ? '' : 's'} →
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold">Authorized Brands</h1>
        <p className="text-sm text-[#525860] mt-1">
          Domestic and international nutrition labels stocked from authorized Indian distributors.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {brands.map((brand) => (
          <Link
            key={brand.id}
            to={`/shop?brand=${brand.slug}`}
            className="p-6 rounded-xl bg-white border border-black/10 hover:border-[#111315] transition-colors space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#111315]">{brand.name}</h2>
              {brand.origin_country && (
                <span className="text-xs px-2 py-0.5 rounded bg-[#F6F7F5] border border-black/10">
                  {brand.origin_country}
                </span>
              )}
            </div>
            <p className="text-sm text-[#525860]">{brand.description}</p>
            <p className="text-xs font-semibold text-[#111315]">
              View {brand.product_count ?? 0} product(s) →
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
