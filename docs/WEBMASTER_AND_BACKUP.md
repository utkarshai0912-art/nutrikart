# Webmaster, Analytics, CAPTCHA & GitHub Backup Setup

All application-side hooks are implemented and tested. Complete these final account-level steps once you deploy NutriKart to your public HTTPS domain (`https://www.nutrikart.co.in/`):

## 1. Google Search Console & Bing Webmaster Tools
1. In **Google Search Console**, add `https://www.nutrikart.co.in` and copy the HTML meta tag verification token.
2. Set `GOOGLE_SITE_VERIFICATION=<token>` in `.env`. The Express server injects `<meta name="google-site-verification" content="..." />` automatically.
3. In **Bing Webmaster Tools**, copy the `msvalidate.01` token and set `BING_MSVALIDATE=<token>` in `.env`.
4. Submit `https://www.nutrikart.co.in/sitemap.xml` in both consoles.

## 2. Google Analytics 4 (GA4) & Conversion Tracking
1. Create a GA4 Web Stream and copy your `G-XXXXXXXXXX` Measurement ID.
2. Set `VITE_GA4_MEASUREMENT_ID=G-XXXXXXXXXX` before running `npm run build`.
3. Once a visitor accepts analytics cookies in the Cookie Consent Banner, `src/lib/analytics.ts` loads `gtag.js` and fires `page_view`, `view_item`, `add_to_cart`, `begin_checkout`, `purchase` (INR value), and `generate_lead`.

## 3. Cloudflare Turnstile CAPTCHA & Contact Email Alerts
- **CAPTCHA:** Set `VITE_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in `.env` to enable Cloudflare Turnstile on `/contact` (backed by `server/services/captcha.ts`).
- **Email Notifications:** Set `RESEND_API_KEY` (or `EMAIL_WEBHOOK_URL`) and `ADMIN_ALERT_EMAIL=support@nutrikart.co.in`. Until configured, notifications are queued in `email_outbox` (`GET /api/admin/email-outbox`).

## 4. GitHub Backup
A local Git repository is initialized on branch `main`. Push to your GitHub repository:
```bash
git remote add origin git@github.com:<org>/nutrikart-platform.git
git push -u origin main
```

## 5. Online PageSpeed Insights & Lighthouse
Once deployed to your public HTTPS URL, run Google PageSpeed Insights (`https://pagespeed.web.dev/`) or `npx lighthouse https://www.nutrikart.co.in/` against the live hosted domain.
