import { useState } from 'react';
import { Bot, Heart, Menu, Search, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { Link, useRouter } from '../../lib/router';

export function Navbar({ onOpenAI }: { onOpenAI: () => void }) {
  const { user, hasStaffAccess } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const { pathname, search, navigate } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    setMobileOpen(false);
  };

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Shop', to: '/shop' },
    { label: 'Categories', to: '/categories' },
    { label: 'Brands', to: '/brands' },
    { label: 'Offers', to: '/shop?onSale=true' },
  ];

  const isNavActive = (to: string) => {
    if (to.includes('?')) {
      return `${pathname}${search}` === to;
    }
    return pathname === to && !search.includes('onSale=true');
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-black/10">
      <div className="nk-wrap h-[72px] flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 min-h-[44px]">
            <span className="w-8 h-8 rounded-lg bg-[#111315] text-[#C6F36B] flex items-center justify-center font-display font-extrabold text-sm tracking-tight">
              NK
            </span>
            <span className="font-display font-extrabold text-lg tracking-tight text-[#111315]">
              NutriKart
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6" aria-label="Primary">
            {navLinks.map((item) => {
              const active = isNavActive(item.to);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`nk-link py-2 text-sm font-semibold tracking-tight transition-colors ${
                    active ? 'text-[#111315]' : 'text-[#525860] hover:text-[#111315]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xs lg:max-w-sm relative">
          <Search
            className="w-4 h-4 text-[#525860] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search whey, creatine, brands..."
            aria-label="Search supplements"
            className="w-full h-10 pl-10 pr-3.5 text-sm bg-[#F6F7F5] border border-black/10 rounded-xl placeholder:text-[#525860] focus:outline-none focus:bg-white focus:border-[#111315] transition-colors"
          />
        </form>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onOpenAI}
            className="nk-btn hidden sm:inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl bg-[#111315] text-white text-xs font-semibold hover:bg-[#1A1D21] cursor-pointer"
          >
            <Bot className="w-4 h-4 text-[#C6F36B]" aria-hidden="true" />
            <span>AI Stack</span>
          </button>

          <Link
            to="/admin"
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
              hasStaffAccess
                ? 'bg-[#C6F36B]/50 text-[#111315] hover:bg-[#C6F36B]'
                : 'text-[#525860] hover:bg-[#F6F7F5] hover:text-[#111315]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Admin</span>
          </Link>

          <Link
            to="/account?tab=wishlist"
            aria-label="Wishlist"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#111315] hover:bg-[#F6F7F5] transition-colors"
          >
            <Heart className="w-5 h-5" />
          </Link>

          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'Account' : 'Sign in'}
            className="px-2 min-w-[40px] min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl text-[#111315] hover:bg-[#F6F7F5] transition-colors"
          >
            <User className="w-5 h-5" />
            <span className="hidden xl:inline text-xs font-semibold">
              {user ? user.fullName.split(' ')[0] : 'Sign in'}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Shopping cart"
            className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#111315] hover:bg-[#F6F7F5] transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5" />
            {(cart?.itemCount ?? 0) > 0 && (
              <span className="tabular-nums absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C6F36B] text-[#111315] text-[10px] font-extrabold flex items-center justify-center border border-[#111315]">
                {cart?.itemCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#111315] hover:bg-[#F6F7F5] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-black/10 bg-white px-5 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-[#525860] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products or brands..."
              className="w-full h-11 pl-10 pr-3 text-sm bg-[#F6F7F5] border border-black/10 rounded-xl"
            />
          </form>
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F6F7F5] text-sm font-semibold text-[#111315] flex items-center"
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
              className="min-h-[44px] px-3.5 rounded-xl bg-[#111315] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Bot className="w-4 h-4 text-[#C6F36B]" />
              AI Stack
            </button>
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#C6F36B] text-[#111315] text-sm font-semibold flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Panel
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
