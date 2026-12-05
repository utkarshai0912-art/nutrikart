import { useEffect, useState } from 'react';
import { Filter, Search, ShieldCheck, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Link, useRouter } from '../lib/router';
import type { Brand, Category, ProductSummary } from '../types';
import { ProductCard } from '../components/store/ProductCard';
import { Button, Skeleton } from '../components/ui/Primitives';

export function ShopPage({
  categories,
  brands,
}: {
  categories: Category[];
  brands: Brand[];
}) {
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);

  const [q, setQ] = useState(params.get('q') || '');
  const [category, setCategory] = useState(params.get('category') || '');
  const [brand, setBrand] = useState(params.get('brand') || '');
  const [goal, setGoal] = useState(params.get('goal') || '');
  const [maxPrice, setMaxPrice] = useState(params.get('maxPrice') || '');
  const [onSale, setOnSale] = useState(params.get('onSale') === 'true');
  const [inStock, setInStock] = useState(params.get('inStock') === 'true');
  const [sort, setSort] = useState(params.get('sort') || 'featured');
  const [page, setPage] = useState(Number(params.get('page') || 1));

  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFilters, setMobileFilters] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(search);
    setQ(p.get('q') || '');
    setCategory(p.get('category') || '');
    setBrand(p.get('brand') || '');
    setGoal(p.get('goal') || '');
    setMaxPrice(p.get('maxPrice') || '');
    setOnSale(p.get('onSale') === 'true');
    setInStock(p.get('inStock') === 'true');
    setSort(p.get('sort') || 'featured');
    setPage(Number(p.get('page') || 1));
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (category) qs.set('category', category);
    if (brand) qs.set('brand', brand);
    if (goal) qs.set('goal', goal);
    if (maxPrice) qs.set('maxPrice', maxPrice);
    if (onSale) qs.set('onSale', 'true');
    if (inStock) qs.set('inStock', 'true');
    if (sort) qs.set('sort', sort);
    qs.set('page', String(page));
    qs.set('limit', '12');

    apiFetch<{
      products: ProductSummary[];
      pagination: { total: number; totalPages: number };
    }>(`/api/catalog/products?${qs.toString()}`)
      .then((res) => {
        if (!active) return;
        setProducts(res.products);
        setTotal(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, category, brand, goal, maxPrice, onSale, inStock, sort, page]);

  const applyFilterUrl = (overrides: Record<string, string | boolean | number>) => {
    const next = new URLSearchParams();
    const state = {
      q,
      category,
      brand,
      goal,
      maxPrice,
      onSale,
      inStock,
      sort,
      page: 1,
      ...overrides,
    };
    if (state.q) next.set('q', String(state.q));
    if (state.category) next.set('category', String(state.category));
    if (state.brand) next.set('brand', String(state.brand));
    if (state.goal) next.set('goal', String(state.goal));
    if (state.maxPrice) next.set('maxPrice', String(state.maxPrice));
    if (state.onSale) next.set('onSale', 'true');
    if (state.inStock) next.set('inStock', 'true');
    if (state.sort && state.sort !== 'featured') next.set('sort', String(state.sort));
    if (Number(state.page) > 1) next.set('page', String(state.page));
    navigate(`/shop${next.toString() ? `?${next.toString()}` : ''}`);
  };

  const resetAll = () => navigate('/shop');

  const activeCategoryName = category
    ? categories.find((c) => c.slug === category)?.name || category
    : null;
  const activeBrandName = brand
    ? brands.find((b) => b.slug === brand)?.name || brand
    : null;

  const activeChips: Array<{ label: string; clear: () => void }> = [];
  if (q) activeChips.push({ label: `Search: "${q}"`, clear: () => applyFilterUrl({ q: '' }) });
  if (activeCategoryName) {
    activeChips.push({ label: activeCategoryName, clear: () => applyFilterUrl({ category: '' }) });
  }
  if (activeBrandName) {
    activeChips.push({ label: activeBrandName, clear: () => applyFilterUrl({ brand: '' }) });
  }
  if (goal) activeChips.push({ label: goal, clear: () => applyFilterUrl({ goal: '' }) });
  if (maxPrice) {
    activeChips.push({
      label: `Under ₹${Number(maxPrice).toLocaleString('en-IN')}`,
      clear: () => applyFilterUrl({ maxPrice: '' }),
    });
  }
  if (onSale) activeChips.push({ label: 'Active Offers', clear: () => applyFilterUrl({ onSale: false }) });
  if (inStock) activeChips.push({ label: 'In Stock Only', clear: () => applyFilterUrl({ inStock: false }) });

  const filterSidebar = (
    <div className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5]">
        <span className="text-xs font-bold uppercase tracking-wider text-[#111111]">Filters</span>
        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={resetAll}
            className="text-xs font-semibold text-[#1E604A] hover:underline cursor-pointer"
          >
            Clear All
          </button>
        )}
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-2">
          Search
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-[#555555] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => applyFilterUrl({ q: e.target.value })}
            placeholder="Product or brand..."
            className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[#E5E5E5] rounded-lg focus:outline-none focus:border-[#1E604A]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-2">
          Category
        </label>
        <select
          value={category}
          onChange={(e) => applyFilterUrl({ category: e.target.value })}
          className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] rounded-lg focus:outline-none focus:border-[#1E604A]"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-2">
          Brand
        </label>
        <select
          value={brand}
          onChange={(e) => applyFilterUrl({ brand: e.target.value })}
          className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] rounded-lg focus:outline-none focus:border-[#1E604A]"
        >
          <option value="">All Brands</option>
          {brands.map((b) => (
            <option key={b.id} value={b.slug}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-2">
          Max Budget (INR)
        </label>
        <select
          value={maxPrice}
          onChange={(e) => applyFilterUrl({ maxPrice: e.target.value })}
          className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] rounded-lg focus:outline-none focus:border-[#1E604A]"
        >
          <option value="">Any Price</option>
          <option value="1000">Under ₹1,000</option>
          <option value="2000">Under ₹2,000</option>
          <option value="3500">Under ₹3,500</option>
          <option value="8000">Under ₹8,000</option>
        </select>
      </div>

      <div className="space-y-2.5 pt-3 border-t border-[#E5E5E5]">
        <label className="flex items-center gap-2.5 text-sm text-[#111111] cursor-pointer min-h-[28px]">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => applyFilterUrl({ inStock: e.target.checked })}
            className="accent-[#1E604A] w-4 h-4"
          />
          <span>In stock only</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-[#111111] cursor-pointer min-h-[28px]">
          <input
            type="checkbox"
            checked={onSale}
            onChange={(e) => applyFilterUrl({ onSale: e.target.checked })}
            className="accent-[#1E604A] w-4 h-4"
          />
          <span>Discounted offers</span>
        </label>
      </div>

      <Button variant="secondary" size="sm" className="w-full" onClick={resetAll}>
        Reset Filters
      </Button>
    </div>
  );

  const pageTitle = activeCategoryName
    ? activeCategoryName
    : activeBrandName
    ? `${activeBrandName} Supplements`
    : goal
    ? `${goal} Supplements`
    : onSale
    ? 'Active Deals & Offers'
    : 'All Supplements';

  return (
    <div className="bg-[#F7F7F7] min-h-[80vh] py-6 sm:py-8">
      <div className="nk-wrap space-y-5">
        {/* Breadcrumb */}
        <nav className="text-xs text-[#555555] flex items-center gap-2" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-[#1E604A]">Home</Link>
          <span>/</span>
          <span className="text-[#111111] font-semibold">{pageTitle}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Filter Sidebar + Purchase Protection Box (Nutrabay Listing Blueprint) */}
          <aside className="hidden lg:block lg:col-span-3 space-y-4 sticky top-[140px]">
            <div className="bg-white p-5 rounded-xl border border-[#E5E5E5]">
              {filterSidebar}
            </div>

            <div className="bg-white p-5 rounded-xl border border-[#E5E5E5] space-y-2.5">
              <div className="flex items-center gap-2 text-[#1E604A]">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <p className="text-xs font-bold uppercase tracking-wider">Purchase Protection</p>
              </div>
              <p className="text-xs text-[#555555] leading-relaxed">
                100% genuine sealed supplement stock sourced directly from authorized Indian
                distributors with 48-hour damaged/wrong-item replacement support.
              </p>
            </div>
          </aside>

          {/* Right Main Listing Column */}
          <div className="lg:col-span-9 space-y-5">
            {/* Category Header Banner */}
            <div className="bg-white border border-[#E5E5E5] rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#111111]">
                      {pageTitle}
                    </h1>
                    <span className="text-xs font-semibold text-[#555555] tabular-nums">
                      ({total} item{total === 1 ? '' : 's'})
                    </span>
                  </div>
                  <p className="text-xs text-[#555555] mt-1">
                    Verified authentic batches · Sealed manufacturer packaging · Pan-India dispatch
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="lg:hidden"
                    onClick={() => setMobileFilters(!mobileFilters)}
                  >
                    <Filter className="w-4 h-4" />
                    Filters
                  </Button>
                  <select
                    aria-label="Sort products"
                    value={sort}
                    onChange={(e) => applyFilterUrl({ sort: e.target.value })}
                    className="h-10 px-3 text-xs sm:text-sm font-semibold bg-white border border-[#E5E5E5] rounded-lg text-[#111111] focus:outline-none focus:border-[#1E604A]"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="newest">Newest First</option>
                    <option value="rating">Top Rated</option>
                  </select>
                </div>
              </div>

              {/* Quick Pills + Active Filter Chips */}
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E5E5E5]">
                {[
                  { label: 'All Items', active: !category && !maxPrice && !onSale, onClick: resetAll },
                  {
                    label: 'Whey Protein',
                    active: category === 'whey-protein',
                    onClick: () =>
                      applyFilterUrl({ category: category === 'whey-protein' ? '' : 'whey-protein' }),
                  },
                  {
                    label: 'Creatine',
                    active: category === 'creatine',
                    onClick: () =>
                      applyFilterUrl({ category: category === 'creatine' ? '' : 'creatine' }),
                  },
                  {
                    label: 'Under ₹1,000',
                    active: maxPrice === '1000',
                    onClick: () => applyFilterUrl({ maxPrice: maxPrice === '1000' ? '' : '1000' }),
                  },
                  {
                    label: 'Under ₹2,000',
                    active: maxPrice === '2000',
                    onClick: () => applyFilterUrl({ maxPrice: maxPrice === '2000' ? '' : '2000' }),
                  },
                ].map((pill) => (
                  <button
                    key={pill.label}
                    type="button"
                    onClick={pill.onClick}
                    className={`inline-flex items-center whitespace-nowrap px-3.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                      pill.active
                        ? 'bg-[#1E604A] text-white border-[#1E604A]'
                        : 'bg-[#F7F7F7] text-[#111111] border-[#E5E5E5] hover:border-[#1E604A]'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}

                {activeChips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={chip.clear}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#EAF4F0] text-[#1E604A] border border-[#1E604A]/25 cursor-pointer"
                  >
                    <span>{chip.label}</span>
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>

            {mobileFilters && (
              <div className="lg:hidden p-5 rounded-xl bg-white border border-[#E5E5E5]">
                <div className="flex justify-between items-center mb-4">
                  <span className="font-display font-bold text-sm text-[#111111]">Filter Catalog</span>
                  <button
                    type="button"
                    onClick={() => setMobileFilters(false)}
                    aria-label="Close filters"
                    className="p-2"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {filterSidebar}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-[320px] sm:h-[390px]" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-xl border border-[#E5E5E5] space-y-3">
                <p className="font-display font-bold text-lg text-[#111111]">
                  No matching supplements found
                </p>
                <p className="text-sm text-[#555555]">
                  Try removing a price or category filter to view more catalog items.
                </p>
                <Button variant="primary" onClick={resetAll}>
                  Reset Filters
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-4">
                  {products.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
                {totalPages > 1 && (
                  <div className="pt-6 flex items-center justify-center gap-3">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => applyFilterUrl({ page: page - 1 })}
                    >
                      Previous
                    </Button>
                    <span className="text-xs font-semibold px-3 text-[#111111] tabular-nums">
                      Page {page} of {totalPages}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => applyFilterUrl({ page: page + 1 })}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
