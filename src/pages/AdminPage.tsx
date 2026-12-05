import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bot,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Database,
  Download,
  FileText,
  ImagePlus,
  Layers,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Package,
  Pencil,
  Percent,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShoppingCart,
  Tag,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { formatDate, formatInr } from '../lib/format';
import { useRouter } from '../lib/router';
import { Badge, Button } from '../components/ui/Primitives';

type AdminSection =
  | 'overview'
  | 'products'
  | 'categories'
  | 'brands'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'crm'
  | 'ai'
  | 'promotions'
  | 'reviews'
  | 'analytics'
  | 'cms'
  | 'staff'
  | 'settings';

const SECTIONS: Array<{ id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: Layers },
  { id: 'brands', label: 'Brands', icon: Tag },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'crm', label: 'CRM / Leads', icon: ClipboardList },
  { id: 'ai', label: 'AI Chatbot', icon: Bot },
  { id: 'promotions', label: 'Promotions', icon: Percent },
  { id: 'reviews', label: 'Reviews', icon: MessageSquare },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'cms', label: 'Content Management', icon: FileText },
  { id: 'staff', label: 'Staff / Users', icon: Shield },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminPage() {
  const { user, hasStaffAccess, hasRole, login, logout } = useAuth();
  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasStaffAccount, setHasStaffAccount] = useState<boolean | null>(null);
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [overview, setOverview] = useState<{
    metrics: {
      totalRevenuePaise: number;
      totalOrders: number;
      pendingOrders: number;
      totalProducts: number;
      totalCustomers: number;
      repeatCustomers: number;
      lowStockCount: number;
      crm: { totalLeads: number; newLeads: number; convertedLeads: number; conversionRate: number };
    };
    lowStockProducts: Array<{
      variant_id: string;
      sku: string;
      product_name: string;
      stock_quantity: number;
      low_stock_threshold: number;
    }>;
    recentOrders: Array<{
      id: string;
      order_number: string;
      customer_name: string;
      total_paise: number;
      payment_status: string;
      order_status: string;
      created_at: string;
    }>;
    topSellingProducts: Array<{ product_name: string; units_sold: number; revenue_paise: number }>;
    salesByDay: Array<{ day: string; orders: number; revenue_paise: number }>;
    customerGrowthByDay: Array<{ day: string; new_customers: number }>;
  } | null>(null);

  const [products, setProducts] = useState<Array<{
    id: string;
    name: string;
    brand_id: string;
    category_id: string;
    brand_name: string;
    category_name: string;
    short_description: string;
    description: string;
    sku: string;
    size_label: string;
    sale_price_paise: number;
    mrp_paise: number;
    stock_quantity: number;
    is_published: number;
    is_best_seller: number;
    is_new_arrival: number;
    image_url: string;
  }>>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string; goal_tag: string | null }>>([]);
  const [brands, setBrands] = useState<Array<{ id: string; name: string; slug: string; origin_country: string | null; logo_url?: string | null }>>([]);
  const [supabaseStatus, setSupabaseStatus] = useState<{
    configured: boolean;
    projectRef: string | null;
    message: string;
  } | null>(null);
  const [syncingSupabase, setSyncingSupabase] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [prodSearch, setProdSearch] = useState('');
  const [editingProd, setEditingProd] = useState<{
    id: string;
    name: string;
    brandId: string;
    categoryId: string;
    shortDescription: string;
    description: string;
    imageUrl: string;
    mrpInr: string;
    salePriceInr: string;
    stockQuantity: string;
    isPublished: boolean;
    isBestSeller: boolean;
    isNewArrival: boolean;
  } | null>(null);
  const [inventory, setInventory] = useState<{
    items: Array<{
      variant_id: string;
      sku: string;
      variant_title: string;
      product_name: string;
      stock_quantity: number;
      reserved_quantity: number;
    }>;
    movements: Array<{ id: string; sku: string; product_name: string; delta: number; reason: string; notes: string | null; created_at: string }>;
  }>({ items: [], movements: [] });
  const [orders, setOrders] = useState<Array<{
    id: string;
    order_number: string;
    customer_name: string;
    customer_email: string;
    total_paise: number;
    payment_status: string;
    order_status: string;
    refund_status: string;
    courier_partner: string | null;
    tracking_number: string | null;
    created_at: string;
  }>>([]);
  const [customers, setCustomers] = useState<Array<{
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
    status: string;
    total_orders: number;
    lifetime_value_paise: number;
  }>>([]);
  const [crm, setCrm] = useState<{
    leads: Array<{
      id: string;
      full_name: string;
      email: string | null;
      phone: string | null;
      source: string;
      stage: string;
      goal_interest: string | null;
      inquiry_summary: string | null;
    }>;
    notes: Array<{ id: string; lead_id: string | null; content: string; author_name: string | null; created_at: string }>;
    tasks: Array<{ id: string; title: string; status: string; created_at: string }>;
    activities: Array<{ id: string; activity_type: string; summary: string; created_at: string }>;
  }>({ leads: [], notes: [], tasks: [], activities: [] });
  const [aiData, setAiData] = useState<{
    config: { enabled: boolean; provider: string; model: string; toneNote: string } | null;
    knowledgeBase: Array<{ id: string; topic: string; category: string; content: string }>;
    conversations: Array<{ id: string; status: string; human_handoff_requested: number; message_count: number; updated_at: string }>;
  }>({ config: null, knowledgeBase: [], conversations: [] });
  const [coupons, setCoupons] = useState<Array<{ id: string; code: string; description: string | null; discount_type: string; discount_value: number; used_count: number }>>([]);
  const [reviews, setReviews] = useState<Array<{ id: string; product_name: string; author_name: string; rating: number; body: string; is_approved: number }>>([]);
  const [staffUsers, setStaffUsers] = useState<Array<{ id: string; email: string; full_name: string; roles: string[]; is_active: number }>>([]);
  const [settings, setSettings] = useState<Record<string, Record<string, unknown>>>({});

  // Form states
  const [newProd, setNewProd] = useState({
    name: '',
    brandId: '',
    categoryId: '',
    shortDescription: '',
    description: '',
    imageUrl: '/images/real/prod-whey-mb.webp',
    sku: '',
    sizeLabel: '1 kg',
    mrpInr: '1999',
    salePriceInr: '1499',
    stockQuantity: '20',
    isBestSeller: false,
    isNewArrival: true,
  });
  const [newLead, setNewLead] = useState({ fullName: '', email: '', phone: '', goalInterest: '', inquirySummary: '' });
  const [newNote, setNewNote] = useState({ leadId: '', content: '' });
  const [newTask, setNewTask] = useState({ leadId: '', title: '' });
  const [newStaff, setNewStaff] = useState({ email: '', fullName: '', password: '', role: 'crm_staff' });
  const [newCoupon, setNewCoupon] = useState({ code: '', discountType: 'percentage', discountValue: '10', minOrderInr: '1000' });

  const notify = (msg: string) => {
    setToast(msg);
    setError(null);
    setTimeout(() => setToast(null), 3500);
  };

  const loadSectionData = async (sec: AdminSection) => {
    setError(null);
    try {
      if (sec === 'overview' || sec === 'analytics') {
        const d = await apiFetch<typeof overview>('/api/admin/overview');
        setOverview(d);
      } else if (sec === 'products') {
        const [p, c, b] = await Promise.all([
          apiFetch<{ products: typeof products }>('/api/admin/products'),
          apiFetch<{ categories: typeof categories }>('/api/admin/categories'),
          apiFetch<{ brands: typeof brands }>('/api/admin/brands'),
        ]);
        setProducts(p.products);
        setCategories(c.categories);
        setBrands(b.brands);
      } else if (sec === 'categories') {
        const c = await apiFetch<{ categories: typeof categories }>('/api/admin/categories');
        setCategories(c.categories);
      } else if (sec === 'brands') {
        const b = await apiFetch<{ brands: typeof brands }>('/api/admin/brands');
        setBrands(b.brands);
      } else if (sec === 'inventory') {
        const inv = await apiFetch<typeof inventory>('/api/admin/inventory');
        setInventory(inv);
      } else if (sec === 'orders') {
        const o = await apiFetch<{ orders: typeof orders }>('/api/admin/orders');
        setOrders(o.orders);
      } else if (sec === 'customers') {
        const c = await apiFetch<{ customers: typeof customers }>('/api/admin/customers');
        setCustomers(c.customers);
      } else if (sec === 'crm') {
        const d = await apiFetch<typeof crm>('/api/admin/crm/leads');
        setCrm(d);
      } else if (sec === 'ai') {
        const d = await apiFetch<typeof aiData>('/api/admin/ai');
        setAiData(d);
      } else if (sec === 'promotions') {
        const d = await apiFetch<{ coupons: typeof coupons }>('/api/admin/promotions');
        setCoupons(d.coupons);
      } else if (sec === 'reviews') {
        const d = await apiFetch<{ reviews: typeof reviews }>('/api/admin/reviews');
        setReviews(d.reviews);
      } else if (sec === 'staff') {
        const d = await apiFetch<{ users: typeof staffUsers }>('/api/admin/staff');
        setStaffUsers(d.users);
      } else if (sec === 'cms' || sec === 'settings') {
        const d = await apiFetch<{ settings: typeof settings }>('/api/admin/settings');
        setSettings(d.settings);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin section');
    }
  };

  const uploadImageFile = async (file: File, onUrl: (url: string) => void) => {
    setError(null);
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      return;
    }
    setUploadingImage(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });
      const resp = await apiFetch<{ imageUrl: string; storage: string; byteSize: number }>(
        '/api/admin/uploads/product-image',
        {
          method: 'POST',
          bodyJson: {
            filename: file.name,
            mimeType: file.type || 'image/png',
            dataBase64: dataUrl,
          },
        }
      );
      onUrl(resp.imageUrl);
      notify(
        `Image uploaded (${Math.round(resp.byteSize / 1024)} KB · ${
          resp.storage === 'supabase' ? 'Supabase Storage' : 'Local WebP'
        }).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  useEffect(() => {
    if (hasStaffAccess) {
      void loadSectionData(section);
      void apiFetch<typeof supabaseStatus>('/api/admin/supabase/status')
        .then(setSupabaseStatus)
        .catch(() => {});
    } else {
      apiFetch<{ hasStaffAccount: boolean }>('/api/auth/admin-status')
        .then((d) => setHasStaffAccount(d.hasStaffAccount))
        .catch(() => setHasStaffAccount(null));
    }
  }, [section, hasStaffAccess]);

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setSigningIn(true);
    try {
      const loggedIn = await login(staffEmail, staffPassword);
      const staff = loggedIn.roles.some((r) =>
        ['super_admin', 'admin', 'crm_staff', 'order_manager'].includes(r)
      );
      if (!staff) {
        setLoginError(
          `Signed in as ${loggedIn.email} (${loggedIn.roles.join(', ')}), which does not have Admin/Staff permissions.`
        );
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setSigningIn(false);
    }
  };

  if (!user || !hasStaffAccess) {
    return (
      <div className="min-h-[82vh] nk-hero-bg flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md bg-white border border-white/15 rounded-2xl p-7 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-[#050807] text-[#39F06A] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-display font-extrabold text-[#111315]">
                NutriKart Staff &amp; Admin Portal
              </h1>
              <p className="text-xs text-[#525860]">
                Role-based access for Admin, CRM Staff &amp; Order Managers
              </p>
            </div>
          </div>

          {user && !hasStaffAccess ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3 text-xs text-amber-950">
              <p>
                You are currently signed in as <strong>{user.email}</strong> (role:{' '}
                <code>{user.roles.join(', ')}</code>). Customer accounts cannot access the Admin
                Console.
              </p>
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                onClick={async () => {
                  await logout();
                  setLoginError(null);
                }}
              >
                Sign Out &amp; Switch to Staff Account
              </Button>
            </div>
          ) : (
            <form onSubmit={handleStaffLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#111315] mb-1">
                  Staff Email
                </label>
                <input
                  required
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="admin@nutrikart.co.in"
                  className="w-full h-11 px-3.5 text-sm bg-[#F6F7F5] border border-black/15 rounded-xl focus:outline-none focus:bg-white focus:border-[#111315]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111315] mb-1">
                  Password
                </label>
                <input
                  required
                  type="password"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder="Enter staff password"
                  className="w-full h-11 px-3.5 text-sm bg-[#F6F7F5] border border-black/15 rounded-xl focus:outline-none focus:bg-white focus:border-[#111315]"
                />
              </div>
              {loginError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                  {loginError}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={signingIn}>
                {signingIn ? 'Verifying...' : 'Sign In to Admin Console'}
              </Button>
            </form>
          )}

          {hasStaffAccount === false && (
            <div className="p-3.5 rounded-xl bg-[#111315] text-white text-[11px] space-y-1.5">
              <p className="font-bold text-[#C6F36B]">First-Time Setup Required</p>
              <p className="text-neutral-300">
                No staff account has been provisioned yet. Run this command in your terminal:
              </p>
              <code className="block bg-[#1A1D21] p-2 rounded text-[10px] overflow-x-auto">
                PROVISION_ADMIN_EMAIL=admin@nutrikart.co.in PROVISION_ADMIN_PASSWORD=YourStrongPass123 npm run provision:admin
              </code>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] bg-[#F6F7F5] flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden bg-[#111315] text-white px-4 py-3 flex items-center justify-between">
        <span className="font-display font-bold text-sm">NutriKart Admin · {section}</span>
        <button type="button" onClick={() => setMobileNav(!mobileNav)} className="p-1.5">
          {mobileNav ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileNav ? 'block' : 'hidden'
        } lg:block w-full lg:w-64 bg-[#050807] text-white shrink-0 p-4 space-y-1 border-r border-white/10`}
      >
        <div className="px-3 py-3 mb-3 border-b border-white/10">
          <p className="text-xs font-bold uppercase tracking-wider text-[#39F06A]">
            Operations Console
          </p>
          <p className="text-xs text-[#B2B8C2] mt-1 truncate">{user.email}</p>
          <p className="text-[11px] text-neutral-300">{user.roles.join(', ')}</p>
        </div>

        {SECTIONS.map((s) => {
          const Icon = s.icon;
          const active = section === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSection(s.id);
                setMobileNav(false);
              }}
              className={`w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#39F06A] text-[#050807]'
                  : 'text-neutral-300 hover:bg-[#101713] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{s.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 overflow-x-auto space-y-6">
        {supabaseStatus && (
          <div className="bg-white border border-black/10 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <Database
                className={`w-4 h-4 shrink-0 ${
                  supabaseStatus.configured ? 'text-[#0C8A3E]' : 'text-[#525860]'
                }`}
              />
              <div>
                <span className="font-bold text-[#050807]">
                  {supabaseStatus.configured ? 'Supabase Connected' : 'Local SQLite Mode'}
                </span>
                <span className="text-[#525860] ml-2">{supabaseStatus.message}</span>
              </div>
            </div>
            <Button
              size="sm"
              variant={supabaseStatus.configured ? 'emerald' : 'secondary'}
              disabled={syncingSupabase}
              onClick={async () => {
                setSyncingSupabase(true);
                setError(null);
                try {
                  const res = await apiFetch<{
                    ok: boolean;
                    configured: boolean;
                    syncedCounts: Record<string, number>;
                    errors: string[];
                  }>('/api/admin/supabase/sync-all', { method: 'POST' });
                  if (!res.configured || !res.ok) {
                    setError(res.errors.join(' | ') || 'Supabase sync incomplete.');
                  } else {
                    const totalRows = Object.values(res.syncedCounts).reduce((a, b) => a + b, 0);
                    notify(`Synced ${totalRows} rows across ${Object.keys(res.syncedCounts).length} Supabase tables.`);
                  }
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Supabase sync failed');
                } finally {
                  setSyncingSupabase(false);
                }
              }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingSupabase ? 'animate-spin' : ''}`} />
              {syncingSupabase ? 'Syncing...' : 'Sync All to Supabase'}
            </Button>
          </div>
        )}

        {toast && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {toast}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {section === 'overview' && overview && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#525860]">
                  Operations Console
                </p>
                <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#111315] mt-1">
                  Executive Overview
                </h1>
              </div>
              <Badge tone="lime">{user.roles[0]}</Badge>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 tabular-nums">
              {[
                ['Total Revenue', formatInr(overview.metrics.totalRevenuePaise)],
                ['Total Orders', String(overview.metrics.totalOrders)],
                ['Pending Orders', String(overview.metrics.pendingOrders)],
                ['Active Products', String(overview.metrics.totalProducts)],
                ['Customers', String(overview.metrics.totalCustomers)],
                ['Repeat Customers', String(overview.metrics.repeatCustomers)],
                ['CRM Leads', String(overview.metrics.crm.totalLeads)],
                ['Lead Conversion', `${overview.metrics.crm.conversionRate}%`],
              ].map(([label, val]) => (
                <div key={label} className="bg-white p-5 rounded-2xl border border-black/10">
                  <p className="text-xs text-[#525860] font-semibold uppercase tracking-wider">{label}</p>
                  <p className="text-2xl font-display font-extrabold mt-1.5 text-[#111315]">{val}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-5 rounded-xl border border-black/10 space-y-3">
                <h2 className="font-display font-bold text-base">Recent Orders</h2>
                {overview.recentOrders.length === 0 ? (
                  <p className="text-xs text-[#525860]">No orders recorded yet.</p>
                ) : (
                  <div className="space-y-2 tabular-nums">
                    {overview.recentOrders.map((o) => (
                      <div key={o.id} className="flex items-center justify-between text-xs py-2 border-b border-black/5">
                        <div>
                          <p className="font-bold">{o.order_number}</p>
                          <p className="text-[#525860]">{o.customer_name}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{formatInr(o.total_paise)}</p>
                          <Badge tone="neutral">{o.order_status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white p-5 rounded-xl border border-black/10 space-y-3">
                <h2 className="font-display font-bold text-base">Low-Stock Alerts</h2>
                {overview.lowStockProducts.length === 0 ? (
                  <p className="text-xs text-[#525860]">All variants above low-stock thresholds.</p>
                ) : (
                  overview.lowStockProducts.map((item) => (
                    <div key={item.variant_id} className="flex justify-between text-xs py-2 border-b border-black/5 tabular-nums">
                      <span>{item.product_name} ({item.sku})</span>
                      <Badge tone="warning">{item.stock_quantity} left</Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {section === 'analytics' && overview && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold">Sales &amp; Customer Analytics</h1>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-5 rounded-xl border border-black/10 space-y-3 tabular-nums">
                <h2 className="font-bold text-sm">Top-Selling Products</h2>
                {overview.topSellingProducts.length === 0 ? (
                  <p className="text-xs text-[#525860]">No order volume recorded yet.</p>
                ) : (
                  overview.topSellingProducts.map((p) => {
                    const maxRev = Math.max(...overview.topSellingProducts.map((x) => x.revenue_paise), 1);
                    const pct = Math.max(8, Math.round((p.revenue_paise / maxRev) * 100));
                    return (
                      <div key={p.product_name} className="space-y-1 py-1.5 border-b border-black/5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium truncate pr-2">{p.product_name}</span>
                          <span className="font-bold shrink-0">{p.units_sold} units · {formatInr(p.revenue_paise)}</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#F6F7F5] overflow-hidden">
                          <div className="h-full bg-[#111315] rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="bg-white p-5 rounded-xl border border-black/10 space-y-3 tabular-nums">
                <h2 className="font-bold text-sm">Daily Sales Revenue</h2>
                {overview.salesByDay.map((d) => {
                  const maxDay = Math.max(...overview.salesByDay.map((x) => x.revenue_paise), 1);
                  const pct = Math.max(8, Math.round((d.revenue_paise / maxDay) * 100));
                  return (
                    <div key={d.day} className="space-y-1 py-1.5 border-b border-black/5">
                      <div className="flex justify-between text-xs">
                        <span>{d.day}</span>
                        <span className="font-semibold">{d.orders} orders · {formatInr(d.revenue_paise)}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#F6F7F5] overflow-hidden">
                        <div className="h-full bg-[#C6F36B] rounded-full border border-[#111315]/20" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
                {overview.salesByDay.length === 0 && (
                  <p className="text-xs text-[#525860]">Sales chart populates as orders are placed.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {section === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#0C8A3E]">
                  Catalog &amp; Media
                </p>
                <h1 className="text-2xl sm:text-3xl font-display font-black text-[#050807] mt-1">
                  Products Management
                </h1>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#525860] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Filter by product, brand, SKU..."
                  className="w-full h-10 pl-9 pr-3 text-xs bg-white border border-black/15 rounded-xl focus:outline-none focus:border-[#0C8A3E]"
                />
              </div>
            </div>

            {editingProd && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch(`/api/admin/products/${editingProd.id}`, {
                    method: 'PATCH',
                    bodyJson: {
                      name: editingProd.name,
                      brandId: editingProd.brandId,
                      categoryId: editingProd.categoryId,
                      shortDescription: editingProd.shortDescription,
                      description: editingProd.description || editingProd.shortDescription,
                      imageUrl: editingProd.imageUrl,
                      mrpInr: Number(editingProd.mrpInr),
                      salePriceInr: Number(editingProd.salePriceInr),
                      stockQuantity: Number(editingProd.stockQuantity),
                      isPublished: editingProd.isPublished,
                      isBestSeller: editingProd.isBestSeller,
                      isNewArrival: editingProd.isNewArrival,
                    },
                  });
                  setEditingProd(null);
                  notify('Product updated.');
                  await loadSectionData('products');
                }}
                className="bg-white p-5 rounded-2xl border-2 border-[#0C8A3E] shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base text-[#050807]">
                    Edit Product: {editingProd.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditingProd(null)}
                    className="p-1.5 rounded-lg hover:bg-[#F5F7F5] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-3 space-y-2">
                    <div className="aspect-square rounded-xl bg-white border border-black/10 p-3 flex items-center justify-center overflow-hidden">
                      <img
                        src={editingProd.imageUrl}
                        alt={editingProd.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#050807] text-[#39F06A] text-xs font-bold cursor-pointer hover:bg-[#101713]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingImage ? 'Uploading...' : 'Replace Image'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void uploadImageFile(file, (url) =>
                              setEditingProd((prev) => (prev ? { ...prev, imageUrl: url } : null))
                            );
                          }
                        }}
                      />
                    </label>
                  </div>

                  <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      required
                      placeholder="Product Name"
                      value={editingProd.name}
                      onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })}
                      className="sm:col-span-2 h-10 px-3 text-xs border border-black/15 rounded-xl"
                    />
                    <select
                      value={editingProd.brandId}
                      onChange={(e) => setEditingProd({ ...editingProd, brandId: e.target.value })}
                      className="h-10 px-3 text-xs border border-black/15 rounded-xl bg-white"
                    >
                      {brands.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={editingProd.categoryId}
                      onChange={(e) => setEditingProd({ ...editingProd, categoryId: e.target.value })}
                      className="h-10 px-3 text-xs border border-black/15 rounded-xl bg-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="number"
                      placeholder="MRP INR"
                      value={editingProd.mrpInr}
                      onChange={(e) => setEditingProd({ ...editingProd, mrpInr: e.target.value })}
                      className="h-10 px-3 text-xs border border-black/15 rounded-xl tabular-nums"
                    />
                    <input
                      required
                      type="number"
                      placeholder="Sale INR"
                      value={editingProd.salePriceInr}
                      onChange={(e) =>
                        setEditingProd({ ...editingProd, salePriceInr: e.target.value })
                      }
                      className="h-10 px-3 text-xs border border-black/15 rounded-xl tabular-nums"
                    />
                    <input
                      required
                      type="number"
                      placeholder="Stock Qty"
                      value={editingProd.stockQuantity}
                      onChange={(e) =>
                        setEditingProd({ ...editingProd, stockQuantity: e.target.value })
                      }
                      className="h-10 px-3 text-xs border border-black/15 rounded-xl tabular-nums"
                    />
                    <input
                      required
                      placeholder="Short Description"
                      value={editingProd.shortDescription}
                      onChange={(e) =>
                        setEditingProd({ ...editingProd, shortDescription: e.target.value })
                      }
                      className="sm:col-span-2 h-10 px-3 text-xs border border-black/15 rounded-xl"
                    />
                    <input
                      placeholder="Image URL"
                      value={editingProd.imageUrl}
                      onChange={(e) => setEditingProd({ ...editingProd, imageUrl: e.target.value })}
                      className="sm:col-span-3 h-10 px-3 text-xs border border-black/15 rounded-xl font-mono"
                    />
                    <div className="sm:col-span-3 flex flex-wrap items-center gap-4 text-xs pt-1">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingProd.isPublished}
                          onChange={(e) =>
                            setEditingProd({ ...editingProd, isPublished: e.target.checked })
                          }
                          className="accent-[#0C8A3E]"
                        />
                        <span>Published</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingProd.isBestSeller}
                          onChange={(e) =>
                            setEditingProd({ ...editingProd, isBestSeller: e.target.checked })
                          }
                          className="accent-[#0C8A3E]"
                        />
                        <span>Best Seller</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingProd.isNewArrival}
                          onChange={(e) =>
                            setEditingProd({ ...editingProd, isNewArrival: e.target.checked })
                          }
                          className="accent-[#0C8A3E]"
                        />
                        <span>New Arrival</span>
                      </label>
                      <div className="ml-auto flex gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setEditingProd(null)}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" variant="emerald" size="sm">
                          Save Product Changes
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </form>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/api/admin/products', {
                  method: 'POST',
                  bodyJson: {
                    name: newProd.name,
                    brandId: newProd.brandId || brands[0]?.id,
                    categoryId: newProd.categoryId || categories[0]?.id,
                    shortDescription: newProd.shortDescription,
                    description: newProd.description || newProd.shortDescription,
                    imageUrl: newProd.imageUrl,
                    isBestSeller: newProd.isBestSeller,
                    isNewArrival: newProd.isNewArrival,
                    variant: {
                      sku: newProd.sku,
                      title: newProd.sizeLabel,
                      sizeLabel: newProd.sizeLabel,
                      mrpInr: Number(newProd.mrpInr),
                      salePriceInr: Number(newProd.salePriceInr),
                      stockQuantity: Number(newProd.stockQuantity),
                    },
                  },
                });
                setNewProd({
                  name: '',
                  brandId: '',
                  categoryId: '',
                  shortDescription: '',
                  description: '',
                  imageUrl: '/images/real/prod-whey-mb.webp',
                  sku: '',
                  sizeLabel: '1 kg',
                  mrpInr: '1999',
                  salePriceInr: '1499',
                  stockQuantity: '20',
                  isBestSeller: false,
                  isNewArrival: true,
                });
                notify('Product created and saved.');
                await loadSectionData('products');
              }}
              className="bg-white p-5 rounded-2xl border border-black/10 grid grid-cols-1 md:grid-cols-12 gap-5 items-start"
            >
              <div className="md:col-span-3 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#525860]">
                  Product Image
                </p>
                <div className="aspect-square rounded-xl bg-[#F5F7F5] border border-dashed border-black/20 p-3 flex items-center justify-center overflow-hidden">
                  <img
                    src={newProd.imageUrl}
                    alt="New product preview"
                    className="w-full h-full object-contain"
                  />
                </div>
                <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#050807] text-[#39F06A] text-xs font-bold cursor-pointer hover:bg-[#101713] transition-colors">
                  <ImagePlus className="w-4 h-4" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload Photo (PNG/JPG/WebP)'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        void uploadImageFile(file, (url) =>
                          setNewProd((prev) => ({ ...prev, imageUrl: url }))
                        );
                      }
                    }}
                  />
                </label>
              </div>

              <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0C8A3E]">
                    Add New Product
                  </p>
                </div>
                <input
                  required
                  placeholder="Product Name"
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  className="sm:col-span-2 h-10 px-3 text-xs border border-black/15 rounded-xl"
                />
                <select
                  value={newProd.brandId || brands[0]?.id || ''}
                  onChange={(e) => setNewProd({ ...newProd, brandId: e.target.value })}
                  className="h-10 px-3 text-xs border border-black/15 rounded-xl bg-white"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  value={newProd.categoryId || categories[0]?.id || ''}
                  onChange={(e) => setNewProd({ ...newProd, categoryId: e.target.value })}
                  className="h-10 px-3 text-xs border border-black/15 rounded-xl bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Short Description"
                  value={newProd.shortDescription}
                  onChange={(e) => setNewProd({ ...newProd, shortDescription: e.target.value })}
                  className="sm:col-span-2 h-10 px-3 text-xs border border-black/15 rounded-xl"
                />
                <input
                  required
                  placeholder="SKU (e.g. NK-NEW-01)"
                  value={newProd.sku}
                  onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                  className="h-10 px-3 text-xs border border-black/15 rounded-xl"
                />
                <input
                  required
                  placeholder="Size (e.g. 1 kg)"
                  value={newProd.sizeLabel}
                  onChange={(e) => setNewProd({ ...newProd, sizeLabel: e.target.value })}
                  className="h-10 px-3 text-xs border border-black/15 rounded-xl"
                />
                <input
                  required
                  type="number"
                  placeholder="MRP INR"
                  value={newProd.mrpInr}
                  onChange={(e) => setNewProd({ ...newProd, mrpInr: e.target.value })}
                  className="h-10 px-3 text-xs border border-black/15 rounded-xl tabular-nums"
                />
                <input
                  required
                  type="number"
                  placeholder="Sale Price INR"
                  value={newProd.salePriceInr}
                  onChange={(e) => setNewProd({ ...newProd, salePriceInr: e.target.value })}
                  className="h-10 px-3 text-xs border border-black/15 rounded-xl tabular-nums"
                />
                <input
                  required
                  type="number"
                  placeholder="Stock Qty"
                  value={newProd.stockQuantity}
                  onChange={(e) => setNewProd({ ...newProd, stockQuantity: e.target.value })}
                  className="h-10 px-3 text-xs border border-black/15 rounded-xl tabular-nums"
                />
                <input
                  placeholder="Image URL (or upload above)"
                  value={newProd.imageUrl}
                  onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                  className="h-10 px-3 text-xs border border-black/15 rounded-xl font-mono"
                />
                <div className="sm:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-4 text-xs">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newProd.isBestSeller}
                        onChange={(e) => setNewProd({ ...newProd, isBestSeller: e.target.checked })}
                        className="accent-[#0C8A3E]"
                      />
                      <span>Best Seller</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newProd.isNewArrival}
                        onChange={(e) => setNewProd({ ...newProd, isNewArrival: e.target.checked })}
                        className="accent-[#0C8A3E]"
                      />
                      <span>New Arrival</span>
                    </label>
                  </div>
                  <Button type="submit" variant="emerald" size="md">
                    Create Product
                  </Button>
                </div>
              </div>
            </form>

            <div className="bg-white rounded-2xl border border-black/10 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F5F7F5] border-b border-black/10 text-[#050807]">
                  <tr>
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5">Brand</th>
                    <th className="p-3.5">SKU</th>
                    <th className="p-3.5">MRP / Sale</th>
                    <th className="p-3.5">Stock</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products
                    .filter((p) => {
                      const q = prodSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        p.name.toLowerCase().includes(q) ||
                        p.brand_name.toLowerCase().includes(q) ||
                        (p.sku || '').toLowerCase().includes(q)
                      );
                    })
                    .map((p) => (
                      <tr key={p.id} className="border-b border-black/5 hover:bg-[#F5F7F5]/60">
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.image_url || '/images/real/prod-whey-mb.webp'}
                              alt={p.name}
                              width={44}
                              height={44}
                              className="w-11 h-11 rounded-lg bg-white border border-black/10 object-contain p-1 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-[#050807] line-clamp-1">{p.name}</p>
                              <p className="text-[11px] text-[#525860]">{p.category_name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5 font-medium">{p.brand_name}</td>
                        <td className="p-3.5 tabular-nums">
                          <code>{p.sku}</code>
                        </td>
                        <td className="p-3.5 tabular-nums">
                          <span className="font-bold text-[#050807]">
                            {formatInr(p.sale_price_paise)}
                          </span>
                          {p.mrp_paise > p.sale_price_paise && (
                            <span className="text-[11px] text-[#525860] line-through ml-1.5">
                              {formatInr(p.mrp_paise)}
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 tabular-nums">
                          <Badge tone={p.stock_quantity <= 10 ? 'warning' : 'neutral'}>
                            {p.stock_quantity}
                          </Badge>
                        </td>
                        <td className="p-3.5">
                          <Badge tone={p.is_published ? 'success' : 'neutral'}>
                            {p.is_published ? 'Published' : 'Draft'}
                          </Badge>
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setEditingProd({
                                  id: p.id,
                                  name: p.name,
                                  brandId: p.brand_id,
                                  categoryId: p.category_id,
                                  shortDescription: p.short_description,
                                  description: p.description,
                                  imageUrl: p.image_url,
                                  mrpInr: String(Math.round((p.mrp_paise || 0) / 100)),
                                  salePriceInr: String(Math.round((p.sale_price_paise || 0) / 100)),
                                  stockQuantity: String(p.stock_quantity ?? 0),
                                  isPublished: p.is_published === 1,
                                  isBestSeller: p.is_best_seller === 1,
                                  isNewArrival: p.is_new_arrival === 1,
                                })
                              }
                              className="inline-flex items-center gap-1 font-semibold text-[#064E2B] hover:underline cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/admin/products/${p.id}`, {
                                  method: 'PATCH',
                                  bodyJson: { isPublished: p.is_published !== 1 },
                                });
                                await loadSectionData('products');
                              }}
                              className="underline font-semibold cursor-pointer"
                            >
                              {p.is_published ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
                                notify('Product deleted.');
                                await loadSectionData('products');
                              }}
                              className="text-red-700 underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {section === 'categories' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-display font-bold">Categories</h1>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {categories.map((c) => (
                <div key={c.id} className="bg-white p-4 rounded-xl border border-black/10">
                  <p className="font-bold text-sm">{c.name}</p>
                  <p className="text-xs text-[#525860]">Slug: {c.slug} · Goal: {c.goal_tag || '—'}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'brands' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-display font-bold">Brands &amp; Official Logos</h1>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {brands.map((b) => (
                <div key={b.id} className="bg-white p-4 rounded-2xl border border-black/10 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-12 px-2.5 rounded-lg bg-[#F5F7F5] border border-black/8 flex items-center justify-center">
                      {b.logo_url ? (
                        <img
                          src={b.logo_url}
                          alt={`${b.name} logo`}
                          className="max-h-9 max-w-[110px] object-contain"
                        />
                      ) : (
                        <span className="text-xs font-bold">{b.name}</span>
                      )}
                    </div>
                    <span className="text-xs text-[#525860] font-semibold">
                      {b.origin_country || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-black/6">
                    <p className="font-bold text-sm text-[#050807]">{b.name}</p>
                    <label className="text-[11px] font-bold text-[#064E2B] underline cursor-pointer">
                      Upload Logo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void uploadImageFile(file, async (url) => {
                              await apiFetch(`/api/admin/brands/${b.id}`, {
                                method: 'PATCH',
                                bodyJson: { logoUrl: url },
                              });
                              await loadSectionData('brands');
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'inventory' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold">Inventory & Stock Movements</h1>
            <div className="bg-white rounded-xl border border-black/10 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F6F7F5] border-b border-black/10">
                  <tr>
                    <th className="p-3">Product</th>
                    <th className="p-3">SKU</th>
                    <th className="p-3">On Hand</th>
                    <th className="p-3">Reserved</th>
                    <th className="p-3">Adjust</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.items.map((it) => (
                    <tr key={it.variant_id} className="border-b border-black/5">
                      <td className="p-3 font-semibold">{it.product_name}</td>
                      <td className="p-3"><code>{it.sku}</code></td>
                      <td className="p-3 font-bold">{it.stock_quantity}</td>
                      <td className="p-3">{it.reserved_quantity}</td>
                      <td className="p-3 flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            await apiFetch(`/api/admin/inventory/${it.variant_id}/adjust`, {
                              method: 'POST',
                              bodyJson: { delta: 10, notes: 'Quick restock +10' },
                            });
                            notify('Stock increased by 10.');
                            await loadSectionData('inventory');
                          }}
                        >
                          +10
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {section === 'orders' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-display font-bold">Orders & Fulfillment</h1>
            <div className="bg-white rounded-xl border border-black/10 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F6F7F5] border-b border-black/10">
                  <tr>
                    <th className="p-3">Order #</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Order Status</th>
                    <th className="p-3">Update</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-b border-black/5">
                      <td className="p-3 font-bold">{o.order_number}</td>
                      <td className="p-3">{o.customer_name}</td>
                      <td className="p-3 font-bold">{formatInr(o.total_paise)}</td>
                      <td className="p-3">{o.payment_status}</td>
                      <td className="p-3"><Badge tone="dark">{o.order_status}</Badge></td>
                      <td className="p-3">
                        <select
                          value={o.order_status}
                          onChange={async (e) => {
                            await apiFetch(`/api/admin/orders/${o.id}`, {
                              method: 'PATCH',
                              bodyJson: { orderStatus: e.target.value },
                            });
                            notify(`Order ${o.order_number} updated.`);
                            await loadSectionData('orders');
                          }}
                          className="px-2 py-1 border border-black/15 rounded"
                        >
                          {['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {section === 'customers' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-display font-bold">Customer Profiles & LTV</h1>
            <div className="bg-white rounded-xl border border-black/10 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F6F7F5] border-b border-black/10">
                  <tr>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Orders</th>
                    <th className="p-3">Lifetime Value</th>
                    <th className="p-3">Segment</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c.id} className="border-b border-black/5">
                      <td className="p-3 font-semibold">{c.full_name}</td>
                      <td className="p-3">{c.email}</td>
                      <td className="p-3">{c.total_orders}</td>
                      <td className="p-3 font-bold">{formatInr(c.lifetime_value_paise)}</td>
                      <td className="p-3"><Badge tone="neutral">{c.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {section === 'crm' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-display font-bold">CRM Leads, Notes & Tasks</h1>
              <a
                href="/api/admin/crm/export.csv"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#111315] text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Export Leads CSV
              </a>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/api/admin/crm/leads', { method: 'POST', bodyJson: newLead });
                setNewLead({ fullName: '', email: '', phone: '', goalInterest: '', inquirySummary: '' });
                notify('CRM lead created.');
                await loadSectionData('crm');
              }}
              className="bg-white p-4 rounded-xl border border-black/10 grid grid-cols-1 sm:grid-cols-5 gap-3"
            >
              <input required placeholder="Lead Name" value={newLead.fullName} onChange={(e) => setNewLead({ ...newLead, fullName: e.target.value })} className="px-3 py-2 text-xs border border-black/15 rounded-lg" />
              <input placeholder="Email" value={newLead.email} onChange={(e) => setNewLead({ ...newLead, email: e.target.value })} className="px-3 py-2 text-xs border border-black/15 rounded-lg" />
              <input placeholder="Phone" value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} className="px-3 py-2 text-xs border border-black/15 rounded-lg" />
              <input placeholder="Summary" value={newLead.inquirySummary} onChange={(e) => setNewLead({ ...newLead, inquirySummary: e.target.value })} className="px-3 py-2 text-xs border border-black/15 rounded-lg" />
              <Button type="submit" size="sm">Add Lead</Button>
            </form>

            <div className="bg-white rounded-xl border border-black/10 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F6F7F5] border-b border-black/10">
                  <tr>
                    <th className="p-3">Name</th>
                    <th className="p-3">Contact</th>
                    <th className="p-3">Source</th>
                    <th className="p-3">Stage</th>
                    <th className="p-3">Summary</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {crm.leads.map((l) => (
                    <tr key={l.id} className="border-b border-black/5">
                      <td className="p-3 font-semibold">{l.full_name}</td>
                      <td className="p-3">{l.email || l.phone || '—'}</td>
                      <td className="p-3">{l.source}</td>
                      <td className="p-3">
                        <select
                          value={l.stage}
                          onChange={async (e) => {
                            await apiFetch(`/api/admin/crm/leads/${l.id}`, {
                              method: 'PATCH',
                              bodyJson: { stage: e.target.value },
                            });
                            notify('Lead stage updated.');
                            await loadSectionData('crm');
                          }}
                          className="px-2 py-1 border border-black/15 rounded"
                        >
                          {['new', 'contacted', 'qualified', 'converted', 'lost'].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3 max-w-xs truncate">{l.inquiry_summary || '—'}</td>
                      <td className="p-3">
                        {hasRole(['super_admin', 'admin']) && (
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/crm/leads/${l.id}`, { method: 'DELETE' });
                              notify('Lead deleted.');
                              await loadSectionData('crm');
                            }}
                            className="text-red-600 underline cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-4 rounded-xl border border-black/10 space-y-3">
                <h2 className="font-bold text-sm">Follow-Up Tasks</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch('/api/admin/crm/tasks', {
                      method: 'POST',
                      bodyJson: { leadId: newTask.leadId || undefined, title: newTask.title },
                    });
                    setNewTask({ leadId: '', title: '' });
                    await loadSectionData('crm');
                  }}
                  className="flex gap-2"
                >
                  <input required placeholder="Task title" value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} className="flex-1 px-3 py-1.5 text-xs border border-black/15 rounded-lg" />
                  <Button type="submit" size="sm">Add Task</Button>
                </form>
                {crm.tasks.map((t) => (
                  <div key={t.id} className="flex justify-between text-xs py-1.5 border-b border-black/5">
                    <span>{t.title}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/crm/tasks/${t.id}`, {
                          method: 'PATCH',
                          bodyJson: { status: t.status === 'open' ? 'completed' : 'open' },
                        });
                        await loadSectionData('crm');
                      }}
                      className="underline font-semibold"
                    >
                      {t.status}
                    </button>
                  </div>
                ))}
              </div>

              <div className="bg-white p-4 rounded-xl border border-black/10 space-y-3">
                <h2 className="font-bold text-sm">Interaction Notes & Timeline</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch('/api/admin/crm/notes', {
                      method: 'POST',
                      bodyJson: { leadId: newNote.leadId || undefined, content: newNote.content },
                    });
                    setNewNote({ leadId: '', content: '' });
                    await loadSectionData('crm');
                  }}
                  className="flex gap-2"
                >
                  <input required placeholder="Add internal CRM note..." value={newNote.content} onChange={(e) => setNewNote({ ...newNote, content: e.target.value })} className="flex-1 px-3 py-1.5 text-xs border border-black/15 rounded-lg" />
                  <Button type="submit" size="sm">Log Note</Button>
                </form>
                {crm.activities.slice(0, 6).map((a) => (
                  <div key={a.id} className="text-xs py-1.5 border-b border-black/5 flex justify-between">
                    <span><strong>{a.activity_type}:</strong> {a.summary}</span>
                    <span className="text-[#8B9098]">{formatDate(a.created_at)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'ai' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold">AI Assistant & Knowledge Base</h1>
            {aiData.config && (
              <div className="bg-white p-5 rounded-xl border border-black/10 space-y-3 max-w-xl">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">Provider: {aiData.config.provider} ({aiData.config.model})</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await apiFetch('/api/admin/ai/config', {
                        method: 'PATCH',
                        bodyJson: { ...aiData.config!, enabled: !aiData.config!.enabled },
                      });
                      notify('AI assistant availability updated.');
                      await loadSectionData('ai');
                    }}
                  >
                    {aiData.config.enabled ? 'Disable Chatbot' : 'Enable Chatbot'}
                  </Button>
                </div>
              </div>
            )}
            <div className="bg-white p-5 rounded-xl border border-black/10 space-y-3">
              <h2 className="font-bold text-sm">Knowledge Base Entries ({aiData.knowledgeBase.length})</h2>
              {aiData.knowledgeBase.map((k) => (
                <div key={k.id} className="p-3 rounded-lg bg-[#F6F7F5] text-xs space-y-1">
                  <p className="font-bold">{k.topic} ({k.category})</p>
                  <p className="text-neutral-700">{k.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'promotions' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold">Promotions & Coupons</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/api/admin/promotions', {
                  method: 'POST',
                  bodyJson: {
                    code: newCoupon.code,
                    discountType: newCoupon.discountType,
                    discountValue: Number(newCoupon.discountValue),
                    minOrderInr: Number(newCoupon.minOrderInr),
                  },
                });
                setNewCoupon({ code: '', discountType: 'percentage', discountValue: '10', minOrderInr: '1000' });
                notify('Coupon created.');
                await loadSectionData('promotions');
              }}
              className="bg-white p-4 rounded-xl border border-black/10 flex flex-wrap gap-3"
            >
              <input required placeholder="Code (e.g. SAVE15)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })} className="px-3 py-2 text-xs border border-black/15 rounded-lg" />
              <select value={newCoupon.discountType} onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })} className="px-3 py-2 text-xs border border-black/15 rounded-lg">
                <option value="percentage">Percentage (%)</option>
                <option value="flat_paise">Flat Paise</option>
              </select>
              <input required type="number" placeholder="Value" value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })} className="px-3 py-2 text-xs border border-black/15 rounded-lg w-28" />
              <Button type="submit" size="sm">Create Coupon</Button>
            </form>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {coupons.map((c) => (
                <div key={c.id} className="bg-white p-4 rounded-xl border border-black/10 text-xs space-y-1">
                  <p className="font-bold text-sm">{c.code}</p>
                  <p className="text-[#8B9098]">{c.description || `${c.discount_type}: ${c.discount_value}`}</p>
                  <p>Used: {c.used_count}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'reviews' && (
          <div className="space-y-4">
            <h1 className="text-2xl font-display font-bold">Customer Reviews Moderation</h1>
            {reviews.length === 0 ? (
              <p className="text-xs text-[#8B9098]">No customer reviews submitted yet.</p>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="bg-white p-4 rounded-xl border border-black/10 flex justify-between text-xs">
                  <div>
                    <p className="font-bold">{r.product_name} — {r.author_name} ({r.rating}/5)</p>
                    <p className="text-neutral-700 mt-1">{r.body}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await apiFetch(`/api/admin/reviews/${r.id}`, {
                        method: 'PATCH',
                        bodyJson: { isApproved: r.is_approved !== 1 },
                      });
                      await loadSectionData('reviews');
                    }}
                  >
                    {r.is_approved === 1 ? 'Hide' : 'Approve'}
                  </Button>
                </div>
              ))
            )}
          </div>
        )}

        {section === 'staff' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold">Staff & Role Management</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/api/admin/staff', { method: 'POST', bodyJson: newStaff });
                setNewStaff({ email: '', fullName: '', password: '', role: 'crm_staff' });
                notify('Staff user provisioned.');
                await loadSectionData('staff');
              }}
              className="bg-white p-4 rounded-xl border border-black/10 grid grid-cols-1 sm:grid-cols-5 gap-3"
            >
              <input required type="email" placeholder="Staff Email" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} className="px-3 py-2 text-xs border border-black/15 rounded-lg" />
              <input required placeholder="Full Name" value={newStaff.fullName} onChange={(e) => setNewStaff({ ...newStaff, fullName: e.target.value })} className="px-3 py-2 text-xs border border-black/15 rounded-lg" />
              <input required type="password" placeholder="Password (min 10)" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} className="px-3 py-2 text-xs border border-black/15 rounded-lg" />
              <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })} className="px-3 py-2 text-xs border border-black/15 rounded-lg">
                <option value="admin">Admin</option>
                <option value="crm_staff">CRM Staff</option>
                <option value="order_manager">Order Manager</option>
              </select>
              <Button type="submit" size="sm">Provision Staff</Button>
            </form>
            <div className="bg-white rounded-xl border border-black/10 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F6F7F5] border-b border-black/10">
                  <tr>
                    <th className="p-3">Name</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Roles</th>
                  </tr>
                </thead>
                <tbody>
                  {staffUsers.map((u) => (
                    <tr key={u.id} className="border-b border-black/5">
                      <td className="p-3 font-semibold">{u.full_name}</td>
                      <td className="p-3">{u.email}</td>
                      <td className="p-3">{u.roles.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(section === 'cms' || section === 'settings') && (
          <div className="space-y-4">
            <h1 className="text-2xl font-display font-bold">
              {section === 'cms' ? 'Content Management' : 'Store Settings'}
            </h1>
            {Object.entries(settings).map(([key, val]) => (
              <div key={key} className="bg-white p-4 rounded-xl border border-black/10 space-y-2">
                <p className="font-bold text-xs uppercase tracking-wider text-[#8B9098]">{key}</p>
                <pre className="text-xs bg-[#F6F7F5] p-3 rounded-lg overflow-x-auto">
                  {JSON.stringify(val, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
