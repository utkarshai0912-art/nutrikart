import { Suspense, lazy, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { trackEvent } from './lib/analytics';
import { apiFetch } from './lib/api';
import { RouterProvider, useRouter } from './lib/router';
import type { StorefrontData } from './types';
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { CartDrawer } from './components/layout/CartDrawer';
import { CookieConsentBanner } from './components/layout/CookieConsentBanner';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { MetaTags } from './components/seo/MetaTags';
import { AIChatWidget } from './components/store/AIChatWidget';
import { AccountPage } from './pages/AccountOrdersPage';
import { AuthPage } from './pages/AuthPage';
import { CartPage, CheckoutPage } from './pages/CartCheckoutPage';
import { BrandsPage, CategoriesPage } from './pages/CategoriesBrandsPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PolicyPage } from './pages/PolicyPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';

// Lazy-load Admin Console so storefront visitors do not download admin JS
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function AppShell() {
  const { pathname } = useRouter();
  const [storefront, setStorefront] = useState<StorefrontData | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiOpen, setAiOpen] = useState(false);

  useEffect(() => {
    apiFetch<StorefrontData>('/api/catalog/storefront')
      .then(setStorefront)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    trackEvent('page_view', pathname);
  }, [pathname]);

  const isAdminRoute = pathname.startsWith('/admin');

  let content: React.ReactNode;
  let meta: {
    title: string;
    description: string;
    canonicalPath: string;
    noIndex?: boolean;
  } = {
    title: 'NutriKart — Authorized Indian & Imported Sports Nutrition',
    description:
      'Shop genuine Whey Protein, Creatine, Mass Gainers, Pre-Workouts, Vitamins, and High-Protein Oats from authorized distributors across India.',
    canonicalPath: pathname,
  };

  if (pathname === '/') {
    content = (
      <HomePage storefront={storefront} loading={loading} onOpenAI={() => setAiOpen(true)} />
    );
  } else if (pathname === '/shop') {
    meta = {
      title: 'Shop Supplements — Whey, Creatine & Wellness | NutriKart',
      description:
        'Filter authentic Indian and imported sports nutrition by category, brand, fitness goal, and INR budget.',
      canonicalPath: '/shop',
    };
    content = (
      <ShopPage
        categories={storefront?.categories || []}
        brands={storefront?.brands || []}
      />
    );
  } else if (pathname === '/categories') {
    meta = {
      title: 'Supplement Categories | NutriKart',
      description:
        'Explore Whey Protein, Mass Gainers, Creatine, Pre-Workouts, Amino Acids, Vitamins, and High-Protein Oats on NutriKart.',
      canonicalPath: '/categories',
    };
    content = <CategoriesPage categories={storefront?.categories || []} />;
  } else if (pathname === '/brands') {
    meta = {
      title: 'Authorized Supplement Brands | NutriKart',
      description:
        'Browse MuscleBlaze, Optimum Nutrition, Dymatize, MuscleTech, Pintola, Wellcore, Labrada, and AS-IT-IS on NutriKart.',
      canonicalPath: '/brands',
    };
    content = <BrandsPage brands={storefront?.brands || []} />;
  } else if (pathname.startsWith('/product/')) {
    const slug = pathname.replace('/product/', '').split('/')[0];
    content = <ProductDetailPage slug={slug} />;
  } else if (pathname === '/cart') {
    meta = {
      title: 'Shopping Cart | NutriKart',
      description: 'Review items in your NutriKart cart and apply promo codes.',
      canonicalPath: '/cart',
      noIndex: true,
    };
    content = <CartPage />;
  } else if (pathname === '/checkout') {
    meta = {
      title: 'Checkout | NutriKart',
      description: 'Complete your NutriKart order with Razorpay or Cash on Delivery.',
      canonicalPath: '/checkout',
      noIndex: true,
    };
    content = <CheckoutPage />;
  } else if (pathname === '/account') {
    meta = {
      title: 'Customer Account | NutriKart',
      description: 'Manage your NutriKart profile, orders, addresses, and wishlist.',
      canonicalPath: '/account',
      noIndex: true,
    };
    content = <AccountPage />;
  } else if (pathname === '/orders') {
    meta = {
      title: 'My Orders | NutriKart',
      description: 'Track your NutriKart orders and shipments.',
      canonicalPath: '/orders',
      noIndex: true,
    };
    content = <AccountPage defaultTab="orders" />;
  } else if (pathname === '/login') {
    meta = {
      title: 'Sign In | NutriKart',
      description: 'Sign in to your NutriKart account.',
      canonicalPath: '/login',
      noIndex: true,
    };
    content = <AuthPage mode="login" />;
  } else if (pathname === '/signup') {
    meta = {
      title: 'Create Account | NutriKart',
      description: 'Create a NutriKart customer account.',
      canonicalPath: '/signup',
      noIndex: true,
    };
    content = <AuthPage mode="signup" />;
  } else if (pathname === '/admin') {
    meta = {
      title: 'Admin & CRM Console | NutriKart',
      description: 'NutriKart staff operations console.',
      canonicalPath: '/admin',
      noIndex: true,
    };
    content = (
      <Suspense fallback={<div className="p-10 text-sm text-[#525860]">Loading console...</div>}>
        <AdminPage />
      </Suspense>
    );
  } else if (
    pathname === '/about' ||
    pathname === '/contact' ||
    pathname === '/shipping' ||
    pathname === '/returns' ||
    pathname === '/privacy' ||
    pathname === '/terms'
  ) {
    const titleMap: Record<string, string> = {
      '/about': 'About NutriKart — Authorized Supplement Retailer',
      '/contact': 'Contact NutriKart Support',
      '/shipping': 'Shipping Policy (Pan-India) | NutriKart',
      '/returns': '48-Hour Return & Refund Policy | NutriKart',
      '/privacy': 'Privacy Policy | NutriKart',
      '/terms': 'Terms & Conditions | NutriKart',
    };
    meta = {
      title: titleMap[pathname],
      description: `Read NutriKart's official ${pathname.slice(1)} information and customer guidelines.`,
      canonicalPath: pathname,
    };
    content = (
      <PolicyPage
        page={pathname.slice(1) as 'about' | 'contact' | 'shipping' | 'returns' | 'privacy' | 'terms'}
        storefront={storefront}
      />
    );
  } else {
    meta = {
      title: 'Page Not Found (404) | NutriKart',
      description: 'The requested page could not be found on NutriKart.',
      canonicalPath: pathname,
      noIndex: true,
    };
    content = <NotFoundPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {!pathname.startsWith('/product/') && (
        <MetaTags
          title={meta.title}
          description={meta.description}
          canonicalPath={meta.canonicalPath}
          noIndex={meta.noIndex}
        />
      )}
      {!isAdminRoute && <AnnouncementBar storefront={storefront} />}
      <Navbar categories={storefront?.categories || []} onOpenAI={() => setAiOpen(true)} />
      <main id="main-content" className="flex-1">
        {content}
      </main>
      {!isAdminRoute && <Footer />}
      <CartDrawer />
      {!isAdminRoute && <CookieConsentBanner />}
      {!isAdminRoute && <AIChatWidget open={aiOpen} onOpenChange={setAiOpen} />}
    </div>
  );
}

export function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </RouterProvider>
  );
}
export default App;
