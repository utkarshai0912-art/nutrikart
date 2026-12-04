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
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-6">
      <p className="inline-block px-3 py-1 rounded-full bg-[#111315] text-[#C6F36B] text-xs font-bold tracking-wider uppercase">
        404 · Page Not Found
      </p>
      <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-[#111315]">
        We could not find that page.
      </h1>
      <p className="text-sm sm:text-base text-[#525860] max-w-lg mx-auto leading-relaxed">
        The link may have moved or expired. Search our verified supplement catalog or head back to
        the storefront.
      </p>

      <form onSubmit={onSearch} className="max-w-md mx-auto flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#525860] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search whey, creatine, brands..."
            aria-label="Search supplements"
            className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#F6F7F5] border border-black/15 rounded-xl"
          />
        </div>
        <Button type="submit">Search</Button>
      </form>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Button variant="lime" size="lg" onClick={() => navigate('/shop')}>
          Shop Supplements
          <ArrowRight className="w-4 h-4" />
        </Button>
        <Link to="/" className="text-sm font-semibold text-[#111315] underline underline-offset-4 px-3 py-2">
          Return to Homepage
        </Link>
      </div>
    </section>
  );
}
