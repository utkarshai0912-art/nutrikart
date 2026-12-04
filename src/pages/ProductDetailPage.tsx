import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid md:grid-cols-2 gap-10">
        <Skeleton className="aspect-square" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-display font-bold">Product Unavailable</h1>
        <p className="text-sm text-[#8B9098]">{error}</p>
        <Button onClick={() => navigate('/shop')}>Back to Shop</Button>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const primaryImage = product.images[0]?.image_url || '/images/prod-whey-mb.svg';
  const inStock = (activeVariant?.availableStock ?? 0) > 0;

  const handleBuyNow = async () => {
    if (!activeVariant) return;
    await addItem(activeVariant.id, qty);
    navigate('/checkout');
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-16">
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
      <nav className="text-xs text-[#525860] flex items-center gap-2">
        <Link to="/" className="hover:text-[#111315]">Home</Link>
        <span>/</span>
        <Link to={`/shop?category=${product.category.slug}`} className="hover:text-[#111315]">
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-[#111315] font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Image gallery with zoom */}
        <div className="lg:col-span-6">
          <div
            onClick={() => setZoomed(!zoomed)}
            className="relative bg-white border border-black/10 rounded-2xl aspect-square overflow-hidden cursor-zoom-in flex items-center justify-center ring-1 ring-inset ring-black/5"
          >
            <img
              src={primaryImage}
              alt={`${product.brand.name} ${product.name} — ${activeVariant?.title || ''}`}
              decoding="async"
              width={600}
              height={600}
              className={`w-full h-full object-contain p-8 transition-transform duration-300 ${
                zoomed ? 'scale-150' : 'scale-100'
              }`}
            />
            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-white/90 border border-black/10 text-xs font-medium flex items-center gap-1">
              <ZoomIn className="w-3.5 h-3.5" />
              {zoomed ? 'Reset zoom' : 'Click to zoom'}
            </span>
          </div>
        </div>

        {/* Details & Variant selector */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="dark">{product.brand.name}</Badge>
              <Badge tone="neutral">{product.category.name}</Badge>
              {activeVariant && activeVariant.discountPercent > 0 && (
                <Badge tone="lime">{activeVariant.discountPercent}% OFF</Badge>
              )}
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-display font-extrabold text-[#111315]">
              {product.name}
            </h1>
            <p className="mt-2 text-sm text-[#525860]">{product.shortDescription}</p>
          </div>

          {activeVariant && (
            <div className="p-4 rounded-xl bg-[#F6F7F5] border border-black/10 space-y-2">
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-display font-extrabold text-[#111315]">
                  {formatInr(activeVariant.salePricePaise)}
                </span>
                {activeVariant.mrpPaise > activeVariant.salePricePaise && (
                  <span className="text-base text-[#8B9098] line-through">
                    MRP {formatInr(activeVariant.mrpPaise)}
                  </span>
                )}
              </div>
              <p className="text-xs flex items-center gap-1.5">
                {inStock ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span className="font-semibold text-emerald-800">
                      In Stock ({activeVariant.availableStock} units available)
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    <span className="font-semibold text-red-700">Currently Out of Stock</span>
                  </>
                )}
                <span className="text-[#8B9098]">· Inclusive of taxes</span>
              </p>
            </div>
          )}

          {/* Variant Selector */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#8B9098]">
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
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#111315] text-white border-[#111315]'
                        : 'bg-white text-[#111315] border-black/15 hover:border-[#111315]'
                    }`}
                  >
                    {v.title} · {formatInr(v.salePricePaise)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-black/15 rounded-xl bg-white">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3 hover:bg-[#F6F7F5] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-bold">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(activeVariant?.availableStock || 1, q + 1))}
                className="p-3 hover:bg-[#F6F7F5] cursor-pointer"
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

          <div className="pt-4 border-t border-black/10 space-y-3 text-sm leading-relaxed">
            <h2 className="font-display font-bold text-base">Product Overview</h2>
            <p className="text-neutral-700">{product.description}</p>
            <div className="p-3.5 rounded-xl bg-[#F6F7F5] border border-black/10 text-xs text-neutral-700 space-y-1">
              <p className="font-bold text-[#111315]">Ingredients & Nutrition Facts</p>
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
      <section className="pt-10 border-t border-black/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-xl font-display font-bold">Customer Reviews</h2>
          {user ? (
            <form
              onSubmit={handleReviewSubmit}
              className="p-5 rounded-xl bg-[#F6F7F5] border border-black/10 space-y-3"
            >
              <p className="text-sm font-semibold">Write a Review</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating ? 'fill-[#111315] text-[#111315]' : 'text-[#8B9098]'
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
                className="w-full px-3 py-2 text-sm bg-white border border-black/10 rounded-lg"
              />
              <textarea
                required
                rows={3}
                placeholder="Share your experience with packaging, seal, and delivery..."
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-black/10 rounded-lg"
              />
              <Button type="submit" size="sm">
                Submit Review
              </Button>
              {reviewMessage && <p className="text-xs text-[#111315]">{reviewMessage}</p>}
            </form>
          ) : (
            <p className="text-sm text-[#8B9098]">
              <Link to="/login" className="text-[#111315] font-semibold underline">
                Sign in
              </Link>{' '}
              to leave a verified product review.
            </p>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {product.reviews.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#F6F7F5] border border-black/10 text-sm text-[#8B9098]">
              No customer reviews yet for this product. NutriKart displays authentic user
              submissions only.
            </div>
          ) : (
            product.reviews.map((r) => (
              <div key={r.id} className="p-4 rounded-xl border border-black/10 bg-white space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{r.author_name}</span>
                    {r.is_verified_purchase === 1 && (
                      <Badge tone="success">Verified Purchase</Badge>
                    )}
                  </div>
                  <span className="text-xs text-[#8B9098]">{formatDate(r.created_at)}</span>
                </div>
                {r.title && <p className="text-sm font-semibold">{r.title}</p>}
                <p className="text-sm text-neutral-700">{r.body}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="pt-10 border-t border-black/10">
          <h2 className="text-xl font-display font-bold mb-6">Related Supplements</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
