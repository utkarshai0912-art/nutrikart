import { useState } from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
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
  const [wishlisted, setWishlisted] = useState(false);

  const v = product.defaultVariant;
  const inStock = v.availableStock > 0;

  const handleAdd = async () => {
    setAdding(true);
    try {
      await addItem(v.id, 1);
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
    <article className="group bg-white border border-black/10 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:border-[#111315]/40 hover:shadow-md">
      <div className="relative bg-[#F6F7F5] aspect-square overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={product.imageUrl}
            alt={`${product.brand.name} ${product.name} ${v.sizeLabel} supplement`}
            loading="lazy"
            decoding="async"
            width={600}
            height={600}
            className="w-full h-full object-contain p-4 transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {v.discountPercent > 0 && (
            <Badge tone="lime">{v.discountPercent}% OFF</Badge>
          )}
          {product.isBestSeller && <Badge tone="dark">Best Seller</Badge>}
          {!inStock && <Badge tone="danger">Out of Stock</Badge>}
        </div>
        <button
          type="button"
          onClick={() => void handleWishlist()}
          aria-label="Save to wishlist"
          className={`absolute top-3 right-3 p-2 rounded-lg border transition-colors cursor-pointer ${
            wishlisted
              ? 'bg-[#111315] text-[#C6F36B] border-[#111315]'
              : 'bg-white/90 text-[#111315] border-black/10 hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#525860]">
            <span className="font-semibold uppercase tracking-wider truncate">
              {product.brand.name}
            </span>
            <span>{v.sizeLabel}</span>
          </div>
          <Link to={`/product/${product.slug}`} className="block mt-1">
            <h3 className="font-semibold text-sm text-[#111315] leading-snug line-clamp-2 hover:underline">
              {product.name}
            </h3>
          </Link>
          {product.reviewCount > 0 && (
            <div className="mt-1.5 flex items-center gap-1 text-xs text-[#111315]">
              <Star className="w-3.5 h-3.5 fill-[#111315]" />
              <span className="font-semibold">{product.ratingAvg}</span>
              <span className="text-[#525860]">({product.reviewCount})</span>
            </div>
          )}
        </div>

        <div className="space-y-3 pt-2 border-t border-black/5">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-[#111315]">
              {formatInr(v.salePricePaise)}
            </span>
            {v.mrpPaise > v.salePricePaise && (
              <span className="text-xs text-[#525860] line-through">
                {formatInr(v.mrpPaise)}
              </span>
            )}
          </div>
          <Button
            variant="primary"
            size="sm"
            className="w-full"
            disabled={!inStock || adding}
            onClick={() => void handleAdd()}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {adding ? 'Adding...' : inStock ? 'Add to Cart' : 'Unavailable'}
          </Button>
        </div>
      </div>
    </article>
  );
}
