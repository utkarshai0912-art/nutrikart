import rawCatalog from '../../data/import/nutrikart_public_catalog.json';
import type { Brand, CartSummary, Category, ProductDetail, ProductSummary, ProductVariant, StorefrontData } from '../types';

const STATIC_CART_KEY = 'nk_static_cart_v1';
const FREE_SHIPPING_THRESHOLD_PAISE = 149900;
const STANDARD_SHIPPING_PAISE = 7900;

interface StaticCartState {
  items: Array<{ variantId: string; quantity: number }>;
  couponCode: string | null;
}

const categoryList: Category[] = rawCatalog.categories.map((c, idx) => ({
  id: `cat-${idx + 1}`,
  slug: c.slug,
  name: c.name,
  description: c.description || null,
  goal_tag: c.goal_tag || null,
  image_url: c.image_url || null,
  product_count: rawCatalog.products.filter((p) => p.category_slug === c.slug).length,
}));

const brandList: Brand[] = rawCatalog.brands.map((b, idx) => ({
  id: `brand-${idx + 1}`,
  slug: b.slug,
  name: b.name,
  origin_country: b.origin_country || null,
  description: b.description || null,
  logo_url: b.logo_url || null,
  is_featured: b.is_featured ? 1 : 0,
  product_count: rawCatalog.products.filter((p) => p.brand_slug === b.slug).length,
}));

const catBySlug = new Map(categoryList.map((c) => [c.slug, c]));
const brandBySlug = new Map(brandList.map((b) => [b.slug, b]));

function mapVariant(v: (typeof rawCatalog.products)[number]['variants'][number], idx: number): ProductVariant {
  const mrpPaise = Math.round(v.mrp_inr * 100);
  const salePricePaise = Math.round(v.sale_price_inr * 100);
  const discountPercent =
    mrpPaise > salePricePaise ? Math.round(((mrpPaise - salePricePaise) / mrpPaise) * 100) : 0;
  return {
    id: `var-${v.sku.toLowerCase()}`,
    sku: v.sku,
    title: v.title,
    sizeLabel: v.size_label,
    flavor: v.flavor ?? null,
    mrpPaise,
    salePricePaise,
    discountPercent,
    weightGrams: v.weight_grams ?? null,
    isDefault: v.is_default ?? idx === 0,
    availableStock: v.stock_quantity,
  };
}

const productEntries: Array<{ summary: ProductSummary; detail: ProductDetail }> = rawCatalog.products.map(
  (p, idx) => {
    const brand = brandBySlug.get(p.brand_slug) || brandList[0];
    const cat = catBySlug.get(p.category_slug) || categoryList[0];
    const variants = p.variants.map(mapVariant);
    const defVar = variants.find((v) => v.isDefault) || variants[0];
    const id = `prod-${idx + 1}`;
    const summary: ProductSummary = {
      id,
      slug: p.slug,
      name: p.name,
      shortDescription: p.short_description,
      goalTags: p.goal_tags || [],
      isBestSeller: Boolean(p.is_best_seller),
      isNewArrival: Boolean(p.is_new_arrival),
      isFeatured: Boolean(p.is_featured),
      verificationStatus: p.verification_status || 'verified_public_listing',
      ratingAvg: p.is_best_seller ? 4.8 : 4.6,
      reviewCount: p.is_best_seller ? 12 + idx : 4 + idx,
      brand: { id: brand.id, slug: brand.slug, name: brand.name },
      category: { id: cat.id, slug: cat.slug, name: cat.name },
      defaultVariant: defVar,
      imageUrl: p.image_url,
    };
    const detail: ProductDetail = {
      ...summary,
      description: p.description,
      ingredients: p.ingredients ?? null,
      nutritionFacts: (p.nutrition_facts as Record<string, string | number> | null) ?? null,
      sourceUrl: p.source_url ?? null,
      brand: {
        id: brand.id,
        slug: brand.slug,
        name: brand.name,
        originCountry: brand.origin_country,
      },
      variants,
      images: [{ id: `img-${id}`, image_url: p.image_url, alt_text: p.name, is_primary: 1 }],
      reviews: [],
    };
    return { summary, detail };
  }
);

const maxDiscountPercent = Math.max(
  0,
  ...productEntries.flatMap((e) => e.detail.variants.map((v) => v.discountPercent))
);

function readStaticCart(): StaticCartState {
  try {
    const raw = localStorage.getItem(STATIC_CART_KEY);
    if (raw) return JSON.parse(raw) as StaticCartState;
  } catch {
    // ignore storage errors
  }
  return { items: [], couponCode: null };
}

function writeStaticCart(state: StaticCartState): CartSummary {
  try {
    localStorage.setItem(STATIC_CART_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
  return buildCartSummary(state);
}

function buildCartSummary(state: StaticCartState): CartSummary {
  const items = state.items
    .map((entry) => {
      const found = productEntries.find((p) =>
        p.detail.variants.some((v) => v.id === entry.variantId)
      );
      if (!found) return null;
      const variant = found.detail.variants.find((v) => v.id === entry.variantId)!;
      const quantity = Math.max(1, Math.min(50, entry.quantity));
      return {
        id: `ci-${variant.id}`,
        variantId: variant.id,
        sku: variant.sku,
        productId: found.summary.id,
        productSlug: found.summary.slug,
        productName: found.summary.name,
        brandName: found.summary.brand.name,
        variantTitle: variant.title,
        sizeLabel: variant.sizeLabel,
        flavor: variant.flavor,
        mrpPaise: variant.mrpPaise,
        salePricePaise: variant.salePricePaise,
        quantity,
        lineTotalPaise: variant.salePricePaise * quantity,
        availableStock: variant.availableStock,
        imageUrl: found.summary.imageUrl,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotalPaise = items.reduce((s, it) => s + it.lineTotalPaise, 0);
  let discountPaise = 0;
  let appliedCoupon: { code: string; description: string | null } | null = null;

  if (state.couponCode === 'NUTRI10' && subtotalPaise >= 150000) {
    discountPaise = Math.min(50000, Math.round(subtotalPaise * 0.1));
    appliedCoupon = { code: 'NUTRI10', description: '10% off orders above ₹1,500 (up to ₹500)' };
  } else if (state.couponCode === 'FIT200' && subtotalPaise >= 200000) {
    discountPaise = 20000;
    appliedCoupon = { code: 'FIT200', description: 'Flat ₹200 off orders above ₹2,000' };
  }

  const afterDiscount = Math.max(0, subtotalPaise - discountPaise);
  const shippingPaise =
    items.length === 0 || afterDiscount >= FREE_SHIPPING_THRESHOLD_PAISE ? 0 : STANDARD_SHIPPING_PAISE;

  return {
    cartId: 'static-netlify-cart',
    items,
    itemCount: items.reduce((s, it) => s + it.quantity, 0),
    subtotalPaise,
    discountPaise,
    shippingPaise,
    freeShippingThresholdPaise: FREE_SHIPPING_THRESHOLD_PAISE,
    totalPaise: afterDiscount + shippingPaise,
    appliedCoupon,
  };
}

export function handleStaticFallback(
  path: string,
  options: RequestInit & { bodyJson?: unknown }
): unknown {
  const url = new URL(path, 'https://nutrikart-web.netlify.app');
  const p = url.pathname;
  const method = (options.method || 'GET').toUpperCase();
  const body = (options.bodyJson || {}) as Record<string, unknown>;

  if (p === '/api/catalog/storefront') {
    const data: StorefrontData = {
      announcementBar: {
        enabled: true,
        text: '100% Genuine Products Sourced from Authorized Distributors · Dispatched in 1–3 Working Days Across India',
        linkText: 'Shop Catalog',
        linkHref: '/shop',
      },
      cmsHome: {
        heroEyebrow: 'AUTHORIZED INDIAN & IMPORTED NUTRITION',
        heroTitle: 'Fuel Your Best',
        heroSubtitle: 'Premium Supplements. Better Performance. A Healthier You.',
        heroPrimaryCta: 'Shop Now',
        heroSecondaryCta: 'Browse Categories',
        promoBannerTitle: 'Ask the NutriKart AI Shopping Assistant',
        promoBannerBody: 'Compare formulas and filter by budget in INR.',
      },
      storeInfo: rawCatalog.business,
      policies: rawCatalog.policies,
      shippingTax: {
        freeShippingThresholdPaise: FREE_SHIPPING_THRESHOLD_PAISE,
        standardShippingPaise: STANDARD_SHIPPING_PAISE,
      },
      categories: categoryList,
      brands: brandList,
      bestSellers: productEntries.filter((e) => e.summary.isBestSeller).map((e) => e.summary),
      newArrivals: productEntries.filter((e) => e.summary.isNewArrival).map((e) => e.summary),
      recentReviews: [],
      activeCoupons: [
        {
          code: 'NUTRI10',
          description: '10% off orders above ₹1,500 (up to ₹500)',
          discount_type: 'percentage',
          discount_value: 10,
          min_order_paise: 150000,
        },
      ],
      maxDiscountPercent,
    };
    return data;
  }

  if (p === '/api/catalog/categories') return { categories: categoryList };
  if (p === '/api/catalog/brands') return { brands: brandList };

  if (p === '/api/catalog/products') {
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const cat = url.searchParams.get('category') || '';
    const brand = url.searchParams.get('brand') || '';
    const goal = url.searchParams.get('goal') || '';
    const maxPrice = Number(url.searchParams.get('maxPrice') || 0);
    const onSale = url.searchParams.get('onSale') === 'true';
    const inStock = url.searchParams.get('inStock') === 'true';
    const sort = url.searchParams.get('sort') || 'featured';
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.min(48, Math.max(1, Number(url.searchParams.get('limit') || 12)));

    let list = productEntries.map((e) => e.summary).filter((prod) => {
      if (q) {
        const hay = `${prod.name} ${prod.brand.name} ${prod.category.name} ${prod.shortDescription}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (cat && prod.category.slug !== cat) return false;
      if (brand && prod.brand.slug !== brand) return false;
      if (goal && !prod.goalTags.some((g) => g.toLowerCase() === goal.toLowerCase())) return false;
      if (maxPrice > 0 && prod.defaultVariant.salePricePaise > maxPrice * 100) return false;
      if (onSale && prod.defaultVariant.discountPercent <= 0) return false;
      if (inStock && prod.defaultVariant.availableStock <= 0) return false;
      return true;
    });

    if (sort === 'price_asc') {
      list = [...list].sort((a, b) => a.defaultVariant.salePricePaise - b.defaultVariant.salePricePaise);
    } else if (sort === 'price_desc') {
      list = [...list].sort((a, b) => b.defaultVariant.salePricePaise - a.defaultVariant.salePricePaise);
    } else if (sort === 'bestseller') {
      list = [...list].sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
    }

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const slice = list.slice((page - 1) * limit, page * limit);
    return { products: slice, pagination: { total, page, limit, totalPages } };
  }

  if (p.startsWith('/api/catalog/products/')) {
    const slug = p.replace('/api/catalog/products/', '').split('/')[0];
    const entry = productEntries.find((e) => e.detail.slug === slug);
    if (!entry) throw new Error('Product not found');
    const relatedProducts = productEntries
      .filter((e) => e.detail.slug !== slug && e.detail.category.slug === entry.detail.category.slug)
      .slice(0, 4)
      .map((e) => e.summary);
    return { product: entry.detail, relatedProducts };
  }

  if (p === '/api/cart' && method === 'GET') return { cart: buildCartSummary(readStaticCart()) };
  if (p === '/api/cart/items' && method === 'POST') {
    const state = readStaticCart();
    const variantId = String(body.variantId || '');
    const quantity = Number(body.quantity || 1);
    const existing = state.items.find((i) => i.variantId === variantId);
    if (existing) existing.quantity = Math.min(50, existing.quantity + quantity);
    else state.items.push({ variantId, quantity });
    return { cart: writeStaticCart(state) };
  }
  if (p.startsWith('/api/cart/items/') && method === 'PATCH') {
    const id = p.replace('/api/cart/items/', '');
    const state = readStaticCart();
    const qty = Number(body.quantity || 0);
    state.items =
      qty <= 0
        ? state.items.filter((i) => `ci-${i.variantId}` !== id)
        : state.items.map((i) => (`ci-${i.variantId}` === id ? { ...i, quantity: qty } : i));
    return { cart: writeStaticCart(state) };
  }
  if (p.startsWith('/api/cart/items/') && method === 'DELETE') {
    const id = p.replace('/api/cart/items/', '');
    const state = readStaticCart();
    state.items = state.items.filter((i) => `ci-${i.variantId}` !== id);
    return { cart: writeStaticCart(state) };
  }
  if (p === '/api/cart/coupon' && method === 'POST') {
    const code = String(body.code || '').trim().toUpperCase();
    const state = readStaticCart();
    if (!['NUTRI10', 'FIT200'].includes(code)) throw new Error('Invalid or inapplicable coupon code.');
    state.couponCode = code;
    return { cart: writeStaticCart(state) };
  }
  if (p === '/api/cart/coupon' && method === 'DELETE') {
    const state = readStaticCart();
    state.couponCode = null;
    return { cart: writeStaticCart(state) };
  }

  if (p === '/api/ai/chat' && method === 'POST') {
    const msg = String(body.message || '').toLowerCase();
    const matches = productEntries
      .filter((e) => {
        if (msg.includes('creatine')) return e.summary.category.slug === 'creatine';
        if (msg.includes('2,000') || msg.includes('2000') || msg.includes('budget')) {
          return e.summary.defaultVariant.salePricePaise <= 200000;
        }
        return e.summary.isBestSeller;
      })
      .slice(0, 3)
      .map((e) => ({
        id: e.summary.id,
        slug: e.summary.slug,
        name: e.summary.name,
        brandName: e.summary.brand.name,
        defaultVariantId: e.summary.defaultVariant.id,
        sizeLabel: e.summary.defaultVariant.sizeLabel,
        salePricePaise: e.summary.defaultVariant.salePricePaise,
        stockQuantity: e.summary.defaultVariant.availableStock,
        imageUrl: e.summary.imageUrl,
      }));
    return {
      conversationId: null,
      reply: `Here are matching NutriKart products from the live catalog. Dietary supplements only — consult a physician if you have medical conditions.`,
      products: matches,
      suggestedActions: ['Show creatine', 'Under ₹2,000'],
      handoffSuggested: false,
    };
  }

  if (p === '/api/auth/me') return { user: null };
  if (p === '/api/auth/admin-status') return { hasStaffAccount: true };
  if (p === '/api/analytics/event') return { ok: true };

  throw new Error(
    'This action requires the Express/Supabase backend server. Configure VITE_API_BASE_URL in Netlify or run the full-stack server.'
  );
}
