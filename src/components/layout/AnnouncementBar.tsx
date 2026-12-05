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
      ? `Extra ${topCoupon.discount_value}% OFF — Use Code: `
      : `Flat ${formatInr(topCoupon.discount_value)} OFF — Use Code: `
    : 'Extra 10% OFF Above ₹1,500 — Use Code: ';
  const couponCode = topCoupon?.code || 'NUTRI10';
  const customHeadline = data?.text?.trim();
  const customHref = data?.linkHref || '/shop?onSale=true';
  const customLinkLabel = data?.linkText?.trim();

  return (
    <div className="bg-[#1E604A] text-white text-xs py-2 border-b border-[#164837] overflow-hidden">
      <div className="nk-marquee-wrap w-full overflow-hidden">
        <div
          className="nk-marquee-track"
          style={{ '--nk-marquee-duration': '34s' } as React.CSSProperties}
        >
          {[0, 1].map((trackIdx) => (
            <div
              key={trackIdx}
              aria-hidden={trackIdx === 1 ? 'true' : undefined}
              className="flex items-center gap-8 pr-8 shrink-0 whitespace-nowrap font-medium"
            >
              {customHeadline && (
                <>
                  <Link
                    to={customHref}
                    tabIndex={trackIdx === 1 ? -1 : undefined}
                    className="inline-flex items-center gap-1.5 text-white hover:underline font-semibold"
                  >
                    <span>{customHeadline}</span>
                    {customLinkLabel && (
                      <strong className="underline underline-offset-2">{customLinkLabel}</strong>
                    )}
                  </Link>
                  <span className="text-white/40" aria-hidden="true">
                    |
                  </span>
                </>
              )}

              <span className="inline-flex items-center gap-1.5 text-white">
                <Truck className="w-3.5 h-3.5 text-white/90 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  Free Pan-India Shipping on Orders Above {formatInr(freeShipThreshold)}
                </span>
              </span>

              <span className="text-white/40" aria-hidden="true">
                |
              </span>

              <Link
                to="/shop?onSale=true"
                tabIndex={trackIdx === 1 ? -1 : undefined}
                className="inline-flex items-center gap-1.5 text-white hover:underline transition-colors"
              >
                <Tag className="w-3.5 h-3.5 text-white/90 shrink-0" aria-hidden="true" />
                <span>
                  {couponText}
                  <strong className="font-bold tracking-wide underline underline-offset-2">
                    {couponCode}
                  </strong>
                </span>
              </Link>

              <span className="text-white/40" aria-hidden="true">
                |
              </span>

              <span className="inline-flex items-center gap-1.5 text-white">
                <ShieldCheck className="w-3.5 h-3.5 text-white/90 shrink-0" aria-hidden="true" />
                <span>100% Authentic &amp; FSSAI Licensed Supplements</span>
              </span>

              <span className="text-white/40" aria-hidden="true">
                |
              </span>

              <span className="inline-flex items-center gap-1.5 text-white">
                <span>Cash on Delivery Eligible · Fast 1–3 Day Dispatch</span>
              </span>

              <span className="text-white/40" aria-hidden="true">
                |
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
