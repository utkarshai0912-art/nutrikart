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

  const couponText = topCoupon
    ? topCoupon.discount_type === 'percentage'
      ? `Flat ${topCoupon.discount_value}% OFF — Code: `
      : `Flat ${formatInr(topCoupon.discount_value)} OFF — Code: `
    : 'Flat 10% OFF Above ₹1,500 — Code: ';
  const couponCode = topCoupon?.code || 'NUTRI10';

  return (
    <div className="bg-[#064E2B] text-white text-xs py-2 border-b border-white/10 overflow-hidden">
      <div className="nk-marquee-wrap w-full overflow-hidden">
        <div
          className="nk-marquee-track"
          style={{ '--nk-marquee-duration': '34s' } as React.CSSProperties}
        >
          {[0, 1].map((trackIdx) => (
            <div
              key={trackIdx}
              aria-hidden={trackIdx === 1 ? 'true' : undefined}
              className="flex items-center gap-8 pr-8 shrink-0 whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-1.5 text-white/95">
                <Truck className="w-3.5 h-3.5 text-[#39F06A] shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  Free Shipping on Orders Above {formatInr(freeShipThreshold)}
                </span>
              </span>

              <span className="text-white/30" aria-hidden="true">
                •
              </span>

              <Link
                to="/shop?onSale=true"
                tabIndex={trackIdx === 1 ? -1 : undefined}
                className="inline-flex items-center gap-1.5 text-white/95 hover:text-[#39F06A] transition-colors"
              >
                <Tag className="w-3.5 h-3.5 text-[#39F06A] shrink-0" aria-hidden="true" />
                <span>
                  {couponText}
                  <strong className="text-[#39F06A]">{couponCode}</strong>
                </span>
              </Link>

              <span className="text-white/30" aria-hidden="true">
                •
              </span>

              <span className="inline-flex items-center gap-1.5 text-white/95">
                <ShieldCheck className="w-3.5 h-3.5 text-[#39F06A] shrink-0" aria-hidden="true" />
                <span>100% Genuine &amp; FSSAI Licensed Supplements</span>
              </span>

              <span className="text-white/30" aria-hidden="true">
                •
              </span>

              <span className="inline-flex items-center gap-1.5 text-white/95">
                <span>Authorized Indian &amp; Imported Top Brands</span>
              </span>

              <span className="text-white/30" aria-hidden="true">
                •
              </span>

              <span className="inline-flex items-center gap-1.5 text-white/95">
                <span>Fast Pan-India Dispatch &amp; COD Available</span>
              </span>

              <span className="text-white/30" aria-hidden="true">
                •
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
