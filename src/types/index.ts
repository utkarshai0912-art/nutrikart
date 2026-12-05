export type AppRole = 'super_admin' | 'admin' | 'crm_staff' | 'order_manager' | 'customer';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  roles: AppRole[];
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  goal_tag: string | null;
  image_url: string | null;
  product_count?: number;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  origin_country: string | null;
  description: string | null;
  logo_url: string | null;
  is_featured: number;
  product_count?: number;
}

export interface ProductVariant {
  id: string;
  sku: string;
  title: string;
  sizeLabel: string;
  flavor: string | null;
  mrpPaise: number;
  salePricePaise: number;
  discountPercent: number;
  weightGrams?: number | null;
  isDefault?: boolean;
  availableStock: number;
}

export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  goalTags: string[];
  isBestSeller: boolean;
  isNewArrival: boolean;
  isFeatured: boolean;
  verificationStatus: string;
  ratingAvg: number;
  reviewCount: number;
  brand: { id: string; slug: string; name: string };
  category: { id: string; slug: string; name: string };
  defaultVariant: ProductVariant;
  imageUrl: string;
}

export interface ProductDetail extends Omit<ProductSummary, 'defaultVariant'> {
  description: string;
  ingredients: string | null;
  nutritionFacts: Record<string, string | number> | null;
  sourceUrl: string | null;
  brand: { id: string; slug: string; name: string; originCountry: string | null };
  variants: ProductVariant[];
  images: Array<{ id: string; image_url: string; alt_text: string; is_primary: number }>;
  reviews: Array<{
    id: string;
    author_name: string;
    rating: number;
    title: string | null;
    body: string;
    is_verified_purchase: number;
    created_at: string;
  }>;
}

export interface CartItem {
  id: string;
  variantId: string;
  sku: string;
  productId: string;
  productSlug: string;
  productName: string;
  brandName: string;
  variantTitle: string;
  sizeLabel: string;
  flavor: string | null;
  mrpPaise: number;
  salePricePaise: number;
  quantity: number;
  lineTotalPaise: number;
  availableStock: number;
  imageUrl: string;
}

export interface CartSummary {
  cartId: string;
  items: CartItem[];
  itemCount: number;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  freeShippingThresholdPaise: number;
  totalPaise: number;
  appliedCoupon: { code: string; description: string | null } | null;
}

export interface HeroSlideConfig {
  id: string;
  eyebrow: string;
  headline: string;
  sub: string;
  ctaText: string;
  ctaTo: string;
  imageUrl?: string;
  enabled: boolean;
}

export interface RunningAdConfig {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaTo: string;
  imageUrl?: string;
  placement: 'top_strip' | 'mid_banner';
  enabled: boolean;
}

export interface StorefrontData {
  announcementBar: {
    enabled: boolean;
    text: string;
    linkText?: string;
    linkHref?: string;
  } | null;
  cmsHome: {
    heroEyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    promoBannerTitle: string;
    promoBannerBody: string;
    heroSlides?: HeroSlideConfig[];
    runningAds?: RunningAdConfig[];
    flashDealTitle?: string;
    flashDealEnabled?: boolean;
  } | null;
  storeInfo: {
    name: string;
    domain: string;
    tagline: string;
    address: string;
    support_email: string;
    business_email: string;
    whatsapp: string;
    support_hours: string;
    compliance_note: string;
  } | null;
  policies: {
    shipping: { coverage: string; dispatch_window: string; tracking: string; cod: string };
    returns: {
      window_hours: number;
      summary: string;
      eligible_reasons: string[];
      conditions: string;
      refund_timelines: { prepaid: string; cod: string };
    };
    privacy: string;
    terms: string;
  } | null;
  shippingTax?: {
    freeShippingThresholdPaise: number;
    standardShippingPaise: number;
  } | null;
  categories: Category[];
  brands: Brand[];
  bestSellers: ProductSummary[];
  newArrivals: ProductSummary[];
  recentReviews?: Array<{
    id: string;
    author_name: string;
    rating: number;
    title: string | null;
    body: string;
    is_verified_purchase: number;
    created_at: string;
    product_name: string;
    product_slug: string;
  }>;
  activeCoupons?: Array<{
    code: string;
    description: string | null;
    discount_type: string;
    discount_value: number;
    min_order_paise: number;
  }>;
  maxDiscountPercent?: number;
}
