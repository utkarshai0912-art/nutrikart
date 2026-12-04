import { useState } from 'react';
import { Check, Heart, ShoppingBag, Star } from 'lucide-react';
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
    <article className="group bg-white border border-black/10 rounded-2xl p-3 flex flex-col transition-[border-color,box-shadow,transform] duration-200 ease-out hover:border-[#111315]/35 hover:shadow-[0_12px_30px_-12px_rgba(17,19,21,0.16)]">
      {/* Studio Image Pedestal (concentric radius: outer 16px = inner 12px + 4px/padding) */}
      <div className="relative bg-[#F6F7F5] rounded-xl aspect-square overflow-hidden ring-1 ring-inset ring-black/6">
        <Link to={`/product/${product.slug}`} className="block w-full h-full bg-white">
          <img
            src={product.imageUrl}
            alt={`${product.brand.name} ${product.name} ${v.sizeLabel} supplement`}
            loading="lazy"
            decoding="async"
            width={600}
            height={600}
            className="w-full h-full object-contain p-5 transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
        </Link>

        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 pointer-events-none">
          {v.discountPercent > 0 && <Badge tone="lime">{v.discountPercent}% OFF</Badge>}
          {product.isBestSeller && <Badge tone="dark">Best Seller</Badge>}
          {!inStock && <Badge tone="danger">Out of Stock</Badge>}
        </div>

        <button
          type="button"
          onClick={() => void handleWishlist()}
          aria-label="Save to wishlist"
          className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
            wishlisted
              ? 'bg-[#111315] text-[#C6F36B] border-[#111315]'
              : 'bg-white/95 text-[#111315] border-black/10 hover:border-[#111315]'
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="pt-3.5 px-1 pb-1 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#525860]">
            <span className="font-bold uppercase tracking-wider truncate">
              {product.brand.name}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#F6F7F5] font-semibold text-[#111315] shrink-0">
              {v.sizeLabel}
            </span>
          </div>
          <Link to={`/product/${product.slug}`} className="block mt-1.5">
            <h3 className="font-semibold text-sm text-[#111315] leading-snug line-clamp-2 group-hover:underline underline-offset-2">
              {product.name}
            </h3>
          </Link>
          {product.reviewCount > 0 && (
            <div className="mt-1.5 flex items-center gap-1 text-xs text-[#111315] tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[#111315]" />
              <span className="font-semibold">{product.ratingAvg}</span>
              <span className="text-[#525860]">({product.reviewCount})</span>
            </div>
          )}
        </div>

        <div className="space-y-2.5 pt-2.5 border-t border-black/6">
          <div className="flex items-baseline justify-between gap-2 tabular-nums">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-display font-bold text-[#111315]">
                {formatInr(v.salePricePaise)}
              </span>
              {v.mrpPaise > v.salePricePaise && (
                <span className="text-xs text-[#525860] line-through">
                  {formatInr(v.mrpPaise)}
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
            className="w-full"
            disabled={!inStock || adding}
            onClick={() => void handleAdd()}
          >
            {added ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
            {adding ? 'Adding...' : added ? 'Added to Cart' : inStock ? 'Add to Cart' : 'Unavailable'}
          </Button>
        </div>
      </div>
    </article>
  );
}
