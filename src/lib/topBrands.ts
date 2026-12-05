import type { Brand } from '../types';

export interface TopBrandStripItem {
  key: string;
  name: string;
  logoUrl: string;
  to: string;
  origin: string;
  isStocked: boolean;
}

export interface PartnerBrandShowcaseItem {
  slug: string;
  name: string;
  origin_country: string;
  focus: string;
  logo_url: string;
}

export const PARTNER_BRAND_SHOWCASE: PartnerBrandShowcaseItem[] = [
  {
    slug: 'alpino',
    name: 'Alpino',
    origin_country: 'India',
    focus: 'High-protein super oats, natural peanut butter, and daily fitness foods.',
    logo_url: '/images/brands/brand-alpino.webp',
  },
  {
    slug: 'myfitness',
    name: 'MyFitness',
    origin_country: 'India',
    focus: 'Chocolate & crunchy peanut butter spreads crafted for athletes.',
    logo_url: '/images/brands/brand-myfitness.webp',
  },
  {
    slug: 'avvatar',
    name: 'Avvatar',
    origin_country: 'India',
    focus: '100% vegetarian whey protein crafted from fresh cow milk in India.',
    logo_url: '/images/brands/brand-avvatar.webp',
  },
  {
    slug: 'gnc',
    name: 'GNC Live Well',
    origin_country: 'USA',
    focus: 'Pro Performance whey, L-carnitine, fish oil, and daily multivitamins.',
    logo_url: '/images/brands/brand-gnc.webp',
  },
  {
    slug: 'doctors-choice',
    name: "Doctor's Choice",
    origin_country: 'India',
    focus: 'ISO Pro whey, mass gainers, and high-protein breakfast oats.',
    logo_url: '/images/brands/brand-doctorschoice.webp',
  },
  {
    slug: 'dexter-jackson',
    name: 'Dexter Jackson',
    origin_country: 'USA',
    focus: 'Black Series hydrolyzed isolate, casein, and strength formulas.',
    logo_url: '/images/brands/brand-dexterjackson.webp',
  },
];

/**
 * Merges live catalog brands with additional NutriKart storefront top brands
 * so the running top-brand marquee reflects live Admin edits alongside partner logos.
 */
export function buildTopBrandStripItems(dbBrands: Brand[]): TopBrandStripItem[] {
  const seen = new Set<string>();
  const items: TopBrandStripItem[] = [];

  for (const b of dbBrands) {
    if (!b.logo_url) continue;
    seen.add(b.slug);
    items.push({
      key: b.slug,
      name: b.name,
      logoUrl: b.logo_url,
      to: `/shop?brand=${encodeURIComponent(b.slug)}`,
      origin: b.origin_country || 'Authorized',
      isStocked: true,
    });
  }

  for (const p of PARTNER_BRAND_SHOWCASE) {
    if (seen.has(p.slug)) continue;
    seen.add(p.slug);
    items.push({
      key: p.slug,
      name: p.name,
      logoUrl: p.logo_url,
      to: '/brands#partner-brands',
      origin: p.origin_country,
      isStocked: false,
    });
  }

  return items;
}
