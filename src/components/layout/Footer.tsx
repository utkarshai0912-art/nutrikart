import { Link } from '../../lib/router';
import { triggerCookieSettings } from './CookieConsentBanner';

export function Footer() {
  return (
    <footer className="bg-[#111315] text-white border-t border-white/10 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#C6F36B] text-[#111315] flex items-center justify-center font-display font-extrabold text-sm">
              NK
            </span>
            <span className="font-display font-extrabold text-lg">NutriKart</span>
          </div>
          <p className="text-sm text-[#B2B8C2] leading-relaxed">
            Indian sports nutrition and wellness retailer stocking sealed domestic and imported
            supplements from authorized distributors.
          </p>
          <p className="text-xs text-[#B2B8C2]">
            3/153/32/98 b Satya Nagar Colony, Rui Ki Mandi, Shahganj, Agra, Uttar Pradesh – 282010
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#C6F36B] mb-4">
            Catalog
          </h3>
          <ul className="space-y-2.5 text-sm text-neutral-200">
            <li><Link to="/shop?category=whey-protein" className="hover:text-[#C6F36B]">Whey Protein</Link></li>
            <li><Link to="/shop?category=creatine" className="hover:text-[#C6F36B]">Creatine</Link></li>
            <li><Link to="/shop?category=mass-gainer" className="hover:text-[#C6F36B]">Mass Gainers</Link></li>
            <li><Link to="/shop?category=pre-workout" className="hover:text-[#C6F36B]">Pre-Workouts</Link></li>
            <li><Link to="/shop?category=vitamins-wellness" className="hover:text-[#C6F36B]">Vitamins &amp; Wellness</Link></li>
            <li><Link to="/shop?category=oats-muesli" className="hover:text-[#C6F36B]">Oats &amp; Muesli</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#C6F36B] mb-4">
            Store Policies
          </h3>
          <ul className="space-y-2.5 text-sm text-neutral-200">
            <li><Link to="/about" className="hover:text-[#C6F36B]">About NutriKart</Link></li>
            <li><Link to="/contact" className="hover:text-[#C6F36B]">Contact Support</Link></li>
            <li><Link to="/shipping" className="hover:text-[#C6F36B]">Shipping Policy</Link></li>
            <li><Link to="/returns" className="hover:text-[#C6F36B]">Returns &amp; Refunds (48h)</Link></li>
            <li><Link to="/privacy" className="hover:text-[#C6F36B]">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-[#C6F36B]">Terms &amp; Conditions</Link></li>
            <li>
              <button
                type="button"
                onClick={triggerCookieSettings}
                className="hover:text-[#C6F36B] underline underline-offset-2 cursor-pointer"
              >
                Cookie Preferences
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#C6F36B] mb-4">
            Customer Support
          </h3>
          <p className="text-sm text-neutral-200">Mon – Sat, 10:00 AM – 7:00 PM IST</p>
          <p className="text-sm text-neutral-200">Email: support@nutrikart.co.in</p>
          <p className="text-sm text-neutral-200">Business: business@nutrikart.co.in</p>
          <p className="text-sm text-neutral-200">WhatsApp: +91-9084321009</p>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#B2B8C2]">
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
