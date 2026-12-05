import React, { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { Button } from '../components/ui/Primitives';

export function NotFoundPage() {
  const { navigate } = useRouter();
  const [query, setQuery] = useState('');

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <section className="nk-wrap py-24 text-center">
      <div className="max-w-2xl mx-auto space-y-6">
        <p className="inline-block px-3.5 py-1 rounded-lg bg-[#111315] text-[#C6F36B] text-xs font-bold tracking-widest uppercase tabular-nums">
          404 · Page Not Found
        </p>
        <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-[#111315] leading-tight">
          We could not find that page.
        </h1>
        <p className="text-sm sm:text-base text-[#525860] max-w-lg mx-auto leading-relaxed">
          The link may have moved or expired. Search our verified supplement catalog or return to
          the NutriKart storefront.
        </p>

        <form onSubmit={onSearch} className="max-w-md mx-auto flex gap-2.5 pt-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#525860] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search whey, creatine, brands..."
              aria-label="Search supplements"
              className="w-full h-11 pl-10 pr-3 text-sm bg-[#F6F7F5] border border-black/15 rounded-xl focus:outline-none focus:bg-white focus:border-[#111315]"
            />
          </div>
          <Button type="submit" size="md">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-center gap-5 pt-3">
          <Button variant="lime" size="lg" onClick={() => navigate('/shop')}>
            Shop Supplements
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Link
            to="/"
            className="nk-link text-sm font-semibold text-[#111315] py-2"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    </section>
  );
}
