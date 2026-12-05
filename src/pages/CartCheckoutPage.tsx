import React, { useState } from 'react';
import { CheckCircle2, Lock, Minus, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { trackEvent } from '../lib/analytics';
import { apiFetch } from '../lib/api';
import { formatInr } from '../lib/format';
import { Link, useRouter } from '../lib/router';
import { Badge, Button } from '../components/ui/Primitives';

export function CartPage() {
  const { cart, updateItem, removeItem, applyCoupon, removeCoupon } = useCart();
  const { navigate } = useRouter();
  const [coupon, setCoupon] = useState('');
  const [err, setErr] = useState<string | null>(null);

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-display font-bold">Your Cart is Empty</h1>
        <p className="text-sm text-[#525860]">Explore our supplement catalog to add items.</p>
        <Button onClick={() => navigate('/shop')}>Shop Supplements</Button>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F7F7] min-h-[75vh] py-10">
      <div className="nk-wrap">
        <nav className="text-xs text-[#555555] flex items-center gap-2 mb-4" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-[#1E604A]">Home</Link>
          <span>/</span>
          <span className="text-[#111111] font-semibold">Shopping Cart</span>
        </nav>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#111111] mb-6">Shopping Cart</h1>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-3">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-[#E5E5E5] bg-white"
              >
                <img
                  src={item.imageUrl}
                  alt={`${item.brandName} ${item.productName} ${item.variantTitle}`}
                  loading="lazy"
                  decoding="async"
                  width={96}
                  height={96}
                  className="w-24 h-24 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5] object-contain p-2 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold uppercase text-[#1E604A]">{item.brandName}</p>
                  <Link
                    to={`/product/${item.productSlug}`}
                    className="font-bold text-base text-[#111111] hover:text-[#1E604A]"
                  >
                    {item.productName}
                  </Link>
                  <p className="text-xs text-[#555555] mt-0.5">
                    {item.variantTitle} · SKU {item.sku}
                  </p>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="inline-flex items-center border border-[#E5E5E5] rounded-lg bg-white">
                    <button
                      type="button"
                      onClick={() => void updateItem(item.id, item.quantity - 1)}
                      className="p-2 hover:bg-[#F7F7F7] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-semibold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => void updateItem(item.id, item.quantity + 1)}
                      className="p-2 hover:bg-[#F7F7F7] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="font-bold text-base text-[#111111] w-24 text-right tabular-nums">
                    {formatInr(item.lineTotalPaise)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${item.productName}`}
                    onClick={() => void removeItem(item.id)}
                    className="p-2 text-[#555555] hover:text-[#111111] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 bg-white border border-[#E5E5E5] rounded-xl p-6 h-fit space-y-4">
            <h2 className="font-display font-bold text-lg text-[#111111]">Order Summary</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setErr(null);
                try {
                  await applyCoupon(coupon);
                  setCoupon('');
                } catch (ex) {
                  setErr(ex instanceof Error ? ex.message : 'Coupon invalid');
                }
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder="Discount code (NUTRI10)"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                className="flex-1 px-3 py-2 text-sm bg-white border border-[#E5E5E5] rounded-lg focus:outline-none focus:border-[#1E604A]"
              />
              <Button type="submit" variant="secondary" size="sm">
                Apply
              </Button>
            </form>
            {err && <p className="text-xs text-red-700">{err}</p>}
            {cart.appliedCoupon && (
              <div className="flex justify-between text-xs bg-[#EAF4F0] text-[#1E604A] border border-[#1E604A]/20 px-3 py-2 rounded-lg">
                <span>{cart.appliedCoupon.code} applied</span>
                <button type="button" onClick={() => void removeCoupon()} className="underline font-semibold cursor-pointer">
                  Remove
                </button>
              </div>
            )}

            <div className="space-y-2 text-sm pt-2 border-t border-[#E5E5E5]">
              <div className="flex justify-between">
                <span className="text-[#555555]">Subtotal</span>
                <span className="font-semibold tabular-nums">{formatInr(cart.subtotalPaise)}</span>
              </div>
              {cart.discountPaise > 0 && (
                <div className="flex justify-between text-[#1E604A] font-semibold">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatInr(cart.discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#555555]">Standard Shipping</span>
                <span className="font-semibold tabular-nums">
                  {cart.shippingPaise === 0 ? 'FREE' : formatInr(cart.shippingPaise)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold pt-2 border-t border-[#E5E5E5] text-[#111111]">
                <span>Total</span>
                <span className="tabular-nums">{formatInr(cart.totalPaise)}</span>
              </div>
            </div>

            <Button className="w-full" size="lg" onClick={() => navigate('/checkout')}>
              Proceed to Checkout
            </Button>
          </aside>
        </div>
      </div>
    </div>
  );
}

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const { navigate } = useRouter();

  const [name, setName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [pinStatus, setPinStatus] = useState<string | null>(null);
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const [pendingRazorpay, setPendingRazorpay] = useState<{
    orderId: string;
    orderNumber: string;
    totalPaise: number;
    providerOrderId: string;
    mode: string;
  } | null>(null);

  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    paymentStatus: string;
    orderStatus: string;
  } | null>(null);

  const checkPincode = async () => {
    setPinStatus(null);
    if (!/^[1-9][0-9]{5}$/.test(pincode.trim())) {
      setPinStatus('Enter a valid 6-digit Indian pincode.');
      return;
    }
    try {
      const info = await apiFetch<{
        deliverable: boolean;
        estimatedDelivery: string;
        estimatedDispatch: string;
      }>(`/api/orders/pincode/${pincode.trim()}`);
      setPinStatus(
        `Deliverable · Dispatch in ${info.estimatedDispatch}, delivery in ${info.estimatedDelivery}`
      );
    } catch (err) {
      setPinStatus(err instanceof Error ? err.message : 'Pincode check failed');
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextErr: Record<string, string> = {};
    if (name.trim().length < 2) nextErr.name = 'Enter recipient full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErr.email = 'Enter a valid email.';
    if (!/^[6-9]\d{9}$/.test(phone.trim())) nextErr.phone = 'Enter a 10-digit Indian mobile.';
    if (line1.trim().length < 4) nextErr.line1 = 'Enter street/house address.';
    if (city.trim().length < 2) nextErr.city = 'Enter city.';
    if (stateName.trim().length < 2) nextErr.state = 'Enter state.';
    if (!/^[1-9][0-9]{5}$/.test(pincode.trim())) nextErr.pincode = 'Enter a 6-digit pincode.';
    setFieldErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    trackEvent('checkout_started', '/checkout', { paymentMethod, totalPaise: cart?.totalPaise || 0 });
    setSubmitting(true);
    try {
      const resp = await apiFetch<{
        orderId: string;
        orderNumber: string;
        paymentMethod: 'razorpay' | 'cod';
        paymentStatus: string;
        orderStatus: string;
        totalPaise: number;
        razorpay?: { providerOrderId: string; mode: string };
      }>('/api/orders/checkout', {
        method: 'POST',
        bodyJson: {
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          address: { line1, line2, city, state: stateName, pincode },
          shippingMethod,
          paymentMethod,
        },
      });

      if (resp.paymentMethod === 'cod') {
        await refreshCart();
        trackEvent('purchase', '/checkout', { orderNumber: resp.orderNumber, method: 'cod' });
        setConfirmedOrder({
          orderNumber: resp.orderNumber,
          paymentStatus: resp.paymentStatus,
          orderStatus: resp.orderStatus,
        });
      } else if (resp.razorpay) {
        setPendingRazorpay({
          orderId: resp.orderId,
          orderNumber: resp.orderNumber,
          totalPaise: resp.totalPaise,
          providerOrderId: resp.razorpay.providerOrderId,
          mode: resp.razorpay.mode,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyTestRazorpay = async () => {
    if (!pendingRazorpay) return;
    setError(null);
    setSubmitting(true);
    try {
      const sim = await apiFetch<{
        razorpayOrderId: string;
        razorpayPaymentId: string;
        razorpaySignature: string;
      }>(`/api/orders/${pendingRazorpay.orderId}/simulate-test-payment`, {
        method: 'POST',
      });

      const verified = await apiFetch<{
        ok: boolean;
        orderNumber: string;
        paymentStatus: string;
        orderStatus: string;
      }>(`/api/orders/${pendingRazorpay.orderId}/verify-razorpay`, {
        method: 'POST',
        bodyJson: sim,
      });

      await refreshCart();
      setPendingRazorpay(null);
      trackEvent('purchase', '/checkout', { orderNumber: verified.orderNumber, method: 'razorpay' });
      setConfirmedOrder({
        orderNumber: verified.orderNumber,
        paymentStatus: verified.paymentStatus,
        orderStatus: verified.orderStatus,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EAF4F0] text-[#1E604A] flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-display font-bold">Order Confirmed</h1>
        <p className="text-sm text-[#525860]">
          Order Number: <strong className="text-[#111315]">{confirmedOrder.orderNumber}</strong> ·
          Payment Status: <strong>{confirmedOrder.paymentStatus}</strong>
        </p>
        <p className="text-xs text-[#525860]">
          Orders dispatch within 1–3 working days with courier tracking via email or WhatsApp.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Button onClick={() => navigate('/shop')}>Continue Shopping</Button>
          {user && (
            <Button variant="secondary" onClick={() => navigate('/orders')}>
              View My Orders
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (pendingRazorpay) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 space-y-6">
        <div className="p-6 rounded-2xl border border-black/15 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-display font-bold">Razorpay Checkout (Test Mode)</h1>
            <Badge tone="warning">Pending Verification</Badge>
          </div>
          <p className="text-sm text-[#525860]">
            Order <strong>{pendingRazorpay.orderNumber}</strong> is created in pending status.
            Payment is only marked confirmed after server-side HMAC-SHA256 signature verification.
          </p>
          <div className="p-4 rounded-xl bg-[#F6F7F5] text-sm space-y-1">
            <p>
              Amount Payable: <strong>{formatInr(pendingRazorpay.totalPaise)}</strong>
            </p>
            <p className="text-xs text-[#525860]">
              Provider Order ID: <code>{pendingRazorpay.providerOrderId}</code>
            </p>
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <Button
            className="w-full"
            size="lg"
            disabled={submitting}
            onClick={() => void handleVerifyTestRazorpay()}
          >
            <Lock className="w-4 h-4" />
            {submitting ? 'Verifying Signature...' : 'Complete Test Payment & Verify Signature'}
          </Button>
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-display font-bold">Cart is Empty</h1>
        <Button onClick={() => navigate('/shop')}>Browse Catalog</Button>
      </div>
    );
  }

  return (
    <div className="nk-wrap py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E5E5]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#1E604A]">
            Secure Fulfillment
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#111111] mt-1">Checkout</h1>
        </div>
        <ol className="flex items-center gap-2 text-xs font-semibold tabular-nums">
          <li className="px-3 py-1.5 rounded-lg bg-[#1E604A] text-white">1. Delivery Address</li>
          <span className="text-[#555555]">→</span>
          <li className="px-3 py-1.5 rounded-lg bg-[#F7F7F7] text-[#111111] border border-[#E5E5E5]">
            2. Payment
          </li>
          <span className="text-[#555555]">→</span>
          <li className="px-3 py-1.5 rounded-lg bg-[#F7F7F7] text-[#555555] border border-[#E5E5E5]">
            3. Confirmed
          </li>
        </ol>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form noValidate onSubmit={handleCheckout} className="lg:col-span-7 space-y-6">
          <div className="p-6 rounded-2xl border border-black/10 bg-white space-y-4">
            <h2 className="font-display font-bold text-lg">Customer & Shipping Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <input
                  required
                  type="text"
                  placeholder="Full Name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg"
                />
                {fieldErrors.name && <p className="text-xs text-red-700 mt-1">{fieldErrors.name}</p>}
              </div>
              <div>
                <input
                  required
                  type="email"
                  placeholder="Email Address"
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg"
                />
                {fieldErrors.email && <p className="text-xs text-red-700 mt-1">{fieldErrors.email}</p>}
              </div>
            </div>
            <div>
              <input
                required
                type="tel"
                placeholder="10-digit Indian Mobile Number"
                aria-invalid={Boolean(fieldErrors.phone)}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg"
              />
              {fieldErrors.phone && <p className="text-xs text-red-700 mt-1">{fieldErrors.phone}</p>}
            </div>
            <div>
              <input
                required
                type="text"
                placeholder="Address Line 1 (House / Flat / Street)"
                aria-invalid={Boolean(fieldErrors.line1)}
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg"
              />
              {fieldErrors.line1 && <p className="text-xs text-red-700 mt-1">{fieldErrors.line1}</p>}
            </div>
            <input
              type="text"
              placeholder="Landmark / Apartment (Optional)"
              value={line2}
              onChange={(e) => setLine2(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <input
                  required
                  type="text"
                  placeholder="City"
                  aria-invalid={Boolean(fieldErrors.city)}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg"
                />
                {fieldErrors.city && <p className="text-xs text-red-700 mt-1">{fieldErrors.city}</p>}
              </div>
              <div>
                <input
                  required
                  type="text"
                  placeholder="State"
                  aria-invalid={Boolean(fieldErrors.state)}
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg"
                />
                {fieldErrors.state && <p className="text-xs text-red-700 mt-1">{fieldErrors.state}</p>}
              </div>
              <div>
                <div className="flex gap-1.5">
                  <input
                    required
                    type="text"
                    placeholder="6-digit Pincode"
                    aria-invalid={Boolean(fieldErrors.pincode)}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg"
                  />
                  <Button type="button" variant="secondary" size="sm" onClick={() => void checkPincode()}>
                    Check
                  </Button>
                </div>
                {fieldErrors.pincode && <p className="text-xs text-red-700 mt-1">{fieldErrors.pincode}</p>}
              </div>
            </div>
            {pinStatus && <p className="text-xs text-[#111315]">{pinStatus}</p>}
          </div>

          <div className="p-6 rounded-2xl border border-black/10 bg-white space-y-4">
            <h2 className="font-display font-bold text-lg">Shipping & Payment</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="p-3.5 rounded-xl border border-black/15 flex items-center gap-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="shipping"
                  checked={shippingMethod === 'standard'}
                  onChange={() => setShippingMethod('standard')}
                  className="accent-[#1E604A]"
                />
                <span className="text-sm font-medium">Standard Pan-India (1–3d dispatch)</span>
              </label>
              <label className="p-3.5 rounded-xl border border-[#E5E5E5] flex items-center gap-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="shipping"
                  checked={shippingMethod === 'express'}
                  onChange={() => setShippingMethod('express')}
                  className="accent-[#1E604A]"
                />
                <span className="text-sm font-medium">Express Air (+₹149)</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <label className="p-3.5 rounded-xl border border-[#E5E5E5] flex items-center gap-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'razorpay'}
                  onChange={() => setPaymentMethod('razorpay')}
                  className="accent-[#1E604A]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#111111]">Razorpay (UPI / Cards / NetBanking)</p>
                  <p className="text-xs text-[#555555]">Test mode with HMAC verification</p>
                </div>
              </label>
              <label className="p-3.5 rounded-xl border border-[#E5E5E5] flex items-center gap-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="accent-[#1E604A]"
                />
                <div>
                  <p className="text-sm font-semibold">Cash on Delivery (COD)</p>
                  <p className="text-xs text-[#525860]">+₹49 COD handling · Phone verified</p>
                </div>
              </label>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            <ShieldCheck className="w-4 h-4" />
            {submitting ? 'Creating Order...' : 'Place Order'}
          </Button>
        </form>

        <aside className="lg:col-span-5 bg-[#F6F7F5] border border-black/10 rounded-2xl p-6 h-fit space-y-4">
          <h2 className="font-display font-bold text-lg">Items ({cart.itemCount})</h2>
          <div className="space-y-3">
            {cart.items.map((it) => (
              <div key={it.id} className="flex justify-between text-sm">
                <span className="text-neutral-700">
                  {it.productName} × {it.quantity}
                </span>
                <span className="font-semibold">{formatInr(it.lineTotalPaise)}</span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-black/10 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#525860]">Subtotal</span>
              <span>{formatInr(cart.subtotalPaise)}</span>
            </div>
            {cart.discountPaise > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon Discount</span>
                <span>-{formatInr(cart.discountPaise)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base pt-2 border-t border-black/10">
              <span>Estimated Total</span>
              <span>{formatInr(cart.totalPaise)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
