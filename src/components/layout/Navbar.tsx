import { useState } from 'react';
import {
  Bot,
  ChevronDown,
  Heart,
  LayoutGrid,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { Link, useRouter } from '../../lib/router';
import type { Category } from '../../types';

const SUBNAV_ITEMS = [
  { label: 'Protein', to: '/shop?category=whey-protein' },
  { label: 'Creatine', to: '/shop?category=creatine' },
  { label: 'Pre-Workout', to: '/shop?category=pre-workout' },
  { label: 'Vitamins', to: '/shop?category=vitamins-wellness' },
  { label: 'Mass Gainer', to: '/shop?category=mass-gainer' },
  { label: 'Oats & Muesli', to: '/shop?category=oats-muesli' },
  { label: 'Offers', to: '/shop?onSale=true' },
];

export function Navbar({
  categories = [],
  onOpenAI,
}: {
  categories?: Category[];
  onOpenAI: () => void;
}) {
  const { user, hasStaffAccess } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const { pathname, search, navigate } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#050807] text-white border-b border-white/10">
      {/* Main Header Row */}
      <div className="nk-wrap h-[72px] flex items-center justify-between gap-4 lg:gap-8">
        <Link to="/" className="flex items-center gap-2.5 shrink-0 min-h-[44px]">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#39F06A] to-[#16C75A] text-[#050807] flex items-center justify-center font-display font-black text-lg tracking-tighter shadow-sm">
            N
          </span>
          <div className="leading-tight">
            <span className="block font-display font-extrabold text-xl tracking-tight text-white">
              NutriKart
            </span>
            <span className="block text-[10px] font-medium tracking-wide text-[#A7B0AA]">
              Fuel Your Best
            </span>
          </div>
        </Link>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl relative">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search for Protein, Creatine, Pre-Workout..."
            aria-label="Search supplements"
            className="w-full h-11 pl-5 pr-12 text-sm bg-white text-[#050807] placeholder:text-[#525860] rounded-full border border-transparent focus:outline-none focus:ring-2 focus:ring-[#39F06A]"
          />
          <button
            type="submit"
            aria-label="Submit search"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[#050807] hover:bg-[#F5F7F5] transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'Account' : 'Sign in'}
            className="hidden sm:flex items-center gap-2 px-2 py-1.5 rounded-xl text-white hover:text-[#39F06A] transition-colors"
          >
            <User className="w-5 h-5" />
            <div className="hidden lg:block leading-tight text-left">
              <span className="block text-xs font-semibold">
                {user ? user.fullName.split(' ')[0] : 'Account'}
              </span>
              <span className="block text-[10px] text-[#A7B0AA]">
                {user ? 'Profile & Orders' : 'Sign In'}
              </span>
            </div>
          </Link>

          <Link
            to="/account?tab=wishlist"
            aria-label="Wishlist"
            className="hidden sm:flex flex-col items-center justify-center px-2 py-1 rounded-xl text-white hover:text-[#39F06A] transition-colors"
          >
            <Heart className="w-5 h-5" />
            <span className="hidden lg:block text-[10px] text-[#A7B0AA] mt-0.5">Wishlist</span>
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Shopping cart"
            className="relative flex flex-col items-center justify-center px-2 py-1 rounded-xl text-white hover:text-[#39F06A] transition-colors cursor-pointer"
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5" />
              <span className="tabular-nums absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#39F06A] text-[#050807] text-[10px] font-extrabold flex items-center justify-center">
                {cart?.itemCount ?? 0}
              </span>
            </div>
            <span className="hidden lg:block text-[10px] text-[#A7B0AA] mt-0.5">Cart</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-white hover:bg-white/10 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Category Sub-Navigation Bar */}
      <div className="hidden lg:block bg-[#101713] border-t border-white/10">
        <div className="nk-wrap h-12 flex items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div
              className="relative"
              onMouseEnter={() => setCatMenuOpen(true)}
              onMouseLeave={() => setCatMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatMenuOpen((v) => !v)}
                aria-expanded={catMenuOpen}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#0C8A3E] hover:bg-[#16C75A] hover:text-[#050807] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>All Categories</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {catMenuOpen && (
                <div className="absolute left-0 top-full pt-1.5 w-64 z-50">
                  <div className="bg-white text-[#050807] rounded-xl shadow-2xl border border-black/10 p-2 space-y-0.5">
                    {categories.length > 0 ? (
                      categories.map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/shop?category=${cat.slug}`}
                          onClick={() => setCatMenuOpen(false)}
                          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold hover:bg-[#F5F7F5] hover:text-[#064E2B] transition-colors"
                        >
                          <span>{cat.name}</span>
                          <span className="text-[11px] text-[#525860] tabular-nums">
                            {cat.product_count ?? 0}
                          </span>
                        </Link>
                      ))
                    ) : (
                      <Link
                        to="/categories"
                        onClick={() => setCatMenuOpen(false)}
                        className="block px-3 py-2 rounded-lg text-xs font-semibold hover:bg-[#F5F7F5]"
                      >
                        Browse All Categories
                      </Link>
                    )}
                    <div className="pt-1 mt-1 border-t border-black/10">
                      <Link
                        to="/brands"
                        onClick={() => setCatMenuOpen(false)}
                        className="block px-3 py-2 rounded-lg text-xs font-bold text-[#064E2B] hover:bg-[#F5F7F5]"
                      >
                        Explore All Brands →
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <nav className="flex items-center gap-5" aria-label="Category navigation">
              {SUBNAV_ITEMS.map((item) => {
                const active = `${pathname}${search}` === item.to;
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`text-xs font-medium transition-colors whitespace-nowrap ${
                      active ? 'text-[#39F06A] font-semibold' : 'text-neutral-200 hover:text-[#39F06A]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                to="/brands"
                className={`text-xs font-medium transition-colors whitespace-nowrap ${
                  pathname === '/brands'
                    ? 'text-[#39F06A] font-semibold'
                    : 'text-neutral-200 hover:text-[#39F06A]'
                }`}
              >
                Brands
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenAI}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#39F06A] hover:text-white transition-colors cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5" aria-hidden="true" />
              <span>AI Stack Assistant</span>
            </button>
            <span className="text-white/20" aria-hidden="true">
              |
            </span>
            <Link
              to="/admin"
              className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
                hasStaffAccess
                  ? 'text-[#39F06A]'
                  : 'text-[#A7B0AA] hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#101713] px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search whey, creatine, brands..."
              className="w-full h-11 pl-4 pr-10 text-sm bg-white text-[#050807] rounded-xl"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#050807]"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/shop"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#0C8A3E] text-white text-sm font-semibold flex items-center"
            >
              All Supplements
            </Link>
            {SUBNAV_ITEMS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#050807] border border-white/10 text-sm font-medium text-white flex items-center"
              >
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAI();
              }}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#39F06A] text-[#050807] text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              AI Assistant
            </button>
            <Link
              to={user ? '/account' : '/login'}
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#050807] border border-white/10 text-white text-sm font-semibold flex items-center gap-2"
            >
              <User className="w-4 h-4 text-[#39F06A]" />
              {user ? 'My Account' : 'Sign In'}
            </Link>
            <Link
              to="/account?tab=wishlist"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#050807] border border-white/10 text-white text-sm font-semibold flex items-center gap-2"
            >
              <Heart className="w-4 h-4 text-[#39F06A]" />
              Wishlist
            </Link>
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#064E2B] text-white text-sm font-semibold flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-[#39F06A]" />
              Admin Portal
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
