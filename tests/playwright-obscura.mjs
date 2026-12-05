import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const APP_PORT = Number(process.env.TEST_APP_PORT || 3096);
const OBSCURA_PORT = Number(process.env.TEST_OBSCURA_PORT || 9233);
const BASE_URL = `http://127.0.0.1:${APP_PORT}`;
const OBSCURA_URL = `http://127.0.0.1:${OBSCURA_PORT}`;

async function waitForHttp(url, retries = 60) {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function run() {
  // 1. Start NutriKart full-stack server
  const appProc = spawn('npx', ['tsx', 'server/index.ts'], {
    env: {
      ...process.env,
      PORT: String(APP_PORT),
      NODE_ENV: 'development',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  appProc.stderr.on('data', (d) => process.stderr.write(`[app] ${d}`));

  // 2. Start Obscura headless browser CDP server (NOT Chromium!)
  const obscuraProc = spawn(
    '/usr/local/bin/obscura',
    ['serve', '--port', String(OBSCURA_PORT), '--allow-private-network', '--quiet'],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );
  obscuraProc.stderr.on('data', (d) => process.stderr.write(`[obscura] ${d}`));

  let browser;
  try {
    await waitForHttp(`${BASE_URL}/api/health`);
    await waitForHttp(`${OBSCURA_URL}/json/version`);

    // Verify we are connected to Obscura over CDP
    const versionInfo = await fetch(`${OBSCURA_URL}/json/version`).then((r) => r.json());
    console.log('OBSCURA_CDP_VERSION:', JSON.stringify(versionInfo));

    browser = await chromium.connectOverCDP(OBSCURA_URL);
    const context = browser.contexts()[0] || (await browser.newContext());
    const page = await context.newPage();
    page.on('pageerror', (err) => console.error('PAGEERROR:', err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error('CONSOLE_ERR:', msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400) console.error('HTTP_ERR:', res.status(), res.url());
    });

    // Test 1: Desktop (1440x900) Homepage + real compressed WebP images + zero broken imgs + zero overflow
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('h1');
    await page.waitForSelector('img[src*="/images/real/"]');

    const homeChecks = await page.evaluate(() => {
      const h1 = document.querySelector('h1')?.textContent?.trim();
      const imgs = Array.from(document.querySelectorAll('img'));
      const webpCount = imgs.filter((i) => i.getAttribute('src')?.includes('.webp')).length;
      const missingAlt = imgs.filter((i) => !i.getAttribute('alt')).length;
      const brokenImgs = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src'));
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      return { h1, totalImgs: imgs.length, webpCount, missingAlt, brokenImgs, overflow, title: document.title };
    });
    console.log('HOME_DESKTOP:', JSON.stringify(homeChecks));
    if (
      !homeChecks.h1 ||
      homeChecks.webpCount === 0 ||
      homeChecks.missingAlt > 0 ||
      homeChecks.brokenImgs.length > 0 ||
      homeChecks.overflow
    ) {
      throw new Error(`Homepage check failed: ${JSON.stringify(homeChecks)}`);
    }

    // Responsive check on Tablet (768x1024) & Mobile (390x844) for Homepage, Categories, Brands
    for (const [vpName, vp] of [
      ['tablet', { width: 768, height: 1024 }],
      ['mobile', { width: 390, height: 844 }],
    ]) {
      await page.setViewportSize(vp);
      for (const route of ['/', '/categories', '/brands']) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
        await page.waitForSelector('h1');
        const check = await page.evaluate(() => {
          const ov = document.documentElement.scrollWidth > window.innerWidth;
          const broken = Array.from(document.querySelectorAll('img'))
            .filter((i) => !i.complete || i.naturalWidth === 0)
            .map((i) => i.getAttribute('src'));
          return { ov, broken };
        });
        if (check.ov) throw new Error(`Horizontal overflow on ${route} at ${vpName}`);
        if (check.broken.length > 0) throw new Error(`Broken images on ${route} at ${vpName}: ${check.broken.join(', ')}`);
      }
    }
    console.log('RESPONSIVE_HOME_CATEGORIES_BRANDS_OK: tablet + mobile zero overflow & all brand logos loaded');

    // Test 2: Mobile (390x844) Shop filter + Product Detail + Add to Cart
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE_URL}/shop?q=creatine`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('article');
    const shopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    if (shopOverflow) throw new Error('Mobile horizontal overflow on /shop');

    // Click first product link
    await page.locator('article a').first().click();
    await page.waitForSelector('h1');
    const pdpTitle = await page.locator('h1').textContent();
    await page.getByRole('button', { name: /Add to Cart/i }).first().click();
    await page.waitForSelector('[role="dialog"][aria-label="Shopping cart"]');
    console.log('MOBILE_SHOP_AND_CART_OK:', { pdpTitle: pdpTitle?.trim() });

    // Test 3: Admin Portal Login screen renders cleanly at /admin
    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1');
    const adminHeading = await page.locator('h1').textContent();
    console.log('ADMIN_PORTAL_OK:', adminHeading?.trim());

    // Test 4: Custom 404 Page
    await page.goto(`${BASE_URL}/unknown-page-404-test`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1');
    const notFoundText = await page.locator('h1').textContent();
    if (!notFoundText?.includes('404') && !notFoundText?.toLowerCase().includes('find that page')) {
      throw new Error(`Unexpected 404 heading: ${notFoundText}`);
    }
    console.log('CUSTOM_404_OK:', notFoundText?.trim());

    console.log('PLAYWRIGHT_OBSCURA_E2E: ALL CHECKS PASSED');
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
    appProc.kill('SIGTERM');
    obscuraProc.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error('E2E_FAILED:', err);
  process.exit(1);
});
