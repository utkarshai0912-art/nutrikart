import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../lib/api';
import { formatDate, formatInr } from '../lib/format';
import { Link, useRouter } from '../lib/router';
import { Badge, Button } from '../components/ui/Primitives';

interface OrderRow {
  id: string;
  order_number: string;
  order_status: string;
  payment_status: string;
  total_paise: number;
  created_at: string;
  courier_partner: string | null;
  tracking_number: string | null;
  shipment_status: string | null;
}

export function AccountPage({ defaultTab }: { defaultTab?: string }) {
  const { user, logout, refreshUser } = useAuth();
  const { addItem } = useCart();
  const { search, navigate } = useRouter();
  const initialTab = defaultTab || new URLSearchParams(search).get('tab') || 'profile';
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    const next = defaultTab || new URLSearchParams(search).get('tab') || 'profile';
    setTab(next);
  }, [search, defaultTab]);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [addresses, setAddresses] = useState<
    Array<{
      id: string;
      label: string;
      recipient_name: string;
      phone: string;
      line1: string;
      city: string;
      state: string;
      pincode: string;
    }>
  >([]);
  const [wishlist, setWishlist] = useState<
    Array<{
      product_id: string;
      slug: string;
      name: string;
      brand_name: string;
      default_variant_id: string;
      sale_price_paise: number;
      image_url: string;
    }>
  >([]);

  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    recipientName: '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    pincode: '',
  });

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setPhone(user.phone || '');
    void apiFetch<{ orders: OrderRow[] }>('/api/orders').then((d) => setOrders(d.orders));
    void apiFetch<{ addresses: typeof addresses }>('/api/auth/addresses').then((d) =>
      setAddresses(d.addresses)
    );
    void apiFetch<{ items: typeof wishlist }>('/api/wishlist').then((d) => setWishlist(d.items));
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-display font-bold">Sign in to Your Account</h1>
        <p className="text-sm text-[#525860]">
          View your orders, saved addresses, and wishlist.
        </p>
        <Button onClick={() => navigate('/login')}>Sign In</Button>
      </div>
    );
  }

  return (
    <div className="nk-wrap py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E5E5]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#1E604A]">
            Customer Account
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#111111] mt-1">
            {user.fullName}
          </h1>
          <p className="text-sm text-[#555555] mt-0.5">{user.email}</p>
        </div>
        <Button
          variant="secondary"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
        >
          Sign Out
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ['profile', 'Profile'],
          ['orders', `Orders (${orders.length})`],
          ['addresses', `Addresses (${addresses.length})`],
          ['wishlist', `Wishlist (${wishlist.length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer tabular-nums border ${
              tab === id
                ? 'bg-[#1E604A] text-white border-[#1E604A]'
                : 'bg-[#F7F7F7] text-[#111111] border-[#E5E5E5] hover:border-[#1E604A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setProfileMsg(null);
            await apiFetch('/api/auth/profile', {
              method: 'PATCH',
              bodyJson: { fullName, phone: phone || null },
            });
            await refreshUser();
            setProfileMsg('Profile updated.');
          }}
          className="max-w-md p-6 rounded-2xl border border-black/10 bg-white space-y-4"
        >
          <h2 className="font-display font-bold text-lg">Account Profile</h2>
          <input
            required
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name"
            className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit Mobile"
            className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg"
          />
          <Button type="submit">Save Changes</Button>
          {profileMsg && <p className="text-xs text-emerald-700">{profileMsg}</p>}
        </form>
      )}

      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <p className="text-sm text-[#525860]">No orders yet.</p>
          ) : (
            orders.map((o) => (
              <div
                key={o.id}
                className="p-5 rounded-xl border border-black/10 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-base">{o.order_number}</span>
                    <Badge tone="dark">{o.order_status}</Badge>
                    <Badge tone="neutral">{o.payment_status}</Badge>
                  </div>
                  <p className="text-xs text-[#525860]">
                    Placed {formatDate(o.created_at)}
                    {o.tracking_number
                      ? ` · ${o.courier_partner || 'Courier'} Tracking: ${o.tracking_number}`
                      : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold">{formatInr(o.total_paise)}</span>
                  {!['shipped', 'delivered', 'cancelled', 'refunded'].includes(o.order_status) && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        await apiFetch(`/api/orders/${o.id}/cancel`, {
                          method: 'POST',
                          bodyJson: { reason: 'Customer requested cancellation' },
                        });
                        const d = await apiFetch<{ orders: OrderRow[] }>('/api/orders');
                        setOrders(d.orders);
                      }}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-3">
            {addresses.map((a) => (
              <div key={a.id} className="p-4 rounded-xl border border-black/10 bg-white flex justify-between">
                <div className="text-sm">
                  <p className="font-bold">
                    {a.label} — {a.recipient_name}
                  </p>
                  <p className="text-neutral-700">
                    {a.line1}, {a.city}, {a.state} – {a.pincode}
                  </p>
                  <p className="text-xs text-[#525860]">Phone: {a.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/auth/addresses/${a.id}`, { method: 'DELETE' });
                    setAddresses((prev) => prev.filter((x) => x.id !== a.id));
                  }}
                  className="text-xs text-red-600 underline h-fit cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await apiFetch<{ address: (typeof addresses)[0] }>('/api/auth/addresses', {
                method: 'POST',
                bodyJson: addrForm,
              });
              setAddresses((prev) => [res.address, ...prev]);
              setAddrForm({
                label: 'Home',
                recipientName: '',
                phone: '',
                line1: '',
                city: '',
                state: '',
                pincode: '',
              });
            }}
            className="lg:col-span-6 p-5 rounded-xl bg-[#F6F7F5] border border-black/10 space-y-3"
          >
            <h2 className="font-bold text-sm">Add Shipping Address</h2>
            <input
              required
              placeholder="Recipient Name"
              value={addrForm.recipientName}
              onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-black/10 rounded-lg"
            />
            <input
              required
              placeholder="10-digit Phone"
              value={addrForm.phone}
              onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-black/10 rounded-lg"
            />
            <input
              required
              placeholder="Address Line 1"
              value={addrForm.line1}
              onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-black/10 rounded-lg"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="px-3 py-2 text-sm bg-white border border-black/10 rounded-lg"
              />
              <input
                required
                placeholder="State"
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                className="px-3 py-2 text-sm bg-white border border-black/10 rounded-lg"
              />
              <input
                required
                placeholder="Pincode"
                value={addrForm.pincode}
                onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                className="px-3 py-2 text-sm bg-white border border-black/10 rounded-lg"
              />
            </div>
            <Button type="submit" size="sm">
              Save Address
            </Button>
          </form>
        </div>
      )}

      {tab === 'wishlist' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {wishlist.length === 0 ? (
            <p className="text-sm text-[#525860]">Your wishlist is empty.</p>
          ) : (
            wishlist.map((w) => (
              <div key={w.product_id} className="p-4 rounded-xl border border-black/10 bg-white space-y-3">
                <img
                  src={w.image_url}
                  alt={`${w.brand_name} ${w.name}`}
                  loading="lazy"
                  decoding="async"
                  width={144}
                  height={144}
                  className="w-full h-36 object-contain bg-[#F6F7F5] rounded-lg p-2"
                />
                <Link to={`/product/${w.slug}`} className="font-semibold text-sm block hover:underline">
                  {w.name}
                </Link>
                <p className="font-bold text-sm">{formatInr(w.sale_price_paise)}</p>
                <Button size="sm" className="w-full" onClick={() => void addItem(w.default_variant_id, 1)}>
                  Add to Cart
                </Button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
