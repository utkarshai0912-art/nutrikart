import { useState } from 'react';
import { Check, Heart, Plus, ShoppingCart, Star } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { apiFetch } from '../../lib/api';
import { formatInr } from '../../lib/format';
import { Link, useRouter } from '../../lib/router';
import type { ProductSummary } from '../../types';
import { Badge, Button } from '../ui/Primitives';

/**
 * Nutrabay-inspired product card formatted for multi-card horizontal carousels
 * and crisp 2-column mobile / multi-column desktop listing grids.
 */
export function ProductCard({
  product,
  className = '',
}: {
  product: ProductSummary;
  className?: string;
}) {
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
    <article
      className={`nk-card group bg-white border border-[#E5E5E5] hover:border-[#1E604A] rounded-lg overflow-hidden flex flex-col hover:shadow-[0_10px_28px_rgba(17,17,17,0.08)] ${className}`}
    >
      {/* Studio Image Stage */}
      <div className="relative aspect-[1/0.96] sm:aspect-square bg-[#FAFAFA] overflow-hidden border-b border-[#E5E5E5]">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={product.imageUrl}
            alt={`${product.brand.name} ${product.name} ${v.sizeLabel} supplement`}
            loading="eager"
            decoding="async"
            width={400}
            height={400}
            className="nk-zoom w-full h-full object-contain p-2.5 sm:p-4"
          />
        </Link>

        {/* Top-Left Discount Ribbon Tag */}
        <div className="absolute top-2 left-0 flex flex-col gap-1 pointer-events-none">
          {!inStock ? (
            <Badge tone="dark" className="rounded-l-none rounded-r text-[10px] sm:text-[11px]">
              Out of Stock
            </Badge>
          ) : v.discountPercent > 0 ? (
            <span className="inline-flex items-center px-2 py-0.5 bg-[#1E604A] text-white text-[10px] sm:text-[11px] font-bold tracking-tight rounded-r shadow-xs tabular-nums">
              {v.discountPercent}% OFF
            </span>
          ) : null}

          {inStock && product.isBestSeller && (
            <span className="inline-flex items-center px-1.5 sm:px-2 py-0.5 bg-[#111111] text-white text-[9px] sm:text-[10px] font-semibold tracking-wide rounded-r">
              Best Seller
            </span>
          )}
          {inStock && !product.isBestSeller && product.isNewArrival && (
            <span className="inline-flex items-center px-1.5 sm:px-2 py-0.5 bg-[#EAF4F0] text-[#1E604A] border-y border-r border-[#1E604A]/20 text-[9px] sm:text-[10px] font-bold rounded-r">
              New
            </span>
          )}
        </div>

        {/* Top-Right Wishlist Button */}
        <button
          type="button"
          onClick={() => void handleWishlist()}
          aria-label="Save to wishlist"
          className={`absolute top-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
            wishlisted
              ? 'bg-[#1E604A] text-white border-[#1E604A]'
              : 'bg-white text-[#555555] border-[#E5E5E5] hover:text-[#1E604A] hover:border-[#1E604A]'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Bottom-Right Quick-Add "+" Trigger */}
        {inStock && (
          <button
            type="button"
            disabled={adding}
            onClick={() => void handleAdd()}
            aria-label={`Quick add ${product.name} to cart`}
            className="absolute bottom-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-[#E5E5E5] text-[#1E604A] hover:bg-[#1E604A] hover:text-white hover:border-[#1E604A] shadow-xs flex items-center justify-center transition-colors cursor-pointer"
          >
            {added ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Product Details Body */}
      <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between gap-2">
        <div className="space-y-1">
          {/* Dietary FSSAI Veg Mark + Brand + Rating */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1 min-w-0">
              <span
                title="Vegetarian Supplement"
                className="w-3 h-3 rounded-[2px] border border-[#1E604A] flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#1E604A]" />
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-[#555555] truncate">
                {product.brand.name}
              </span>
            </div>

            {product.reviewCount > 0 && (
              <div className="flex items-center gap-0.5 text-[10px] sm:text-[11px] text-[#111111] shrink-0 tabular-nums">
                <Star className="w-3 h-3 fill-[#1E604A] text-[#1E604A]" aria-hidden="true" />
                <span className="font-bold">{product.ratingAvg}</span>
                <span className="hidden sm:inline text-[#555555]">({product.reviewCount})</span>
              </div>
            )}
          </div>

          {/* Title */}
          <Link to={`/product/${product.slug}`} className="block">
            <h3 className="font-display font-semibold text-xs sm:text-sm text-[#111111] leading-snug line-clamp-2 group-hover:text-[#1E604A] transition-colors min-h-[2.1rem] sm:min-h-[2.5rem]">
              {product.name}
            </h3>
          </Link>

          {/* Swatch / Pack Size Tag */}
          <span className="inline-block max-w-full truncate px-1.5 sm:px-2 py-0.5 rounded bg-[#F7F7F7] border border-[#E5E5E5] text-[10px] sm:text-[11px] font-medium text-[#555555] tabular-nums">
            {v.sizeLabel}
            {v.flavor ? ` · ${v.flavor}` : ''}
          </span>
        </div>

        {/* Pricing + Compact Add to Cart */}
        <div className="space-y-2 pt-2 border-t border-[#E5E5E5]">
          <div className="flex flex-wrap items-baseline gap-1 sm:gap-1.5 tabular-nums">
            <span className="text-sm sm:text-base font-bold text-[#111111]">
              {formatInr(v.salePricePaise)}
            </span>
            {v.mrpPaise > v.salePricePaise && (
              <span className="text-[10px] sm:text-xs text-[#555555] line-through">
                {formatInr(v.mrpPaise)}
              </span>
            )}
            {v.discountPercent > 0 && (
              <span className="text-[10px] sm:text-[11px] font-bold text-[#1E604A]">
                {v.discountPercent}% off
              </span>
            )}
          </div>

          <Button
            variant={added ? 'dark' : 'primary'}
            size="sm"
            className="w-full !min-h-[34px] sm:!min-h-[38px] !px-2 text-[11px] sm:text-xs rounded-md font-bold"
            disabled={!inStock || adding}
            onClick={() => void handleAdd()}
          >
            {added ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
            <span>
              {adding ? 'Adding...' : added ? 'Added' : inStock ? 'Add to Cart' : 'Sold Out'}
            </span>
          </Button>
        </div>
      </div>
    </article>
  );
}
