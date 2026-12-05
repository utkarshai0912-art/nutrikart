import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Heart,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { trackEvent } from '../lib/analytics';
import { apiFetch } from '../lib/api';
import { formatDate, formatInr } from '../lib/format';
import { Link, useRouter } from '../lib/router';
import type { ProductDetail, ProductSummary } from '../types';
import { MetaTags } from '../components/seo/MetaTags';
import { ProductCard } from '../components/store/ProductCard';
import { Badge, Button, Skeleton } from '../components/ui/Primitives';

export function ProductDetailPage({ slug }: { slug: string }) {
  const { addItem } = useCart();
  const { user } = useAuth();
  const { navigate } = useRouter();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<ProductSummary[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [activeInfoTab, setActiveInfoTab] = useState<'overview' | 'nutrition' | 'authenticity'>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState<string | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);

  const loadProduct = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ product: ProductDetail; relatedProducts: ProductSummary[] }>(
        `/api/catalog/products/${slug}`
      );
      setProduct(data.product);
      setRelated(data.relatedProducts);
      const def = data.product.variants.find((v) => v.isDefault) || data.product.variants[0];
      if (def) setSelectedVariantId(def.id);
      trackEvent('product_view', `/product/${slug}`, {
        productId: data.product.id,
        brand: data.product.brand.name,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Product not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProduct();
  }, [slug]);

  if (loading) {
    return (
      <div className="nk-wrap py-12 grid md:grid-cols-2 gap-10">
        <Skeleton className="aspect-square" />
        <Skeleton className="h-[440px]" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-display font-bold text-[#111111]">Product Unavailable</h1>
        <p className="text-sm text-[#555555]">{error}</p>
        <Button onClick={() => navigate('/shop')}>Back to Shop</Button>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const primaryImage = product.images[0]?.image_url || '/images/real/prod-whey-mb.webp';
  const inStock = (activeVariant?.availableStock ?? 0) > 0;
  const pricePer100g =
    activeVariant?.weightGrams && activeVariant.weightGrams > 0
      ? Math.round((activeVariant.salePricePaise / activeVariant.weightGrams) * 100)
      : null;

  const handleAddToCart = async () => {
    if (!activeVariant) return;
    await addItem(activeVariant.id, qty);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 1800);
  };

  const handleBuyNow = async () => {
    if (!activeVariant) return;
    await addItem(activeVariant.id, qty);
    navigate('/checkout');
  };

  const handlePincodeCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
      setPincodeResult('Enter a valid 6-digit Indian delivery pincode.');
      return;
    }
    setPincodeResult(
      `Deliverable to ${cleaned} — dispatched sealed from Agra in 1–3 working days. Prepaid & COD available.`
    );
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewMessage(null);
    try {
      await apiFetch(`/api/catalog/products/${product.slug}/reviews`, {
        method: 'POST',
        bodyJson: { rating: reviewRating, title: reviewTitle || undefined, body: reviewBody },
      });
      setReviewTitle('');
      setReviewBody('');
      setReviewMessage('Review submitted.');
      await loadProduct();
    } catch (err) {
      setReviewMessage(err instanceof Error ? err.message : 'Unable to post review.');
    }
  };

  return (
    <div className="bg-white text-[#111111]">
      <MetaTags
        title={`${product.name} — ${product.brand.name} | NutriKart`}
        description={product.shortDescription}
        canonicalPath={`/product/${product.slug}`}
        structuredData={
          activeVariant
            ? {
                '@context': 'https://schema.org',
                '@type': 'Product',
                name: product.name,
                description: product.shortDescription,
                brand: { '@type': 'Brand', name: product.brand.name },
                sku: activeVariant.sku,
                image: `https://www.nutrikart.co.in${primaryImage}`,
                offers: {
                  '@type': 'Offer',
                  priceCurrency: 'INR',
                  price: (activeVariant.salePricePaise / 100).toFixed(2),
                  availability: inStock
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
                },
              }
            : null
        }
      />

      <div className="nk-wrap py-6 sm:py-8 pb-24 sm:pb-14 space-y-12">
        {/* Breadcrumb */}
        <nav className="text-xs text-[#555555] flex items-center gap-2" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-[#1E604A]">Home</Link>
          <span>/</span>
          <Link to={`/shop?category=${product.category.slug}`} className="hover:text-[#1E604A]">
            {product.category.name}
          </Link>
          <span>/</span>
          <span className="text-[#111111] font-semibold truncate">{product.name}</span>
        </nav>

        {/* Main 2-Column Nutrabay PDP Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Sticky Gallery Column */}
          <div className="lg:col-span-6 lg:sticky lg:top-[140px] space-y-3">
            <div
              onClick={() => setZoomed(!zoomed)}
              className="relative bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl aspect-square overflow-hidden cursor-zoom-in flex items-center justify-center"
            >
              <img
                src={primaryImage}
                alt={`${product.brand.name} ${product.name} — ${activeVariant?.title || ''}`}
                decoding="async"
                width={640}
                height={640}
                className={`w-full h-full object-contain p-8 transition-transform duration-300 ${
                  zoomed ? 'scale-150' : 'scale-100'
                }`}
              />

              {/* Top-Left Authenticity Badge + Veg Mark */}
              <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-[#E5E5E5] text-[11px] font-bold text-[#1E604A] shadow-2xs">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  100% Authentic
                </span>
              </div>

              <span className="absolute bottom-3.5 right-3.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E5E5] text-xs font-semibold text-[#111111] flex items-center gap-1.5 shadow-2xs">
                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                {zoomed ? 'Reset zoom' : 'Click to zoom'}
              </span>
            </div>

            {/* Trust Icons Row Beneath Image */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              {[
                { icon: ShieldCheck, label: 'Authorized Lot' },
                { icon: Lock, label: 'Sealed Quality' },
                { icon: RotateCcw, label: '48h Replacement' },
              ].map((t) => (
                <div
                  key={t.label}
                  className="py-2.5 px-2 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] flex flex-col items-center gap-1"
                >
                  <t.icon className="w-4 h-4 text-[#1E604A]" aria-hidden="true" />
                  <span className="text-[11px] font-semibold text-[#111111]">{t.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Conversion & Details Column */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/shop?brand=${product.brand.slug}`}>
                  <Badge tone="green">{product.brand.name}</Badge>
                </Link>
                <Badge tone="neutral">{product.category.name}</Badge>
                {activeVariant && activeVariant.discountPercent > 0 && (
                  <Badge tone="lime">{activeVariant.discountPercent}% OFF</Badge>
                )}
              </div>

              <h1 className="mt-3 text-2xl sm:text-3xl font-display font-bold text-[#111111] leading-snug">
                {product.name}
              </h1>

              {/* Rating Summary Row */}
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                <a
                  href="#pdp-reviews"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F7F7F7] border border-[#E5E5E5] text-[#111111] font-bold hover:border-[#1E604A]"
                >
                  <Star className="w-3.5 h-3.5 fill-[#1E604A] text-[#1E604A]" aria-hidden="true" />
                  <span className="tabular-nums">{product.ratingAvg || 'New'}</span>
                  <span className="font-normal text-[#555555] tabular-nums">
                    ({product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'})
                  </span>
                </a>
                <span className="inline-flex items-center gap-1.5 text-[#555555]">
                  <span className="w-3.5 h-3.5 rounded-[2px] border border-[#1E604A] flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1E604A]" />
                  </span>
                  Vegetarian
                </span>
              </div>

              <p className="mt-3 text-sm text-[#555555] leading-relaxed">
                {product.shortDescription}
              </p>
            </div>

            {/* Pricing Panel */}
            {activeVariant && (
              <div className="p-4 sm:p-5 rounded-xl bg-[#F7F7F7] border border-[#E5E5E5] space-y-2">
                <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
                  <span className="text-3xl font-display font-extrabold text-[#111111]">
                    {formatInr(activeVariant.salePricePaise)}
                  </span>
                  {activeVariant.mrpPaise > activeVariant.salePricePaise && (
                    <span className="text-sm text-[#555555] line-through">
                      MRP {formatInr(activeVariant.mrpPaise)}
                    </span>
                  )}
                  {activeVariant.discountPercent > 0 && (
                    <span className="text-xs font-bold text-[#1E604A]">
                      Save {formatInr(activeVariant.mrpPaise - activeVariant.salePricePaise)} (
                      {activeVariant.discountPercent}% OFF)
                    </span>
                  )}
                  {pricePer100g && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white border border-[#E5E5E5] text-[#111111]">
                      {formatInr(pricePer100g)} / 100 g
                    </span>
                  )}
                </div>
                <p className="text-xs flex flex-wrap items-center gap-1.5 pt-1">
                  {inStock ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#1E604A]" aria-hidden="true" />
                      <span className="font-bold text-[#1E604A] tabular-nums">
                        In Stock ({activeVariant.availableStock} units ready to dispatch)
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-[#111111]" aria-hidden="true" />
                      <span className="font-bold text-[#111111]">Currently Out of Stock</span>
                    </>
                  )}
                  <span className="text-[#555555]">· Inclusive of all taxes</span>
                </p>
              </div>
            )}

            {/* Variant Selector */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#555555]">
                Select Pack Size / Flavour
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const selected = v.id === activeVariant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums inline-flex items-center gap-1.5 whitespace-nowrap ${
                        selected
                          ? 'bg-[#EAF4F0] text-[#1E604A] border-[#1E604A] font-bold'
                          : 'bg-white text-[#111111] border-[#E5E5E5] hover:border-[#1E604A]'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                      <span>
                        {v.title} · {formatInr(v.salePricePaise)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Primary Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="inline-flex items-center border border-[#E5E5E5] rounded-lg bg-white h-12">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-11 h-full flex items-center justify-center hover:bg-[#F7F7F7] rounded-l-lg cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-bold tabular-nums">{qty}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => Math.min(activeVariant?.availableStock || 1, q + 1))}
                  className="w-11 h-full flex items-center justify-center hover:bg-[#F7F7F7] rounded-r-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <Button
                variant="primary"
                size="lg"
                disabled={!inStock}
                onClick={() => void handleAddToCart()}
                className="flex-1 min-w-[160px]"
              >
                {addedToCart ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                {addedToCart ? 'Added to Cart' : 'Add to Cart'}
              </Button>

              <Button
                variant="dark"
                size="lg"
                disabled={!inStock}
                onClick={() => void handleBuyNow()}
              >
                Buy Now
              </Button>

              {user && (
                <Button
                  variant="secondary"
                  size="lg"
                  aria-label="Add to wishlist"
                  onClick={() => void apiFetch(`/api/wishlist/${product.id}`, { method: 'POST' })}
                >
                  <Heart className="w-4 h-4" />
                </Button>
              )}
            </div>

            {/* Pincode Delivery Checker */}
            <form
              onSubmit={handlePincodeCheck}
              className="p-4 rounded-xl bg-[#F7F7F7] border border-[#E5E5E5] space-y-2.5"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#111111]">
                <Truck className="w-4 h-4 text-[#1E604A]" aria-hidden="true" />
                <span>Check Pan-India Delivery &amp; COD</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Enter 6-digit pincode (e.g. 282010)"
                  aria-label="Delivery pincode"
                  className="flex-1 h-10 px-3.5 text-sm bg-white border border-[#E5E5E5] rounded-lg focus:outline-none focus:border-[#1E604A] tabular-nums"
                />
                <Button type="submit" variant="secondary" size="sm" className="!min-h-[40px]">
                  Check
                </Button>
              </div>
              {pincodeResult && (
                <p className="text-xs text-[#1E604A] font-semibold" role="status">
                  {pincodeResult}
                </p>
              )}
            </form>

            {/* Nutrabay Tabbed Product Info Panel */}
            <div className="border border-[#E5E5E5] rounded-xl overflow-hidden bg-white">
              <div className="flex border-b border-[#E5E5E5] bg-[#F7F7F7] overflow-x-auto nk-no-scrollbar">
                {[
                  ['overview', 'Overview'],
                  ['nutrition', 'Ingredients & Facts'],
                  ['authenticity', 'Sourcing & Returns'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveInfoTab(id as typeof activeInfoTab)}
                    className={`px-4 py-3 text-xs font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                      activeInfoTab === id
                        ? 'text-[#1E604A] border-[#1E604A] bg-white'
                        : 'text-[#555555] border-transparent hover:text-[#111111]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="p-4 sm:p-5 text-xs sm:text-sm text-[#555555] leading-relaxed">
                {activeInfoTab === 'overview' && <p>{product.description}</p>}
                {activeInfoTab === 'nutrition' && (
                  <div className="space-y-2">
                    <p className="font-bold text-[#111111]">Ingredients &amp; Nutrition Facts</p>
                    {product.ingredients || product.nutritionFacts ? (
                      <p>{product.ingredients}</p>
                    ) : (
                      <p>
                        Detailed per-serving nutrition panel is marked pending direct merchant
                        export (status: <code>{product.verificationStatus}</code>). Inspect the
                        sealed physical pack label upon delivery before use.
                      </p>
                    )}
                  </div>
                )}
                {activeInfoTab === 'authenticity' && (
                  <ul className="space-y-1.5 list-disc pl-4">
                    <li>Sourced directly via authorized Indian brand distribution channels.</li>
                    <li>Complies with FSSAI labeling requirements for dietary supplements.</li>
                    <li>
                      48-hour replacement eligible with unboxing video for transit damage or wrong
                      SKU delivery.
                    </li>
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews */}
        <section id="pdp-reviews" className="pt-10 border-t border-[#E5E5E5] grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-xl font-display font-bold text-[#111111]">
              Customer Ratings &amp; Reviews
            </h2>
            {user ? (
              <form
                onSubmit={handleReviewSubmit}
                className="p-5 rounded-xl bg-[#F7F7F7] border border-[#E5E5E5] space-y-3"
              >
                <p className="text-sm font-bold text-[#111111]">Write a Review</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewRating ? 'fill-[#1E604A] text-[#1E604A]' : 'text-[#555555]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Headline (optional)"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] rounded-lg focus:outline-none focus:border-[#1E604A]"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Share your experience with packaging, seal, and delivery..."
                  value={reviewBody}
                  onChange={(e) => setReviewBody(e.target.value)}
                  className="w-full p-3 text-sm bg-white border border-[#E5E5E5] rounded-lg focus:outline-none focus:border-[#1E604A]"
                />
                <Button type="submit" size="sm">
                  Submit Review
                </Button>
                {reviewMessage && <p className="text-xs text-[#1E604A] font-semibold">{reviewMessage}</p>}
              </form>
            ) : (
              <p className="text-sm text-[#555555]">
                <Link to="/login" className="text-[#1E604A] font-bold underline">
                  Sign in
                </Link>{' '}
                to leave a verified product review.
              </p>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {product.reviews.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#F7F7F7] border border-[#E5E5E5] text-sm text-[#555555]">
                No customer reviews yet for this product. NutriKart displays authentic user
                submissions only.
              </div>
            ) : (
              product.reviews.map((r) => (
                <div key={r.id} className="p-5 rounded-xl border border-[#E5E5E5] bg-white space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#111111]">{r.author_name}</span>
                      {r.is_verified_purchase === 1 && (
                        <Badge tone="success">Verified Purchase</Badge>
                      )}
                    </div>
                    <span className="text-xs text-[#555555] tabular-nums">
                      {formatDate(r.created_at)}
                    </span>
                  </div>
                  {r.title && <p className="text-sm font-bold text-[#111111]">{r.title}</p>}
                  <p className="text-sm text-[#555555]">{r.body}</p>
                </div>
              ))
            )}
          </div>
        </section>

        {related.length > 0 && (
          <section className="pt-10 border-t border-[#E5E5E5]">
            <h2 className="text-xl font-display font-bold text-[#111111] mb-6">
              Similar &amp; Related Supplements
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* Mobile Sticky Bottom Action Bar */}
        {activeVariant && (
          <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#E5E5E5] px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
            <div className="tabular-nums">
              <p className="text-[11px] font-semibold text-[#555555]">{activeVariant.sizeLabel}</p>
              <p className="text-base font-display font-extrabold text-[#111111]">
                {formatInr(activeVariant.salePricePaise)}
              </p>
            </div>
            <Button
              variant="primary"
              size="md"
              disabled={!inStock}
              onClick={() => void handleAddToCart()}
              className="flex-1"
            >
              <ShoppingBag className="w-4 h-4" />
              {inStock ? 'Add to Cart' : 'Out of Stock'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
