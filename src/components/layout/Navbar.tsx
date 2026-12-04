import { useState } from 'react';
import { Bot, Heart, Menu, Search, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { Link, useRouter } from '../../lib/router';

export function Navbar({ onOpenAI }: { onOpenAI: () => void }) {
  const { user, hasStaffAccess } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const { pathname, navigate } = useRouter();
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

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-black/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-8 h-8 rounded-lg bg-[#111315] text-[#C6F36B] flex items-center justify-center font-display font-extrabold text-sm">
              NK
            </span>
            <span className="font-display font-extrabold text-lg tracking-tight text-[#111315]">
              NutriKart
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary">
            {navLinks.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#111315] text-white'
                      : 'text-[#111315]/80 hover:bg-[#F6F7F5] hover:text-[#111315]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-sm relative">
          <Search
            className="w-4 h-4 text-[#525860] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search whey, creatine, brands..."
            aria-label="Search supplements"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F6F7F5] border border-black/10 rounded-lg focus:outline-none focus:border-[#111315]"
          />
        </form>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenAI}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#111315] text-white text-xs font-semibold hover:bg-[#1A1D21] cursor-pointer"
          >
            <Bot className="w-4 h-4 text-[#C6F36B]" aria-hidden="true" />
            <span>AI Assistant</span>
          </button>

          <Link
            to="/admin"
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              hasStaffAccess
                ? 'bg-[#C6F36B]/40 text-[#111315] hover:bg-[#C6F36B]/70'
                : 'text-[#525860] hover:bg-[#F6F7F5] hover:text-[#111315]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Admin</span>
          </Link>

          <Link
            to="/account?tab=wishlist"
            aria-label="Wishlist"
            className="p-2 rounded-lg text-[#111315] hover:bg-[#F6F7F5]"
          >
            <Heart className="w-5 h-5" />
          </Link>

          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'Account' : 'Sign in'}
            className="p-2 rounded-lg text-[#111315] hover:bg-[#F6F7F5] flex items-center gap-1.5"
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
            className="relative p-2 rounded-lg text-[#111315] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5" />
            {(cart?.itemCount ?? 0) > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C6F36B] text-[#111315] text-[11px] font-bold flex items-center justify-center border border-[#111315]">
                {cart?.itemCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            className="lg:hidden p-2 rounded-lg text-[#111315] hover:bg-[#F6F7F5] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-black/10 bg-white px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-[#525860] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products or brands..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F6F7F5] border border-black/10 rounded-lg"
            />
          </form>
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg bg-[#F6F7F5] text-sm font-medium text-[#111315]"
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
              className="px-3 py-2.5 rounded-lg bg-[#111315] text-white text-sm font-semibold flex items-center gap-2"
            >
              <Bot className="w-4 h-4 text-[#C6F36B]" />
              AI Assistant
            </button>
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-lg bg-[#C6F36B] text-[#111315] text-sm font-semibold"
            >
              Admin Panel
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
