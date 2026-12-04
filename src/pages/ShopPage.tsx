import { useEffect, useState } from 'react';
import { Filter, Search, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useRouter } from '../lib/router';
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

  // Sync URL query changes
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

  const filterSidebar = (
    <div className="space-y-6">
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#525860] mb-2">
          Search
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-[#525860] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => applyFilterUrl({ q: e.target.value })}
            placeholder="Product or brand..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-black/15 rounded-lg"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#525860] mb-2">
          Category
        </label>
        <select
          value={category}
          onChange={(e) => applyFilterUrl({ category: e.target.value })}
          className="w-full px-3 py-2 text-sm bg-white border border-black/15 rounded-lg"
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
        <label className="block text-xs font-bold uppercase tracking-wider text-[#525860] mb-2">
          Brand
        </label>
        <select
          value={brand}
          onChange={(e) => applyFilterUrl({ brand: e.target.value })}
          className="w-full px-3 py-2 text-sm bg-white border border-black/15 rounded-lg"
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
        <label className="block text-xs font-bold uppercase tracking-wider text-[#525860] mb-2">
          Max Budget (INR)
        </label>
        <select
          value={maxPrice}
          onChange={(e) => applyFilterUrl({ maxPrice: e.target.value })}
          className="w-full px-3 py-2 text-sm bg-white border border-black/15 rounded-lg"
        >
          <option value="">Any Price</option>
          <option value="1000">Under ₹1,000</option>
          <option value="2000">Under ₹2,000</option>
          <option value="3500">Under ₹3,500</option>
          <option value="8000">Under ₹8,000</option>
        </select>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-black/10">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => applyFilterUrl({ inStock: e.target.checked })}
            className="accent-[#111315]"
          />
          <span>In stock only</span>
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={onSale}
            onChange={(e) => applyFilterUrl({ onSale: e.target.checked })}
            className="accent-[#111315]"
          />
          <span>Discounted offers</span>
        </label>
      </div>

      <Button variant="secondary" size="sm" className="w-full" onClick={resetAll}>
        Clear Filters
      </Button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-black/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">
            {goal ? `${goal} Supplements` : onSale ? 'Active Offers' : 'Supplement Catalog'}
          </h1>
          <p className="text-sm text-[#525860] mt-1">
            {total} verified listing{total === 1 ? '' : 's'} available
          </p>
        </div>

        <div className="flex items-center gap-3">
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
            className="px-3 py-2 text-sm bg-white border border-black/15 rounded-lg"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest First</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      {mobileFilters && (
        <div className="lg:hidden mt-4 p-4 rounded-xl bg-[#F6F7F5] border border-black/10">
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-sm">Filters</span>
            <button type="button" onClick={() => setMobileFilters(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          {filterSidebar}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3 bg-[#F6F7F5] p-5 rounded-xl border border-black/10 h-fit">
          {filterSidebar}
        </aside>

        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-80" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 bg-[#F6F7F5] rounded-2xl border border-black/10 space-y-3">
              <p className="font-display font-bold text-lg">No matching supplements found</p>
              <p className="text-sm text-[#525860]">
                Try removing a price or category filter to view more catalog items.
              </p>
              <Button variant="secondary" onClick={resetAll}>
                Reset Filters
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => applyFilterUrl({ page: page - 1 })}
                  >
                    Previous
                  </Button>
                  <span className="text-xs font-semibold px-3">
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
  );
}
