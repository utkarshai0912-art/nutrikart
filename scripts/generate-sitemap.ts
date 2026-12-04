import fs from 'node:fs';
import path from 'node:path';
import { getDb, runMigrations, closeDb } from '../server/db/sqlite.js';

runMigrations();
const db = getDb();
const baseUrl = 'https://www.nutrikart.co.in';

const staticRoutes = [
  { path: '/', priority: '1.0' },
  { path: '/shop', priority: '0.9' },
  { path: '/categories', priority: '0.8' },
  { path: '/brands', priority: '0.8' },
  { path: '/about', priority: '0.6' },
  { path: '/contact', priority: '0.6' },
  { path: '/shipping', priority: '0.5' },
  { path: '/returns', priority: '0.5' },
  { path: '/privacy', priority: '0.4' },
  { path: '/terms', priority: '0.4' },
];

const products = db
  .prepare('SELECT slug, updated_at FROM products WHERE is_published = 1')
  .all() as Array<{ slug: string; updated_at: string }>;
const categories = db
  .prepare('SELECT slug FROM categories WHERE is_active = 1')
  .all() as Array<{ slug: string }>;
const brands = db
  .prepare('SELECT slug FROM brands WHERE is_active = 1')
  .all() as Array<{ slug: string }>;

const urls = [
  ...staticRoutes.map(
    (u) => `  <url><loc>${baseUrl}${u.path}</loc><priority>${u.priority}</priority></url>`
  ),
  ...categories.map(
    (c) => `  <url><loc>${baseUrl}/shop?category=${c.slug}</loc><priority>0.7</priority></url>`
  ),
  ...brands.map(
    (b) => `  <url><loc>${baseUrl}/shop?brand=${b.slug}</loc><priority>0.7</priority></url>`
  ),
  ...products.map(
    (p) =>
      `  <url><loc>${baseUrl}/product/${p.slug}</loc><lastmod>${p.updated_at.slice(
        0,
        10
      )}</lastmod><priority>0.8</priority></url>`
  ),
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
  '\n'
)}\n</urlset>\n`;

fs.writeFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), xml);
closeDb();
console.log(`Generated public/sitemap.xml with ${urls.length} URLs.`);
