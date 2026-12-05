import { ShieldCheck, Tag, Truck } from 'lucide-react';
import { formatInr } from '../../lib/format';
import { Link } from '../../lib/router';
import type { StorefrontData } from '../../types';

export function AnnouncementBar({
  storefront,
}: {
  storefront: StorefrontData | null;
}) {
  const data = storefront?.announcementBar;
  if (data && !data.enabled) return null;

  const freeShipThreshold = storefront?.shippingTax?.freeShippingThresholdPaise ?? 149900;
  const topCoupon = storefront?.activeCoupons?.[0];

  return (
    <div className="bg-[#064E2B] text-white text-xs py-2 border-b border-white/10">
      <div className="nk-wrap flex flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-1.5 text-center">
        <div className="flex items-center gap-1.5 text-white/95">
          <Truck className="w-3.5 h-3.5 text-[#39F06A] shrink-0" aria-hidden="true" />
          <span className="tabular-nums">
            Free Shipping on Orders Above {formatInr(freeShipThreshold)}
          </span>
        </div>

        <span className="hidden md:inline text-white/25" aria-hidden="true">
          |
        </span>

        <Link
          to="/shop?onSale=true"
          className="flex items-center gap-1.5 text-white/95 hover:text-[#39F06A] transition-colors"
        >
          <Tag className="w-3.5 h-3.5 text-[#39F06A] shrink-0" aria-hidden="true" />
          <span>
            {topCoupon
              ? topCoupon.discount_type === 'percentage'
                ? `Flat ${topCoupon.discount_value}% OFF — Use Code: `
                : `Flat ${formatInr(topCoupon.discount_value)} OFF — Use Code: `
              : 'Flat 10% OFF Above ₹1,500 — Use Code: '}
            <strong className="text-[#39F06A]">{topCoupon?.code || 'NUTRI10'}</strong>
          </span>
        </Link>

        <span className="hidden md:inline text-white/25" aria-hidden="true">
          |
        </span>

        <div className="hidden sm:flex items-center gap-1.5 text-white/95">
          <ShieldCheck className="w-3.5 h-3.5 text-[#39F06A] shrink-0" aria-hidden="true" />
          <span>100% Authorized Brand Distributors</span>
        </div>
      </div>
    </div>
  );
}
