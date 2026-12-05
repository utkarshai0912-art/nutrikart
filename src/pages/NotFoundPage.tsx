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
        <p className="inline-block px-3.5 py-1 rounded bg-[#1E604A] text-white text-xs font-bold tracking-widest uppercase tabular-nums">
          404 · Page Not Found
        </p>
        <h1 className="text-3xl sm:text-5xl font-display font-bold text-[#111111] leading-tight">
          We could not find that page.
        </h1>
        <p className="text-sm sm:text-base text-[#555555] max-w-lg mx-auto leading-relaxed">
          The link may have moved or expired. Search our verified supplement catalog or return to
          the NutriKart storefront.
        </p>

        <form onSubmit={onSearch} className="max-w-md mx-auto flex gap-2.5 pt-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#555555] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search whey, creatine, brands..."
              aria-label="Search supplements"
              className="w-full h-11 pl-10 pr-3 text-sm bg-[#F7F7F7] border border-[#E5E5E5] rounded-lg focus:outline-none focus:bg-white focus:border-[#1E604A]"
            />
          </div>
          <Button type="submit" size="md">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-center gap-5 pt-3">
          <Button variant="primary" size="lg" onClick={() => navigate('/shop')}>
            Shop Supplements
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Link
            to="/"
            className="text-sm font-semibold text-[#1E604A] hover:underline py-2"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    </section>
  );
}
