import { useState } from 'react';
import {
  Bot,
  ChevronDown,
  ChevronRight,
  Heart,
  LayoutGrid,
  MapPin,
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
  { label: 'Whey Protein', to: '/shop?category=whey-protein' },
  { label: 'Creatine', to: '/shop?category=creatine' },
  { label: 'Pre-Workout', to: '/shop?category=pre-workout' },
  { label: 'Mass Gainers', to: '/shop?category=mass-gainer' },
  { label: 'Vitamins & Wellness', to: '/shop?category=vitamins-wellness' },
  { label: 'Oats & Muesli', to: '/shop?category=oats-muesli' },
  { label: 'Deals & Offers', to: '/shop?onSale=true' },
];

const MEGA_GOALS = [
  { label: 'Muscle Gain', to: '/shop?goal=Muscle%20Gain' },
  { label: 'Strength & Performance', to: '/shop?goal=Strength%20%26%20Performance' },
  { label: 'Fat Loss & Lean', to: '/shop?goal=Fat%20Loss' },
  { label: 'Recovery & Performance', to: '/shop?goal=Recovery%20%26%20Performance' },
  { label: 'Immunity & Wellness', to: '/shop?goal=Immunity%20%26%20Wellness' },
];

const MEGA_BRANDS = [
  { label: 'MuscleBlaze', to: '/shop?brand=muscleblaze' },
  { label: 'Optimum Nutrition', to: '/shop?brand=optimum-nutrition' },
  { label: 'Dymatize', to: '/shop?brand=dymatize' },
  { label: 'MuscleTech', to: '/shop?brand=muscletech' },
  { label: 'Wellcore', to: '/shop?brand=wellcore' },
  { label: 'Pintola', to: '/shop?brand=pintola' },
];

export function Navbar({
  categories = [],
  onOpenAI,
}: {
  categories?: Category[];
  onOpenAI: () => void;
}) {
  const { user } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const { pathname, search, navigate } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white text-[#111111] border-b border-[#E5E5E5] shadow-[0_2px_10px_rgba(17,17,17,0.05)]">
      {/* Desktop Main Header Row */}
      <div className="nk-wrap h-[64px] lg:h-[74px] flex items-center justify-between gap-4 lg:gap-6">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#111111] hover:bg-[#F7F7F7] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2 shrink-0 min-h-[44px]">
            <img
              src="/images/nutrikart-logo.png"
              alt="NutriKart Logo"
              loading="eager"
              decoding="async"
              width={150}
              height={36}
              className="h-7 sm:h-9 w-auto object-contain"
            />
          </Link>

          <Link
            to="/shipping"
            className="hidden xl:inline-flex items-center gap-1.5 pl-4 ml-2 border-l border-[#E5E5E5] text-xs text-[#555555] hover:text-[#1E604A] transition-colors"
          >
            <MapPin className="w-4 h-4 text-[#1E604A] shrink-0" aria-hidden="true" />
            <div className="leading-tight">
              <span className="block text-[10px] font-medium text-[#555555]">Delivering</span>
              <span className="block text-xs font-bold text-[#111111]">Pan-India</span>
            </div>
          </Link>
        </div>

        {/* Desktop Centered Nutrabay-Style Search Bar */}
        <form onSubmit={handleSearch} className="hidden lg:flex flex-1 max-w-2xl relative">
          <div className="flex w-full h-11 rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] focus-within:bg-white focus-within:border-[#1E604A] focus-within:shadow-[0_2px_10px_rgba(30,96,74,0.12)] overflow-hidden transition-colors">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search for Whey Protein, Creatine, Pre-Workout, Brands..."
              aria-label="Search supplements"
              className="flex-1 min-w-0 h-full pl-4 pr-3 text-sm bg-transparent text-[#111111] placeholder:text-[#555555] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="px-4 h-full bg-[#1E604A] hover:bg-[#164837] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'Account' : 'Sign in'}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[#111111] hover:bg-[#F7F7F7] hover:text-[#1E604A] transition-colors"
          >
            <User className="w-5 h-5" aria-hidden="true" />
            <div className="hidden md:block leading-tight text-left">
              <span className="block text-[10px] font-medium text-[#555555]">
                {user ? 'Hello,' : 'Sign In'}
              </span>
              <span className="block text-xs font-bold">
                {user ? user.fullName.split(' ')[0] : 'Account'}
              </span>
            </div>
          </Link>

          <Link
            to="/account?tab=wishlist"
            aria-label="Wishlist"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[#111111] hover:bg-[#F7F7F7] hover:text-[#1E604A] transition-colors"
          >
            <Heart className="w-5 h-5" aria-hidden="true" />
            <span className="hidden xl:block text-xs font-semibold">Wishlist</span>
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Shopping cart"
            className="relative flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[#111111] hover:bg-[#F7F7F7] hover:text-[#1E604A] transition-colors cursor-pointer"
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5" aria-hidden="true" />
              <span className="tabular-nums absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1E604A] text-white text-[10px] font-bold flex items-center justify-center">
                {cart?.itemCount ?? 0}
              </span>
            </div>
            <span className="hidden md:block text-xs font-bold">Cart</span>
          </button>
        </div>
      </div>

      {/* Mobile Nutrabay-Style Dedicated Search Bar Row */}
      <div className="lg:hidden px-4 pb-3 bg-white">
        <form onSubmit={handleSearch} className="flex h-10 rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] focus-within:bg-white focus-within:border-[#1E604A] overflow-hidden">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search Whey, Creatine, Brands..."
            aria-label="Mobile supplement search"
            className="flex-1 min-w-0 h-full pl-3.5 pr-2 text-sm bg-transparent text-[#111111] placeholder:text-[#555555] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search supplements"
            className="px-3.5 h-full bg-[#1E604A] text-white flex items-center justify-center cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Desktop Secondary Navigation Bar + Mega Menu */}
      <div className="hidden lg:block bg-white border-t border-[#E5E5E5] relative">
        <div className="nk-wrap h-12 flex items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div
              className="relative"
              onMouseEnter={() => setMegaOpen(true)}
              onMouseLeave={() => setMegaOpen(false)}
            >
              <button
                type="button"
                onClick={() => setMegaOpen((v) => !v)}
                aria-expanded={megaOpen}
                className="inline-flex items-center gap-2 whitespace-nowrap px-3.5 py-1.5 rounded-lg bg-[#1E604A] hover:bg-[#164837] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>All Categories</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {megaOpen && (
                <div className="absolute left-0 top-full pt-1 w-[760px] z-50">
                  <div className="bg-white text-[#111111] rounded-xl shadow-[0_14px_38px_rgba(17,17,17,0.12)] border border-[#E5E5E5] p-6 grid grid-cols-12 gap-6">
                    <div className="col-span-4 border-r border-[#E5E5E5] pr-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E604A] mb-3">
                        Shop By Category
                      </p>
                      <ul className="space-y-1">
                        {categories.length > 0 ? (
                          categories.map((cat) => (
                            <li key={cat.id}>
                              <Link
                                to={`/shop?category=${cat.slug}`}
                                onClick={() => setMegaOpen(false)}
                                className="flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium text-[#111111] hover:bg-[#EAF4F0] hover:text-[#1E604A] transition-colors"
                              >
                                <span>{cat.name}</span>
                                <span className="text-[11px] text-[#555555] tabular-nums">
                                  {cat.product_count ?? 0}
                                </span>
                              </Link>
                            </li>
                          ))
                        ) : (
                          <li>
                            <Link
                              to="/categories"
                              onClick={() => setMegaOpen(false)}
                              className="block px-2.5 py-1.5 text-xs font-medium text-[#111111] hover:text-[#1E604A]"
                            >
                              Browse All Categories
                            </Link>
                          </li>
                        )}
                      </ul>
                    </div>

                    <div className="col-span-4 border-r border-[#E5E5E5] pr-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E604A] mb-3">
                        Shop By Fitness Goal
                      </p>
                      <ul className="space-y-1.5">
                        {MEGA_GOALS.map((goal) => (
                          <li key={goal.label}>
                            <Link
                              to={goal.to}
                              onClick={() => setMegaOpen(false)}
                              className="flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium text-[#111111] hover:bg-[#EAF4F0] hover:text-[#1E604A] transition-colors"
                            >
                              <span>{goal.label}</span>
                              <ChevronRight className="w-3.5 h-3.5 text-[#555555]" />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="col-span-4 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E604A] mb-3">
                          Authorized Brands
                        </p>
                        <ul className="space-y-1">
                          {MEGA_BRANDS.map((b) => (
                            <li key={b.label}>
                              <Link
                                to={b.to}
                                onClick={() => setMegaOpen(false)}
                                className="block px-2 py-1 rounded text-xs font-medium text-[#111111] hover:bg-[#EAF4F0] hover:text-[#1E604A] transition-colors"
                              >
                                {b.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <Link
                        to="/brands"
                        onClick={() => setMegaOpen(false)}
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#1E604A] hover:underline"
                      >
                        <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                        <span>View All Brands</span>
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
                    className={`text-xs font-semibold transition-colors whitespace-nowrap py-3 border-b-2 ${
                      active
                        ? 'text-[#1E604A] border-[#1E604A]'
                        : 'text-[#111111] border-transparent hover:text-[#1E604A]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                to="/brands"
                className={`text-xs font-semibold transition-colors whitespace-nowrap py-3 border-b-2 ${
                  pathname === '/brands'
                    ? 'text-[#1E604A] border-[#1E604A]'
                    : 'text-[#111111] border-transparent hover:text-[#1E604A]'
                }`}
              >
                Brands
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAI}
              className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-lg bg-[#EAF4F0] text-[#1E604A] hover:bg-[#1E604A] hover:text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>AI Stack Assistant</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E5E5E5] bg-white px-4 py-4 space-y-3 shadow-lg">
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/shop"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] px-3.5 rounded-lg bg-[#1E604A] text-white text-xs font-bold flex items-center"
            >
              All Supplements
            </Link>
            <Link
              to="/brands"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] px-3.5 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] text-[#111111] text-xs font-semibold flex items-center"
            >
              Authorized Brands
            </Link>
            {SUBNAV_ITEMS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="min-h-[44px] px-3.5 rounded-lg bg-white border border-[#E5E5E5] text-xs font-medium text-[#111111] hover:border-[#1E604A] flex items-center"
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
              className="min-h-[44px] px-3.5 rounded-lg bg-[#EAF4F0] text-[#1E604A] text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              AI Assistant
            </button>
            <Link
              to={user ? '/account' : '/login'}
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] px-3.5 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] text-[#111111] text-xs font-semibold flex items-center gap-2"
            >
              <User className="w-4 h-4 text-[#1E604A]" />
              {user ? 'My Account' : 'Sign In'}
            </Link>
            <Link
              to="/account?tab=wishlist"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] px-3.5 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] text-[#111111] text-xs font-semibold flex items-center gap-2"
            >
              <Heart className="w-4 h-4 text-[#1E604A]" />
              Wishlist
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
