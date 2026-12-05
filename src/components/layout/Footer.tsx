import { Link } from '../../lib/router';
import { triggerCookieSettings } from './CookieConsentBanner';

export function Footer() {
  return (
    <footer className="bg-[#111315] text-white border-t border-white/10">
      <div className="nk-wrap py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-3.5">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#C6F36B] text-[#111315] flex items-center justify-center font-display font-extrabold text-sm">
              NK
            </span>
            <span className="font-display font-extrabold text-lg">NutriKart</span>
          </div>
          <p className="text-sm text-[#B2B8C2] leading-relaxed">
            Authorized Indian sports nutrition and wellness retailer stocking sealed domestic and
            imported supplements directly from vetted distributors.
          </p>
          <p className="text-xs text-[#B2B8C2] leading-relaxed">
            3/153/32/98 b Satya Nagar Colony, Rui Ki Mandi, Shahganj, Agra, Uttar Pradesh – 282010
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#C6F36B] mb-4">
            Catalog
          </h3>
          <ul className="space-y-2.5 text-sm text-neutral-200">
            <li><Link to="/shop?category=whey-protein" className="hover:text-[#C6F36B] transition-colors">Whey Protein</Link></li>
            <li><Link to="/shop?category=creatine" className="hover:text-[#C6F36B] transition-colors">Creatine</Link></li>
            <li><Link to="/shop?category=mass-gainer" className="hover:text-[#C6F36B] transition-colors">Mass Gainers</Link></li>
            <li><Link to="/shop?category=pre-workout" className="hover:text-[#C6F36B] transition-colors">Pre-Workouts</Link></li>
            <li><Link to="/shop?category=vitamins-wellness" className="hover:text-[#C6F36B] transition-colors">Vitamins &amp; Wellness</Link></li>
            <li><Link to="/shop?category=oats-muesli" className="hover:text-[#C6F36B] transition-colors">Oats &amp; Muesli</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#C6F36B] mb-4">
            Store Policies
          </h3>
          <ul className="space-y-2.5 text-sm text-neutral-200">
            <li><Link to="/about" className="hover:text-[#C6F36B] transition-colors">About NutriKart</Link></li>
            <li><Link to="/contact" className="hover:text-[#C6F36B] transition-colors">Contact Support</Link></li>
            <li><Link to="/shipping" className="hover:text-[#C6F36B] transition-colors">Shipping Policy</Link></li>
            <li><Link to="/returns" className="hover:text-[#C6F36B] transition-colors">Returns &amp; Refunds (48h)</Link></li>
            <li><Link to="/privacy" className="hover:text-[#C6F36B] transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-[#C6F36B] transition-colors">Terms &amp; Conditions</Link></li>
            <li>
              <button
                type="button"
                onClick={triggerCookieSettings}
                className="hover:text-[#C6F36B] underline underline-offset-4 cursor-pointer transition-colors"
              >
                Cookie Preferences
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#C6F36B] mb-4">
            Customer Support
          </h3>
          <p className="text-sm text-neutral-200">Mon – Sat, 10:00 AM – 7:00 PM IST</p>
          <p className="text-sm text-neutral-200">Email: support@nutrikart.co.in</p>
          <p className="text-sm text-neutral-200">Business: business@nutrikart.co.in</p>
          <p className="text-sm text-neutral-200 tabular-nums">WhatsApp: +91-9084321009</p>
        </div>
      </div>

      <div className="border-t border-white/10 py-5">
        <div className="nk-wrap flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#B2B8C2]">
          <p>© {new Date().getFullYear()} NutriKart. Products comply with FSSAI guidelines.</p>
          <p>
            Dietary supplements only — not intended to diagnose, treat, cure, or prevent any
            disease.
          </p>
        </div>
      </div>
    </footer>
  );
}
