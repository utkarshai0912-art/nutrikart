import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Heart,
  Minus,
  Plus,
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState<string | null>(null);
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
        <Skeleton className="h-[420px]" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-display font-bold">Product Unavailable</h1>
        <p className="text-sm text-[#525860]">{error}</p>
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
    <div className="nk-wrap py-8 sm:py-12 pb-24 sm:pb-12 space-y-16">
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

      <nav className="text-xs text-[#525860] flex items-center gap-2" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-[#111315]">Home</Link>
        <span>/</span>
        <Link to={`/shop?category=${product.category.slug}`} className="hover:text-[#111315]">
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-[#111315] font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Crisp Pure-White Studio Image Stage */}
        <div className="lg:col-span-6 lg:sticky lg:top-[132px]">
          <div
            onClick={() => setZoomed(!zoomed)}
            className="relative bg-white border border-black/10 rounded-2xl aspect-square overflow-hidden cursor-zoom-in flex items-center justify-center"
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
            <span className="absolute bottom-3.5 right-3.5 px-3 py-1.5 rounded-xl bg-white/95 border border-black/10 text-xs font-semibold text-[#111315] flex items-center gap-1.5">
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              {zoomed ? 'Reset zoom' : 'Click to zoom'}
            </span>
          </div>
        </div>

        {/* Product Specifications & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="emerald">{product.brand.name}</Badge>
              <Badge tone="neutral">{product.category.name}</Badge>
              {activeVariant && activeVariant.discountPercent > 0 && (
                <Badge tone="lime">{activeVariant.discountPercent}% OFF</Badge>
              )}
            </div>
            <h1 className="mt-3 text-2xl sm:text-4xl font-display font-extrabold text-[#111315] leading-tight">
              {product.name}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-[#525860] leading-relaxed">
              {product.shortDescription}
            </p>
          </div>

          {activeVariant && (
            <div className="p-5 rounded-2xl bg-[#F6F7F5] border border-black/10 space-y-2">
              <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
                <span className="text-3xl sm:text-4xl font-display font-extrabold text-[#111315]">
                  {formatInr(activeVariant.salePricePaise)}
                </span>
                {activeVariant.mrpPaise > activeVariant.salePricePaise && (
                  <span className="text-base text-[#525860] line-through">
                    MRP {formatInr(activeVariant.mrpPaise)}
                  </span>
                )}
                {pricePer100g && (
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-white border border-black/10 text-[#111315]">
                    {formatInr(pricePer100g)} / 100 g
                  </span>
                )}
              </div>
              <p className="text-xs flex flex-wrap items-center gap-1.5 pt-1">
                {inStock ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span className="font-semibold text-emerald-800 tabular-nums">
                      In Stock ({activeVariant.availableStock} units available)
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-red-700" aria-hidden="true" />
                    <span className="font-semibold text-red-700">Currently Out of Stock</span>
                  </>
                )}
                <span className="text-[#525860]">· Inclusive of GST</span>
              </p>
            </div>
          )}

          {/* Variant Selector */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#525860]">
              Select Pack Size / Variant
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => {
                const selected = v.id === activeVariant?.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                      selected
                        ? 'bg-[#050807] text-[#39F06A] border-[#050807]'
                        : 'bg-white text-[#050807] border-black/15 hover:border-[#0C8A3E]'
                    }`}
                  >
                    {v.title} · {formatInr(v.salePricePaise)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="inline-flex items-center border border-black/15 rounded-xl bg-white h-12">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-11 h-full flex items-center justify-center hover:bg-[#F6F7F5] rounded-l-xl cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-bold tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(activeVariant?.availableStock || 1, q + 1))}
                className="w-11 h-full flex items-center justify-center hover:bg-[#F6F7F5] rounded-r-xl cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <Button
              variant="primary"
              size="lg"
              disabled={!inStock}
              onClick={() => activeVariant && void addItem(activeVariant.id, qty)}
              className="flex-1 min-w-[160px]"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Cart
            </Button>

            <Button
              variant="lime"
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

          {/* Pincode Dispatch Check */}
          <form
            onSubmit={handlePincodeCheck}
            className="p-4 rounded-2xl bg-[#F6F7F5] border border-black/10 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#111315]">
              <Truck className="w-4 h-4" aria-hidden="true" />
              <span>Check Pan-India Dispatch</span>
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
                className="flex-1 h-10 px-3.5 text-sm bg-white border border-black/15 rounded-xl focus:outline-none focus:border-[#111315] tabular-nums"
              />
              <Button type="submit" variant="secondary" size="sm" className="!min-h-[40px]">
                Check
              </Button>
            </div>
            {pincodeResult && (
              <p className="text-xs text-[#111315] font-medium" role="status">
                {pincodeResult}
              </p>
            )}
          </form>

          <div className="pt-4 border-t border-black/10 space-y-3 text-sm leading-relaxed">
            <h2 className="font-display font-bold text-base text-[#111315]">Product Overview</h2>
            <p className="text-neutral-700">{product.description}</p>
            <div className="p-4 rounded-2xl bg-[#F6F7F5] border border-black/10 text-xs text-neutral-700 space-y-1.5">
              <p className="font-bold text-[#111315]">Ingredients &amp; Nutrition Facts</p>
              {product.ingredients || product.nutritionFacts ? (
                <p>{product.ingredients}</p>
              ) : (
                <p>
                  Detailed per-serving nutrition panel is not imported from the automated public
                  index (status: <code>{product.verificationStatus}</code>). Inspect the sealed
                  physical pack label upon delivery before use.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="pt-12 border-t border-black/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-xl font-display font-extrabold text-[#111315]">Customer Reviews</h2>
          {user ? (
            <form
              onSubmit={handleReviewSubmit}
              className="p-5 rounded-2xl bg-[#F6F7F5] border border-black/10 space-y-3"
            >
              <p className="text-sm font-semibold">Write a Review</p>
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
                        star <= reviewRating ? 'fill-[#111315] text-[#111315]' : 'text-[#525860]'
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
                className="w-full h-10 px-3 text-sm bg-white border border-black/15 rounded-xl"
              />
              <textarea
                required
                rows={3}
                placeholder="Share your experience with packaging, seal, and delivery..."
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                className="w-full p-3 text-sm bg-white border border-black/15 rounded-xl"
              />
              <Button type="submit" size="sm">
                Submit Review
              </Button>
              {reviewMessage && <p className="text-xs text-[#111315]">{reviewMessage}</p>}
            </form>
          ) : (
            <p className="text-sm text-[#525860]">
              <Link to="/login" className="text-[#111315] font-semibold underline">
                Sign in
              </Link>{' '}
              to leave a verified product review.
            </p>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {product.reviews.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#F6F7F5] border border-black/10 text-sm text-[#525860]">
              No customer reviews yet for this product. NutriKart displays authentic user
              submissions only.
            </div>
          ) : (
            product.reviews.map((r) => (
              <div key={r.id} className="p-5 rounded-2xl border border-black/10 bg-white space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{r.author_name}</span>
                    {r.is_verified_purchase === 1 && (
                      <Badge tone="success">Verified Purchase</Badge>
                    )}
                  </div>
                  <span className="text-xs text-[#525860] tabular-nums">
                    {formatDate(r.created_at)}
                  </span>
                </div>
                {r.title && <p className="text-sm font-semibold">{r.title}</p>}
                <p className="text-sm text-neutral-700">{r.body}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="pt-12 border-t border-black/10">
          <h2 className="text-xl font-display font-extrabold text-[#111315] mb-6">
            Related Supplements
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Action Bar */}
      {activeVariant && (
        <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-black/10 px-4 py-3 flex items-center justify-between gap-3">
          <div className="tabular-nums">
            <p className="text-[11px] font-semibold text-[#525860]">{activeVariant.sizeLabel}</p>
            <p className="text-base font-display font-extrabold text-[#111315]">
              {formatInr(activeVariant.salePricePaise)}
            </p>
          </div>
          <Button
            variant="primary"
            size="md"
            disabled={!inStock}
            onClick={() => void addItem(activeVariant.id, qty)}
            className="flex-1"
          >
            <ShoppingBag className="w-4 h-4" />
            {inStock ? 'Add to Cart' : 'Out of Stock'}
          </Button>
        </div>
      )}
    </div>
  );
}
