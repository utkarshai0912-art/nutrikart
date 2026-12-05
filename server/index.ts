import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { getDb, runMigrations } from './db/sqlite.js';
import { attachAuth } from './middleware/auth.js';
import { adminRouter } from './routes/admin.js';
import { aiRouter } from './routes/ai.js';
import { analyticsRouter } from './routes/analytics.js';
import { authRouter } from './routes/auth.js';
import { cartRouter } from './routes/cart.js';
import { catalogRouter } from './routes/catalog.js';
import { ordersRouter } from './routes/orders.js';
import { wishlistRouter } from './routes/wishlist.js';
import { seedDatabase } from '../scripts/seed-db.js';

export function createApp() {
  runMigrations();
  const app = express();
  app.set('trust proxy', 1);

  // Force HTTPS in production (respects X-Forwarded-Proto behind TLS proxy)
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!config.forceHttps) {
      next();
      return;
    }

    const host = (req.headers.host || '').split(':')[0].toLowerCase();
    const isLocalhost = host === 'localhost' || host === '127.0.0.1';
    const forceLocal = process.env.FORCE_HTTPS_LOCALHOST === 'true';

    const proto =
      typeof req.headers['x-forwarded-proto'] === 'string'
        ? req.headers['x-forwarded-proto'].split(',')[0].trim().toLowerCase()
        : req.secure
        ? 'https'
        : 'http';

    if (proto !== 'https' && (!isLocalhost || forceLocal)) {
      if (req.method === 'GET' || req.method === 'HEAD') {
        res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
        return;
      }
      res.status(426).json({ error: 'HTTPS is required for this endpoint.' });
      return;
    }

    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
  });

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      hsts: config.forceHttps ? { maxAge: 31536000, includeSubDomains: true } : false,
    })
  );

  app.use(
    cors({
      origin: [config.clientUrl, config.appUrl, 'http://localhost:5173', 'http://localhost:3001'],
      credentials: true,
    })
  );

  app.use('/api/admin/uploads', express.json({ limit: '8mb' }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(attachAuth);

  // CSRF / Origin guard on state-changing API requests from browsers
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
      const origin = req.headers.origin;
      if (origin) {
        const reqHost = req.headers.host || '';
        const sameOriginHttp = `http://${reqHost}`;
        const sameOriginHttps = `https://${reqHost}`;
        const allowed = new Set([
          sameOriginHttp,
          sameOriginHttps,
          config.clientUrl,
          config.appUrl,
          'http://localhost:5173',
          'http://localhost:3001',
          'http://127.0.0.1:5173',
          'http://127.0.0.1:3001',
        ]);
        if (!allowed.has(origin)) {
          res.status(403).json({ error: 'Cross-site request origin blocked.' });
          return;
        }
      }
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'nutrikart-api', timestamp: new Date().toISOString() });
  });

  // Dynamic XML Sitemap backed by live database catalog
  app.get('/sitemap.xml', (_req, res) => {
    const db = getDb();
    const baseUrl = 'https://www.nutrikart.co.in';
    const staticPaths = [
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

    const productRows = db
      .prepare('SELECT slug, updated_at FROM products WHERE is_published = 1')
      .all() as Array<{ slug: string; updated_at: string }>;
    const catRows = db
      .prepare('SELECT slug FROM categories WHERE is_active = 1')
      .all() as Array<{ slug: string }>;
    const brandRows = db
      .prepare('SELECT slug FROM brands WHERE is_active = 1')
      .all() as Array<{ slug: string }>;

    const urls = [
      ...staticPaths.map(
        (u) => `  <url><loc>${baseUrl}${u.path}</loc><priority>${u.priority}</priority></url>`
      ),
      ...catRows.map(
        (c) => `  <url><loc>${baseUrl}/shop?category=${c.slug}</loc><priority>0.7</priority></url>`
      ),
      ...brandRows.map(
        (b) => `  <url><loc>${baseUrl}/shop?brand=${b.slug}</loc><priority>0.7</priority></url>`
      ),
      ...productRows.map(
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
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

  app.use('/api/auth', authRouter);
  app.use('/api/catalog', catalogRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/wishlist', wishlistRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/admin', adminRouter);

  // 301 Permanent Redirects from legacy Shopify URLs to rebuilt NutriKart routes
  const legacyExactRedirects: Record<string, string> = {
    '/collections': '/categories',
    '/pages/about': '/about',
    '/pages/about-us': '/about',
    '/pages/contact': '/contact',
    '/pages/contact-us': '/contact',
    '/policies/shipping-policy': '/shipping',
    '/policies/refund-policy': '/returns',
    '/policies/privacy-policy': '/privacy',
    '/policies/terms-of-service': '/terms',
    '/account/login': '/login',
    '/account/register': '/signup',
  };

  for (const [oldPath, newPath] of Object.entries(legacyExactRedirects)) {
    app.get(oldPath, (_req, res) => {
      res.redirect(301, newPath);
    });
  }
  app.get('/collections/:cat/products/:slug', (req, res) => {
    res.redirect(301, `/product/${encodeURIComponent(String(req.params.slug))}`);
  });
  app.get('/collections/:slug', (req, res) => {
    res.redirect(301, `/shop?category=${encodeURIComponent(String(req.params.slug))}`);
  });
  app.get('/products/:slug', (req, res) => {
    res.redirect(301, `/product/${encodeURIComponent(String(req.params.slug))}`);
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const publicDir = path.resolve(process.cwd(), 'public');
  if (fs.existsSync(publicDir)) {
    app.use(
      express.static(publicDir, {
        maxAge: '1d',
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('.webp') ||
            filePath.endsWith('.svg') ||
            filePath.endsWith('.png') ||
            filePath.endsWith('.jpg')
          ) {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      })
    );
  }
  if (fs.existsSync(distDir)) {
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use(express.static(distDir, { maxAge: '1h', index: false }));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      let html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
      const extraMeta: string[] = [];
      if (process.env.GOOGLE_SITE_VERIFICATION) {
        extraMeta.push(
          `<meta name="google-site-verification" content="${process.env.GOOGLE_SITE_VERIFICATION.replace(
            /"/g,
            ''
          )}" />`
        );
      }
      if (process.env.BING_MSVALIDATE) {
        extraMeta.push(
          `<meta name="msvalidate.01" content="${process.env.BING_MSVALIDATE.replace(/"/g, '')}" />`
        );
      }
      if (extraMeta.length > 0) {
        html = html.replace('</head>', `  ${extraMeta.join('\n  ')}\n  </head>`);
      }
      res.type('html').send(html);
    });
  }

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[server error]', err);
    res.status(500).json({
      error: config.isProd ? 'Internal server error' : err.message || 'Internal server error',
    });
  });

  return app;
}

const isEntrypoint =
  process.argv[1]?.endsWith('server/index.ts') || process.argv[1]?.endsWith('server/index.js');

if (isEntrypoint) {
  seedDatabase({ skipClose: true });
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`NutriKart full-stack server listening on http://localhost:${config.port}`);
  });
}
