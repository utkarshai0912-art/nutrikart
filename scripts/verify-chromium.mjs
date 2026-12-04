import { spawn } from 'node:child_process';

const PORT = 3097;
const CDP_PORT = 9229;

async function waitForJson(url, retries = 30) {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.errors.push(msg.params?.exceptionDetails?.text || 'Runtime exception');
      }
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evalJs(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    return res.result?.value;
  }

  close() {
    this.ws.close();
  }
}

async function run() {
  const chrome = spawn(
    '/usr/bin/chromium',
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      `--remote-debugging-port=${CDP_PORT}`,
      '--user-data-dir=/tmp/nk_chrome_profile',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  try {
    const targets = await waitForJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });

    const pagesToCheck = [
      { path: '/', expect404: false },
      { path: '/shop', expect404: false },
      { path: '/privacy', expect404: false },
      { path: '/terms', expect404: false },
      { path: '/contact', expect404: false },
      { path: '/admin', expect404: false },
      { path: '/this-route-does-not-exist', expect404: true },
    ];

    for (const check of pagesToCheck) {
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}${check.path}` });
      for (let w = 0; w < 30; w++) {
        const ready = await cdp.evalJs(`(() => {
          const h1 = document.querySelector('h1')?.textContent?.trim();
          const imgs = Array.from(document.querySelectorAll('img'));
          const needsImgs = ${check.path === '/' || check.path === '/shop'};
          if (!h1) return false;
          if (needsImgs && imgs.length === 0) return false;
          return imgs.every(i => i.complete);
        })()`);
        if (ready) break;
        await new Promise((r) => setTimeout(r, 250));
      }

      for (const vp of [
        { width: 360, height: 800, mobile: true },
        { width: 390, height: 844, mobile: true },
        { width: 768, height: 1024, mobile: false },
        { width: 1440, height: 900, mobile: false },
      ]) {
        await cdp.send('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 1,
          mobile: vp.mobile,
        });
        await new Promise((r) => setTimeout(r, 150));

        const report = await cdp.evalJs(`(() => {
          const imgs = Array.from(document.querySelectorAll('img'));
          const brokenImgs = imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.src);
          const missingAltImgs = imgs.filter(i => !i.getAttribute('alt')).map(i => i.outerHTML);
          const missingAlt = missingAltImgs.length;
          const nav = performance.getEntriesByType('navigation')[0];
          const fcp = performance.getEntriesByName('first-contentful-paint')[0];
          return {
            title: document.title,
            description: document.querySelector('meta[name="description"]')?.getAttribute('content') || '',
            canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
            ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '',
            favicon: document.querySelector('link[rel="icon"]')?.getAttribute('href') || '',
            robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') || '',
            hasJsonLd: document.querySelectorAll('script[type="application/ld+json"]').length > 0,
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            imgCount: imgs.length,
            brokenImgs,
            missingAlt,
            missingAltImgs,
            h1: document.querySelector('h1')?.textContent?.trim() || '',
            fcpMs: fcp ? Math.round(fcp.startTime) : null,
            domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
            loadMs: nav ? Math.round(nav.loadEventEnd) : null,
          };
        })()`);

        if (report.scrollWidth > report.innerWidth) {
          throw new Error(
            `Horizontal overflow on ${check.path} at ${vp.width}px: scrollWidth=${report.scrollWidth} > innerWidth=${report.innerWidth}`
          );
        }
        if (report.brokenImgs.length > 0) {
          throw new Error(`Broken images on ${check.path}: ${report.brokenImgs.join(', ')}`);
        }
        if (report.missingAlt > 0) {
          throw new Error(`Images missing alt on ${check.path}: ${report.missingAlt} -> ${JSON.stringify(report.missingAltImgs)}`);
        }
        if (vp.width === 390) {
          console.log(
            `VERIFIED ${check.path} (${vp.width}px): title="${report.title}" | canonical="${report.canonical}" | robots="${report.robots}" | imgs=${report.imgCount} | overflow=0 | FCP=${report.fcpMs}ms | load=${report.loadMs}ms | h1="${report.h1.slice(0, 40)}"`
          );
        }
      }
    }

    if (cdp.errors.length > 0) {
      throw new Error(`Browser runtime errors: ${cdp.errors.join('; ')}`);
    }

    cdp.close();
  } finally {
    chrome.kill('SIGKILL');
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
