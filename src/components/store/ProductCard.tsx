import { useState } from 'react';
import { Check, Heart, ShoppingCart, Star } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { apiFetch } from '../../lib/api';
import { formatInr } from '../../lib/format';
import { Link, useRouter } from '../../lib/router';
import type { ProductSummary } from '../../types';
import { Badge, Button } from '../ui/Primitives';

export function ProductCard({ product }: { product: ProductSummary }) {
  const { addItem } = useCart();
  const { user } = useAuth();
  const { navigate } = useRouter();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  const v = product.defaultVariant;
  const inStock = v.availableStock > 0;

  const handleAdd = async () => {
    setAdding(true);
    try {
      await addItem(v.id, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 1600);
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (wishlisted) {
      await apiFetch(`/api/wishlist/${product.id}`, { method: 'DELETE' });
      setWishlisted(false);
    } else {
      await apiFetch(`/api/wishlist/${product.id}`, { method: 'POST' });
      setWishlisted(true);
    }
  };

  return (
    <article className="nk-card group bg-white border border-black/10 rounded-2xl overflow-hidden flex flex-col shadow-[0_6px_20px_-14px_rgba(5,8,7,0.16)] hover:border-[#0C8A3E]/50 hover:shadow-[0_14px_30px_-16px_rgba(6,78,43,0.22)]">
      <div className="relative aspect-square bg-white overflow-hidden border-b border-black/6">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={product.imageUrl}
            alt={`${product.brand.name} ${product.name} ${v.sizeLabel} supplement`}
            loading="lazy"
            decoding="async"
            width={600}
            height={600}
            className="nk-zoom w-full h-full object-contain p-5"
          />
        </Link>

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
          {!inStock ? (
            <Badge tone="danger">Out of Stock</Badge>
          ) : product.isBestSeller ? (
            <Badge tone="emerald">Best Seller</Badge>
          ) : product.isNewArrival ? (
            <Badge tone="dark">New</Badge>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => void handleWishlist()}
          aria-label="Save to wishlist"
          className={`absolute top-3 right-3 w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
            wishlisted
              ? 'bg-[#0C8A3E] text-white border-[#0C8A3E]'
              : 'bg-white/95 text-[#525860] border-black/10 hover:text-[#050807] hover:border-[#064E2B]'
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#525860]">
            <span className="font-bold uppercase tracking-wider truncate">
              {product.brand.name}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-[#F5F7F5] font-semibold text-[#050807] shrink-0 tabular-nums">
              {v.sizeLabel}
            </span>
          </div>

          {product.reviewCount > 0 && (
            <div className="mt-1.5 flex items-center gap-1 text-xs text-[#050807] tabular-nums">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
              <span className="font-bold">{product.ratingAvg}</span>
              <span className="text-[#525860]">({product.reviewCount})</span>
            </div>
          )}

          <Link to={`/product/${product.slug}`} className="block mt-1.5">
            <h3 className="font-display font-bold text-sm text-[#050807] leading-snug line-clamp-2 group-hover:text-[#064E2B] transition-colors">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="space-y-2.5 pt-2.5 border-t border-black/6">
          <div className="flex flex-wrap items-baseline justify-between gap-1.5 tabular-nums">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-lg font-display font-extrabold text-[#050807]">
                {formatInr(v.salePricePaise)}
              </span>
              {v.mrpPaise > v.salePricePaise && (
                <span className="text-xs text-[#525860] line-through">
                  {formatInr(v.mrpPaise)}
                </span>
              )}
              {v.discountPercent > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-[#064E2B] text-[10px] font-extrabold">
                  {v.discountPercent}% OFF
                </span>
              )}
            </div>
            {inStock && v.availableStock <= 10 && (
              <span className="text-[11px] font-semibold text-amber-800">
                {v.availableStock} left
              </span>
            )}
          </div>

          <Button
            variant={added ? 'lime' : 'primary'}
            size="sm"
            className="w-full !min-h-[42px] rounded-xl"
            disabled={!inStock || adding}
            onClick={() => void handleAdd()}
          >
            {added ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
            {adding ? 'Adding...' : added ? 'Added to Cart' : inStock ? 'Add to Cart' : 'Unavailable'}
          </Button>
        </div>
      </div>
    </article>
  );
}
