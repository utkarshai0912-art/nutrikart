import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatInr } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { Button } from '../ui/Primitives';

const FREE_SHIPPING_THRESHOLD_PAISE = 149900;

export function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, updateItem, removeItem, applyCoupon, removeCoupon } =
    useCart();
  const { navigate } = useRouter();
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);

  if (!drawerOpen) return null;

  const afterDiscount = cart ? Math.max(0, cart.subtotalPaise - cart.discountPaise) : 0;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_PAISE - afterDiscount);
  const freeShippingProgress = Math.min(
    100,
    Math.round((afterDiscount / FREE_SHIPPING_THRESHOLD_PAISE) * 100)
  );

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    if (!couponInput.trim()) return;
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Unable to apply coupon');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]">
      <div
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#E5E5E5]"
        role="dialog"
        aria-label="Shopping cart"
      >
        <div className="px-5 py-4 border-b border-[#E5E5E5] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1E604A]" />
            <h2 className="font-display font-bold text-lg text-[#111111] tabular-nums">
              Your Cart ({cart?.itemCount ?? 0})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close cart"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[#F7F7F7] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart && cart.items.length > 0 && (
          <div className="px-5 py-3 bg-[#F7F7F7] border-b border-[#E5E5E5]">
            <div className="flex items-center justify-between text-xs font-medium text-[#111111] mb-1.5">
              <span className="flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#1E604A]" aria-hidden="true" />
                {cart.shippingPaise === 0 ? (
                  <span>Free Pan-India shipping unlocked</span>
                ) : (
                  <span className="tabular-nums">
                    Add {formatInr(remainingForFreeShipping)} more for free shipping
                  </span>
                )}
              </span>
              <span className="tabular-nums text-[#555555]">{freeShippingProgress}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E5E5E5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1E604A] transition-[width] duration-200"
                style={{ width: `${cart.shippingPaise === 0 ? 100 : freeShippingProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {!cart || cart.items.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F6F7F5] border border-black/10 flex items-center justify-center">
                <ShoppingBag className="w-6 h-6 text-[#525860]" />
              </div>
              <div>
                <p className="font-semibold text-[#111315]">Your cart is empty</p>
                <p className="text-sm text-[#525860] mt-1">
                  Add whey protein, creatine, or daily wellness items to get started.
                </p>
              </div>
              <Button
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/shop');
                }}
              >
                Browse Catalog
              </Button>
            </div>
          ) : (
            cart.items.map((item) => (
              <div
                key={item.id}
                className="flex gap-3.5 p-3 rounded-xl border border-black/10 bg-white"
              >
                <div className="w-20 h-20 rounded-lg bg-white outline outline-black/8 flex items-center justify-center p-1.5 shrink-0">
                  <img
                    src={item.imageUrl}
                    alt={`${item.brandName} ${item.productName} ${item.variantTitle}`}
                    loading="lazy"
                    decoding="async"
                    width={72}
                    height={72}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525860]">
                    {item.brandName}
                  </p>
                  <p className="text-sm font-semibold text-[#111315] truncate">{item.productName}</p>
                  <p className="text-xs text-[#525860]">{item.variantTitle}</p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center border border-black/15 rounded-lg bg-white">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => void updateItem(item.id, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#F6F7F5] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => void updateItem(item.id, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#F6F7F5] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#111315] tabular-nums">
                        {formatInr(item.lineTotalPaise)}
                      </span>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => void removeItem(item.id)}
                        className="p-1.5 text-[#525860] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart && cart.items.length > 0 && (
          <div className="border-t border-[#E5E5E5] p-5 space-y-4 bg-[#F7F7F7]">
            <form onSubmit={handleCoupon} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-[#555555] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code (e.g. NUTRI10)"
                  className="w-full h-10 pl-9 pr-3 text-xs bg-white border border-[#E5E5E5] rounded-lg focus:outline-none focus:border-[#1E604A]"
                />
              </div>
              <Button type="submit" variant="secondary" size="sm" className="!min-h-[40px]">
                Apply
              </Button>
            </form>
            {couponError && <p className="text-xs text-red-700">{couponError}</p>}
            {cart.appliedCoupon && (
              <div className="flex items-center justify-between text-xs bg-[#EAF4F0] text-[#1E604A] px-3 py-2 rounded-lg border border-[#1E604A]/20">
                <span>
                  Coupon <strong>{cart.appliedCoupon.code}</strong> applied
                </span>
                <button
                  type="button"
                  onClick={() => void removeCoupon()}
                  className="underline font-semibold cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#525860]">
                <span>Subtotal</span>
                <span className="text-[#111315] font-medium tabular-nums">
                  {formatInr(cart.subtotalPaise)}
                </span>
              </div>
              {cart.discountPaise > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatInr(cart.discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#525860]">
                <span>Shipping</span>
                <span className="text-[#111315] font-medium tabular-nums">
                  {cart.shippingPaise === 0 ? 'FREE' : formatInr(cart.shippingPaise)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold pt-2 border-t border-black/10">
                <span>Total</span>
                <span className="tabular-nums">{formatInr(cart.totalPaise)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="secondary"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/cart');
                }}
              >
                View Cart
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/checkout');
                }}
              >
                Checkout
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
