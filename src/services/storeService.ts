import { ALL_PRODUCTS } from '../data/catalog';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { sanitizeImageUrl, sanitizeImageUrlWithFallback } from '../utils/imageSanitizer';
import {
  AppearanceSettings,
  CartItem,
  AdminCustomerRow,
  CustomerAccount,
  CustomPage,
  DeliveryZone,
  HeroBannerSlide,
  HomepageSectionKey,
  OrderConfirmation,
  PageBlock,
  OrderStatus,
  PaymentGateway,
  PaymentGatewayType,
  PaymentMethod,
  Product,
  SectionCategory,
  StoreSettings,
  ThemePresetId,
  VisualType,
} from '../types/store';

export interface SupabaseWriteResult {
  ok: boolean;
  /** User-facing reason when ok is false. */
  message?: string;
}

/**
 * Logs a Supabase failure with full detail and returns a user-facing failure result.
 * Never throws: callers decide how to surface the message (toast, UI state).
 */
export const reportSupabaseError = (
  operation: string,
  error: unknown,
  userMessage: string
): SupabaseWriteResult => {
  const detail =
    error && typeof error === 'object'
      ? (error as { message?: string; code?: string; details?: string; hint?: string })
      : { message: String(error) };
  console.error(`[Supabase] ${operation} failed`, {
    message: detail.message,
    code: detail.code,
    details: detail.details,
    hint: detail.hint,
    raw: error,
  });
  const reason = detail.message ? ` (${detail.message})` : '';
  return { ok: false, message: `${userMessage}${reason}` };
};

const PRODUCTS_STORAGE_KEY = 'amarmart_products_v3';
const ORDERS_STORAGE_KEY = 'amarmart_orders_v1';
const SETTINGS_STORAGE_KEY = 'amarmart_settings_v2';
export const APPEARANCE_STORAGE_KEY = 'amarmart_appearance_v1';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'AmarMart',
  helplineNumber: '+880 1812-345678',
  bkashNumber: '01711-000000',
  insideDhakaFee: 80,
  outsideDhakaFee: 130,
  heroHeadline:
    'সব কেনাকাটা এক ঠিকানায় — ফ্যাশন, গ্যাজেট ও হোম অ্যাপ্লায়েন্সে সর্বোচ্চ ৫০% ছাড়!',
  heroSubtext:
    "Men's & Women's Fashion · Official Smartphones & Gadgets · Home, Kitchen & Organic Grocery · 64 Districts COD",
  heroBannerImage: '',
  paymentGateways: [],
};

export const DEFAULT_PAYMENT_GATEWAYS: PaymentGateway[] = [
  {
    id: 'cod',
    title: 'Cash on Delivery',
    logoUrl: '',
    type: 'local',
    accountNumber: '',
    instructions: 'Pay in cash when your parcel arrives. Inspect your parcel before paying.',
    requireTrxId: false,
    redirectUrl: '',
    enabled: true,
  },
  {
    id: 'bkash',
    title: 'bKash Send Money',
    logoUrl: '',
    type: 'local',
    accountNumber: '01711-000000',
    instructions:
      'Open bKash app or dial *247#, choose Send Money, enter the number above and send the exact amount.',
    requireTrxId: true,
    redirectUrl: '',
    enabled: true,
  },
  {
    id: 'nagad',
    title: 'Nagad',
    logoUrl: '',
    type: 'local',
    accountNumber: '01711-000000',
    instructions:
      'Open Nagad app, choose Send Money, enter the number above and send the exact amount.',
    requireTrxId: true,
    redirectUrl: '',
    enabled: true,
  },
  {
    id: 'paypal',
    title: 'PayPal (International)',
    logoUrl: '',
    type: 'international',
    accountNumber: 'payments@amarmart.example',
    instructions:
      'For customers outside Bangladesh. Enter your PayPal email and phone, then you will be redirected to PayPal to complete payment.',
    requireTrxId: false,
    redirectUrl: 'https://www.paypal.com/checkoutnow',
    enabled: true,
  },
];

export const createPaymentGatewayId = (): string =>
  `gw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Ensures every gateway has valid fields; drops malformed entries. */
export const normalizePaymentGateways = (raw: unknown): PaymentGateway[] => {
  if (!Array.isArray(raw)) return DEFAULT_PAYMENT_GATEWAYS;
  const seen = new Set<string>();
  const cleaned: PaymentGateway[] = [];
  for (const item of raw as Partial<PaymentGateway>[]) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : '';
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (!id || !title || seen.has(id)) continue;
    seen.add(id);
    const type: PaymentGatewayType = item.type === 'international' ? 'international' : 'local';
    cleaned.push({
      id,
      title,
      logoUrl: typeof item.logoUrl === 'string' ? item.logoUrl : '',
      type,
      accountNumber: typeof item.accountNumber === 'string' ? item.accountNumber : '',
      instructions: typeof item.instructions === 'string' ? item.instructions : '',
      requireTrxId: type === 'local' && Boolean(item.requireTrxId),
      redirectUrl: type === 'international' && typeof item.redirectUrl === 'string' ? item.redirectUrl : '',
      enabled: item.enabled !== false,
    });
  }
  return cleaned;
};

export interface ThemePresetDefinition {
  id: Exclude<ThemePresetId, 'custom'>;
  name: string;
  tagline: string;
  primaryColor: string;
  buttonColor: string;
  darkAccent: string;
}

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: 'sephora-berry',
    name: 'Sephora Velvet Berry',
    tagline: 'Monochrome editorial & berry rose',
    primaryColor: '#BE185D',
    buttonColor: '#0D0D0D',
    darkAccent: '#F43F5E',
  },
  {
    id: 'crimson-mega',
    name: 'Crimson Mega Store',
    tagline: 'Bold high-conversion retail',
    primaryColor: '#E11D48',
    buttonColor: '#111111',
    darkAccent: '#FB7185',
  },
  {
    id: 'royal-navy',
    name: 'Royal Navy & Gold',
    tagline: 'Deep midnight navy & antique gold',
    primaryColor: '#0F172A',
    buttonColor: '#B45309',
    darkAccent: '#F59E0B',
  },
  {
    id: 'emerald-organic',
    name: 'Emerald Organic',
    tagline: 'Botanical forest green & crisp white',
    primaryColor: '#065F46',
    buttonColor: '#064E3B',
    darkAccent: '#34D399',
  },
];

export const DEFAULT_SECTION_ORDER: HomepageSectionKey[] = [
  'hero-banner',
  'flash-sale',
  'featured-categories',
  'trending-fashion',
  'smart-gadgets',
  'mid-promo',
  'home-lifestyle',
  'essentials-beauty',
  'why-choose-us',
];

/** Lowercase, hyphen-separated URL slug. Falls back to 'page' when nothing usable remains. */
export const slugify = (raw: string): string => {
  const slug = raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'page';
};

/**
 * Builds a catalog-unique product slug from a name. Appends -2, -3, ... when the
 * base is already taken. Pass the slugs of every other product to avoid collisions.
 */
export const uniqueProductSlug = (name: string, taken: Iterable<string>): string => {
  const used = new Set(taken);
  const base = slugify(name);
  let candidate = base;
  let n = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${n}`;
    n += 1;
  }
  return candidate;
};

/**
 * Finds the product for a /product/:key URL. Slugs win; the product ID is a fallback so
 * older links and products without a slug still resolve. Returns undefined when nothing matches.
 */
export const findProductByRouteKey = <T extends { id: string; slug?: string }>(
  products: T[],
  key: string
): T | undefined => {
  const normalized = key.trim().toLowerCase();
  return (
    products.find((p) => p.slug && p.slug.toLowerCase() === normalized) ??
    products.find((p) => p.id.toLowerCase() === normalized)
  );
};

/** Ensures every product has a slug. Existing slugs are kept; missing ones are generated uniquely. */
export const withProductSlugs = <T extends { id: string; name: string; slug?: string }>(
  products: T[]
): T[] => {
  const taken = new Set(products.map((p) => p.slug).filter((s): s is string => Boolean(s)));
  return products.map((p) => {
    if (p.slug) return p;
    const slug = uniqueProductSlug(p.name, taken);
    taken.add(slug);
    return { ...p, slug };
  });
};

const UPDATED_AT_DEFAULT = '2026-12-01';

export const createPageId = (): string =>
  `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const DEFAULT_PAGES: CustomPage[] = [
  {
    id: 'page-about',
    title: 'About Us',
    slug: 'about-us',
    published: true,
    updatedAt: UPDATED_AT_DEFAULT,
    blocks: [
      { id: 'about-1', type: 'heading', text: 'Who we are' },
      {
        id: 'about-2',
        type: 'paragraph',
        text: 'AmarMart is a Bangladeshi online shopping destination for fashion, smartphones and gadgets, home and kitchen, beauty, and organic groceries. We started in 2021 with a simple goal: give shoppers across Bangladesh the same choice and trust they expect from the best stores in Dhaka, delivered to their door in any of the 64 districts.',
      },
      { id: 'about-3', type: 'heading', text: 'What we stand for' },
      {
        id: 'about-4',
        type: 'bullets',
        items: [
          '100% authentic products. We buy from official distributors and brand partners.',
          'Cash on Delivery nationwide, with bKash and Nagad for faster checkout.',
          'Clear returns. Size exchange and a 7-day return window on eligible items.',
          'Honest pricing with no hidden fees beyond the delivery charge shown at checkout.',
        ],
      },
      { id: 'about-5', type: 'heading', text: 'Our promise' },
      {
        id: 'about-6',
        type: 'paragraph',
        text: 'If something is not right, tell us. Our support team responds on WhatsApp and phone during business hours, and we will make it right. Thank you for shopping with AmarMart.',
      },
    ],
  },
  {
    id: 'page-privacy',
    title: 'Privacy Policy',
    slug: 'privacy-policy',
    published: true,
    updatedAt: UPDATED_AT_DEFAULT,
    blocks: [
      {
        id: 'privacy-1',
        type: 'paragraph',
        text: 'This policy explains what personal information AmarMart collects when you shop with us, how we use it, and the choices you have. We only collect what we need to deliver your order and support you after the sale.',
      },
      { id: 'privacy-2', type: 'heading', text: 'Information we collect' },
      {
        id: 'privacy-3',
        type: 'bullets',
        items: [
          'Name, phone number, and delivery address, so we can deliver your order.',
          'Email address, when you provide it for payment or order updates.',
          'Payment reference details you share for bKash, Nagad, or international payments.',
          'Order history and product preferences, to show your past orders and wishlist.',
        ],
      },
      { id: 'privacy-4', type: 'heading', text: 'How we use your information' },
      {
        id: 'privacy-5',
        type: 'bullets',
        items: [
          'To confirm, pack, and deliver your orders.',
          'To send order and delivery updates by SMS, WhatsApp, or phone.',
          'To prevent fraud and to meet our legal and tax obligations.',
        ],
      },
      { id: 'privacy-6', type: 'heading', text: 'Sharing and security' },
      {
        id: 'privacy-7',
        type: 'paragraph',
        text: 'We share your details only with delivery partners and payment providers needed to complete your order. We never sell your personal information. We use reasonable safeguards, but no system is perfectly secure, so please keep your payment PINs and OTPs private.',
      },
      { id: 'privacy-8', type: 'heading', text: 'Your choices' },
      {
        id: 'privacy-9',
        type: 'paragraph',
        text: 'To ask for a copy of your data, a correction, or deletion of your account, contact our helpline. We may keep order records for accounting and warranty purposes.',
      },
    ],
  },
  {
    id: 'page-returns',
    title: 'Return & Refund Policy',
    slug: 'return-policy',
    published: true,
    updatedAt: UPDATED_AT_DEFAULT,
    blocks: [
      {
        id: 'returns-1',
        type: 'paragraph',
        text: 'We want you to be happy with every purchase. If an item is not right, you can return or exchange it within 7 days of delivery, subject to the conditions below.',
      },
      { id: 'returns-2', type: 'heading', text: 'Eligible for return or exchange' },
      {
        id: 'returns-3',
        type: 'bullets',
        items: [
          'Items received damaged, defective, or different from the order.',
          'Wrong size or color, for fashion items with the tags still attached.',
          'Electronics that fail on arrival. Report within 48 hours with an unboxing video.',
        ],
      },
      { id: 'returns-4', type: 'heading', text: 'Not eligible' },
      {
        id: 'returns-5',
        type: 'bullets',
        items: [
          'Items that are used, washed, altered, or missing tags and original packaging.',
          'Innerwear, cosmetics, and opened skincare or food items, for hygiene reasons.',
          'Items returned after the 7-day window.',
        ],
      },
      { id: 'returns-6', type: 'heading', text: 'Refunds' },
      {
        id: 'returns-7',
        type: 'bullets',
        items: [
          'Cash on Delivery orders: refunds are sent to a bKash or Nagad number you provide, within 5 to 7 working days after we receive the item.',
          'Prepaid and international orders: refunds go back to the original payment method, which can take 7 to 14 working days depending on your bank or provider.',
          'Delivery charges are non-refundable unless the return is due to our error.',
        ],
      },
      { id: 'returns-8', type: 'heading', text: 'How to start a return' },
      {
        id: 'returns-9',
        type: 'paragraph',
        text: 'Contact our helpline with your order number and photos of the item. Our team will confirm eligibility and arrange pickup. Please keep the item in its original packaging until pickup.',
      },
    ],
  },
  {
    id: 'page-terms',
    title: 'Terms & Conditions',
    slug: 'terms',
    published: true,
    updatedAt: UPDATED_AT_DEFAULT,
    blocks: [
      {
        id: 'terms-1',
        type: 'paragraph',
        text: 'By using the AmarMart website or placing an order, you agree to these terms. Please read them carefully. If you do not agree, please do not use the store.',
      },
      { id: 'terms-2', type: 'heading', text: 'Orders and pricing' },
      {
        id: 'terms-3',
        type: 'bullets',
        items: [
          'All prices are shown in Bangladeshi Taka (৳) and include VAT where applicable.',
          'Delivery charges are shown at checkout and depend on your district.',
          'We may cancel an order if stock is unavailable, the price is wrong, or we suspect fraud. You will be refunded in full in that case.',
        ],
      },
      { id: 'terms-4', type: 'heading', text: 'Payments' },
      {
        id: 'terms-5',
        type: 'paragraph',
        text: 'You can pay with Cash on Delivery, bKash, Nagad, or the international methods shown at checkout. For mobile wallets, you must enter the correct sender number and transaction ID. Orders are confirmed after we verify payment.',
      },
      { id: 'terms-6', type: 'heading', text: 'Product information' },
      {
        id: 'terms-7',
        type: 'paragraph',
        text: 'We make every effort to show accurate product images, descriptions, and stock levels. Colors may look slightly different on screens. Warranty terms are those set by the manufacturer or distributor.',
      },
      { id: 'terms-8', type: 'heading', text: 'Your responsibilities' },
      {
        id: 'terms-9',
        type: 'paragraph',
        text: 'You must give accurate contact and delivery details, and use the store only for lawful purposes. Do not attempt to disrupt the website or misuse promotions and discount codes.',
      },
      { id: 'terms-10', type: 'heading', text: 'Limitation and governing law' },
      {
        id: 'terms-11',
        type: 'paragraph',
        text: 'AmarMart is not liable for indirect losses arising from use of the store, beyond what the law requires. These terms are governed by the laws of the People’s Republic of Bangladesh. We may update these terms; the latest version is always on this page.',
      },
    ],
  },
];

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  themePreset: 'sephora-berry',
  primaryColor: '#BE185D',
  buttonColor: '#0D0D0D',
  logoMode: 'text',
  logoUrl: '',
  // Empty = keep the browser's default icon. Set from the Appearance tab.
  faviconUrl: '',
  // Empty = the storefront keeps its built-in showcase carousel. Admin-created slides replace it.
  heroBanners: [],
  pages: DEFAULT_PAGES,
  fontFamily: 'Outfit',
  showAnnouncementBar: true,
  announcementText: 'FREE DELIVERY ON ORDERS OVER ৳2,500 | 100% AUTHENTIC PRODUCTS',
  showHeroBanner: true,
  heroButtonText: 'Shop Offers Now',
  showTrustBadges: true,
  showFlashSale: true,
  flashSaleEndAt: '',
  showFeaturedCategories: true,
  showMidPromoBanner: true,
  showWhyChooseUs: true,
  sectionOrder: [...DEFAULT_SECTION_ORDER],
  navLinks: [
    { id: 'nav-mens', label: "Men's Fashion", targetType: 'category', targetValue: 'mens-fashion' },
    { id: 'nav-womens', label: "Women's Fashion", targetType: 'category', targetValue: 'womens-fashion' },
    { id: 'nav-gadgets', label: 'Gadgets & Tech', targetType: 'category', targetValue: 'smartphones-gadgets' },
    { id: 'nav-home', label: 'Home & Kitchen', targetType: 'category', targetValue: 'home-kitchen' },
    { id: 'nav-beauty', label: 'Beauty & Organic', targetType: 'category', targetValue: 'health-beauty' },
    { id: 'nav-more', label: 'More Departments', targetType: 'category', targetValue: 'home-lifestyle' },
  ],
  footerAbout:
    "Trusted since 2021 — Bangladesh's curated luxury & lifestyle shopping mall for fashion, official gadgets, home & kitchen, beauty, and organic groceries.",
  footerFacebookUrl: 'https://facebook.com',
  footerWhatsappUrl: '',
  footerInstagramUrl: 'https://instagram.com',
  footerCopyright: '© 2021–2026 AmarMart Bangladesh. All rights reserved.',
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const parseHexRgb = (hex: string): [number, number, number] => {
  const safe = HEX_COLOR_RE.test(hex) ? hex : '#BE185D';
  return [
    Number.parseInt(safe.slice(1, 3), 16),
    Number.parseInt(safe.slice(3, 5), 16),
    Number.parseInt(safe.slice(5, 7), 16),
  ];
};

const toHexChannel = (n: number): string =>
  Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');

export const computeThemeCssVariables = (appearance: AppearanceSettings): {
  primary: string;
  primaryHover: string;
  accentDark: string;
  button: string;
  fontStack: string;
} => {
  const primary = HEX_COLOR_RE.test(appearance.primaryColor)
    ? appearance.primaryColor
    : DEFAULT_APPEARANCE_SETTINGS.primaryColor;
  const button = HEX_COLOR_RE.test(appearance.buttonColor)
    ? appearance.buttonColor
    : DEFAULT_APPEARANCE_SETTINGS.buttonColor;

  const [r, g, b] = parseHexRgb(primary);
  const primaryHover = `#${toHexChannel(r * 0.84)}${toHexChannel(g * 0.84)}${toHexChannel(b * 0.84)}`;

  const preset = THEME_PRESETS.find((p) => p.id === appearance.themePreset);
  let accentDark = preset?.darkAccent;
  if (!accentDark) {
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    accentDark =
      luminance < 0.35
        ? `#${toHexChannel(r + (255 - r) * 0.55)}${toHexChannel(g + (255 - g) * 0.55)}${toHexChannel(
            b + (255 - b) * 0.55
          )}`
        : primary;
  }

  const fontStack = `'${appearance.fontFamily || 'Outfit'}', 'Hind Siliguri', sans-serif`;

  return { primary, primaryHover, accentDark, button, fontStack };
};

export const MAX_HERO_BANNERS = 6;

export const createHeroBannerId = (): string =>
  `hero-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const DEFAULT_HERO_BANNER: Omit<HeroBannerSlide, 'id'> = {
  badgeText: '',
  headline: '',
  subtitle: '',
  imageUrl: '',
  mobileImageUrl: '',
  buttonText: 'Shop Now',
  targetType: 'section',
  targetValue: 'flash-sale',
  active: true,
};

/** Keeps only well-formed slides, coerces types, and caps the list. Never throws. */
export const normalizeHeroBanners = (raw: unknown): HeroBannerSlide[] => {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const slides: HeroBannerSlide[] = [];
  for (const item of raw as Partial<HeroBannerSlide>[]) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : createHeroBannerId();
    if (seen.has(id)) continue;
    seen.add(id);
    const headline = typeof item.headline === 'string' ? item.headline.trim() : '';
    const imageUrl = typeof item.imageUrl === 'string' ? item.imageUrl : '';
    // A slide needs something to show: a headline or an image.
    if (!headline && !imageUrl) continue;
    slides.push({
      id,
      badgeText: typeof item.badgeText === 'string' ? item.badgeText : '',
      headline,
      subtitle: typeof item.subtitle === 'string' ? item.subtitle : '',
      imageUrl,
      mobileImageUrl: typeof item.mobileImageUrl === 'string' ? item.mobileImageUrl : '',
      buttonText:
        typeof item.buttonText === 'string' && item.buttonText.trim()
          ? item.buttonText.trim()
          : DEFAULT_HERO_BANNER.buttonText,
      targetType: item.targetType === 'category' ? 'category' : 'section',
      targetValue:
        typeof item.targetValue === 'string' && item.targetValue.trim()
          ? item.targetValue.trim()
          : DEFAULT_HERO_BANNER.targetValue,
      active: item.active !== false,
    });
    if (slides.length >= MAX_HERO_BANNERS) break;
  }
  return slides;
};

const normalizeBlock = (raw: unknown, fallbackId: string): PageBlock | null => {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<PageBlock> & { items?: unknown; text?: unknown };
  const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : fallbackId;
  if (item.type === 'heading' || item.type === 'paragraph') {
    const text = typeof item.text === 'string' ? item.text.trim() : '';
    return text ? { id, type: item.type, text } : null;
  }
  if (item.type === 'bullets') {
    const items = Array.isArray(item.items)
      ? item.items.filter((s): s is string => typeof s === 'string').map((s) => s.trim()).filter(Boolean)
      : [];
    return items.length > 0 ? { id, type: 'bullets', items } : null;
  }
  return null;
};

/** Validates saved pages. Keeps an explicit empty list (the admin removed every page). */
export const normalizePages = (raw: unknown): CustomPage[] => {
  if (!Array.isArray(raw)) return DEFAULT_PAGES;
  const seenSlugs = new Set<string>();
  const pages: CustomPage[] = [];
  for (const item of raw as Partial<CustomPage>[]) {
    if (!item || typeof item !== 'object') continue;
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (!title) continue;
    let slug = slugify(typeof item.slug === 'string' && item.slug.trim() ? item.slug : title);
    while (seenSlugs.has(slug)) slug = `${slug}-2`;
    seenSlugs.add(slug);
    const blocks = Array.isArray(item.blocks)
      ? item.blocks
          .map((b, i) => normalizeBlock(b, `block-${i}`))
          .filter((b): b is PageBlock => b !== null)
      : [];
    pages.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : createPageId(),
      title,
      slug,
      published: item.published !== false,
      blocks,
      updatedAt:
        typeof item.updatedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.updatedAt)
          ? item.updatedAt
          : UPDATED_AT_DEFAULT,
    });
  }
  return pages;
};

export const normalizeAppearanceSettings = (
  raw?: Partial<AppearanceSettings> | null
): AppearanceSettings => {
  if (!raw || typeof raw !== 'object') return DEFAULT_APPEARANCE_SETTINGS;

  const validOrderSet = new Set<HomepageSectionKey>(DEFAULT_SECTION_ORDER);
  const incomingOrder = Array.isArray(raw.sectionOrder)
    ? raw.sectionOrder.filter((k): k is HomepageSectionKey => validOrderSet.has(k as HomepageSectionKey))
    : [];
  const mergedOrder = [
    ...incomingOrder,
    ...DEFAULT_SECTION_ORDER.filter((k) => !incomingOrder.includes(k)),
  ];

  const validFont =
    raw.fontFamily === 'Outfit' ||
    raw.fontFamily === 'Plus Jakarta Sans' ||
    raw.fontFamily === 'Poppins'
      ? raw.fontFamily
      : DEFAULT_APPEARANCE_SETTINGS.fontFamily;

  return {
    ...DEFAULT_APPEARANCE_SETTINGS,
    ...raw,
    primaryColor: HEX_COLOR_RE.test(raw.primaryColor || '')
      ? (raw.primaryColor as string)
      : DEFAULT_APPEARANCE_SETTINGS.primaryColor,
    buttonColor: HEX_COLOR_RE.test(raw.buttonColor || '')
      ? (raw.buttonColor as string)
      : DEFAULT_APPEARANCE_SETTINGS.buttonColor,
    logoMode: raw.logoMode === 'image' ? 'image' : 'text',
    logoUrl: typeof raw.logoUrl === 'string' ? raw.logoUrl : '',
    faviconUrl: typeof raw.faviconUrl === 'string' ? raw.faviconUrl : '',
    heroBanners: normalizeHeroBanners(raw.heroBanners),
    pages: normalizePages(raw.pages),
    fontFamily: validFont,
    sectionOrder: mergedOrder,
    navLinks:
      Array.isArray(raw.navLinks) && raw.navLinks.length > 0
        ? raw.navLinks.filter(
            (l) =>
              l &&
              typeof l.id === 'string' &&
              typeof l.label === 'string' &&
              l.label.trim().length > 0
          )
        : DEFAULT_APPEARANCE_SETTINGS.navLinks,
  };
};

interface ProductRow {
  id: string;
  name: string;
  brand: string;
  sub_category: string;
  category_key?: string | null;
  section: SectionCategory;
  is_flash_sale?: boolean | null;
  price: number;
  original_price: number;
  discount_percent: number;
  warranty: string;
  badge_text: string | null;
  stock?: number;
  in_stock: boolean;
  rating: number;
  review_count: number;
  visual_type: VisualType;
  accent_color: string;
  secondary_color: string;
  image_url: string | null;
  specs: string[];
  colors?: string[] | null;
  variants?: string[] | null;
  sizes?: string[] | null;
  tags: string[] | null;
  sku?: string | null;
  description?: string | null;
  gallery_images?: string[] | null;
  highlights?: string[] | null;
  is_active?: boolean | null;
  is_new?: boolean | null;
  is_featured?: boolean | null;
  slug?: string | null;
}

interface OrderRow {
  order_code?: string;
  order_id?: string;
  customer_id?: string | null;
  customer_name: string;
  phone: string;
  address: string;
  district: string;
  delivery_zone: DeliveryZone;
  delivery_charge: number;
  payment_method: PaymentMethod;
  payment_method_title?: string | null;
  payment_gateway_type?: PaymentGatewayType | null;
  bkash_number: string | null;
  trx_id?: string | null;
  bkash_trx_id?: string | null;
  payment_email?: string | null;
  payment_phone?: string | null;
  items: CartItem[];
  subtotal: number;
  promo_discount: number;
  total_amount?: number;
  total?: number;
  status: OrderStatus;
  created_at: string;
}

interface StoreSettingsRow {
  id: number;
  store_name: string;
  helpline_number: string;
  bkash_number: string;
  inside_dhaka_fee: number;
  outside_dhaka_fee: number;
  hero_headline: string;
  hero_subtext: string;
  hero_banner_image: string | null;
  appearance_config?: Partial<AppearanceSettings> | null;
  payment_gateways?: PaymentGateway[] | null;
}

export interface FetchProductsResult {
  products: Product[];
  isDatabaseEmpty: boolean;
  fromDatabase: boolean;
  /** Set when the Supabase read failed and local data was used instead. */
  errorMessage?: string;
}

export interface SeedProductsResult {
  ok: boolean;
  products: Product[];
  errorMessage?: string;
}

const resolveFallbackStock = (id: string, inStock: boolean): number => {
  const match = ALL_PRODUCTS.find((p) => p.id === id);
  if (match) return match.stock;
  return inStock ? 12 : 0;
};

const mapRowToProduct = (row: ProductRow): Product => {
  const stock =
    typeof row.stock === 'number' && !Number.isNaN(row.stock)
      ? Math.max(0, row.stock)
      : resolveFallbackStock(row.id, row.in_stock);

  const rawColors =
    Array.isArray(row.colors) && row.colors.length > 0
      ? row.colors
      : Array.isArray(row.variants) && row.variants.length > 0
      ? row.variants
      : undefined;

  const resolvedSection: SectionCategory = row.is_flash_sale
    ? 'flash-sale'
    : row.section || 'trending-fashion';

  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    subCategory: row.sub_category,
    categoryKey: row.category_key ?? undefined,
    section: resolvedSection,
    price: Number(row.price),
    originalPrice: Number(row.original_price),
    discountPercent: Number(row.discount_percent),
    warranty: row.warranty,
    badgeText: row.badge_text ?? undefined,
    stock,
    inStock: stock > 0,
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    visualType: row.visual_type,
    accentColor: row.accent_color,
    secondaryColor: row.secondary_color,
    imageUrl: row.image_url ?? undefined,
    specs: Array.isArray(row.specs) ? row.specs : [],
    variants: rawColors,
    sizes: Array.isArray(row.sizes) && row.sizes.length > 0 ? row.sizes : undefined,
    tags: Array.isArray(row.tags) && row.tags.length > 0 ? row.tags : undefined,
    sku: row.sku ?? undefined,
    description: row.description ?? undefined,
    galleryImages: Array.isArray(row.gallery_images) && row.gallery_images.length > 0 ? row.gallery_images : undefined,
    highlights: Array.isArray(row.highlights) && row.highlights.length > 0 ? row.highlights : undefined,
    isActive: row.is_active !== false,
    isNew: row.is_new === true,
    isFeatured: row.is_featured === true,
    slug: row.slug ?? undefined,
  };
};

const mapProductToRow = (product: Product): ProductRow => ({
  id: product.id,
  name: product.name,
  brand: product.brand,
  sub_category: product.subCategory,
  category_key: product.categoryKey ?? 'mens-fashion',
  section: product.section,
  is_flash_sale: product.section === 'flash-sale',
  price: product.price,
  original_price: product.originalPrice,
  discount_percent: product.discountPercent,
  warranty: product.warranty,
  badge_text: product.badgeText ?? null,
  stock: Math.max(0, product.stock),
  in_stock: product.stock > 0,
  rating: product.rating,
  review_count: product.reviewCount,
  visual_type: product.visualType,
  accent_color: product.accentColor,
  secondary_color: product.secondaryColor,
  image_url: product.imageUrl ?? null,
  specs: product.specs,
  colors: product.variants ?? [],
  sizes: product.sizes ?? [],
  tags: product.tags ?? [],
  sku: product.sku?.trim() ? product.sku.trim() : null,
  description: product.description ?? '',
  gallery_images: (product.galleryImages ?? []).slice(0, 3),
  highlights: product.highlights ?? [],
  is_active: product.isActive !== false,
  is_new: product.isNew === true,
  is_featured: product.isFeatured === true,
  slug: product.slug ?? null,
});

const mapRowToOrder = (row: OrderRow): OrderConfirmation => ({
  orderId: row.order_code || row.order_id || '',
  customerId: row.customer_id ?? undefined,
  customerName: row.customer_name,
  phone: row.phone,
  address: row.address,
  district: row.district,
  deliveryZone: row.delivery_zone,
  deliveryCharge: Number(row.delivery_charge),
  paymentMethod: row.payment_method,
  paymentMethodTitle: row.payment_method_title ?? undefined,
  paymentGatewayType: row.payment_gateway_type ?? undefined,
  bkashNumber: row.bkash_number ?? undefined,
  bkashTrxId: (row.trx_id ?? row.bkash_trx_id) ?? undefined,
  paymentEmail: row.payment_email ?? undefined,
  paymentPhone: row.payment_phone ?? undefined,
  items: Array.isArray(row.items) ? row.items : [],
  subtotal: Number(row.subtotal ?? 0),
  promoDiscount: Number(row.promo_discount ?? 0),
  total: Number(row.total_amount ?? row.total ?? 0),
  status: row.status,
  createdAt: new Date(row.created_at).toLocaleString('en-BD', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }),
  createdAtIso: row.created_at,
});

const mapRowToSettings = (row: StoreSettingsRow): StoreSettings => ({
  storeName: row.store_name || DEFAULT_STORE_SETTINGS.storeName,
  helplineNumber: row.helpline_number || DEFAULT_STORE_SETTINGS.helplineNumber,
  bkashNumber: row.bkash_number || DEFAULT_STORE_SETTINGS.bkashNumber,
  insideDhakaFee:
    typeof row.inside_dhaka_fee === 'number' && !Number.isNaN(row.inside_dhaka_fee)
      ? Math.max(0, row.inside_dhaka_fee)
      : DEFAULT_STORE_SETTINGS.insideDhakaFee,
  outsideDhakaFee:
    typeof row.outside_dhaka_fee === 'number' && !Number.isNaN(row.outside_dhaka_fee)
      ? Math.max(0, row.outside_dhaka_fee)
      : DEFAULT_STORE_SETTINGS.outsideDhakaFee,
  heroHeadline: row.hero_headline || DEFAULT_STORE_SETTINGS.heroHeadline,
  heroSubtext: row.hero_subtext || DEFAULT_STORE_SETTINGS.heroSubtext,
  heroBannerImage: row.hero_banner_image ?? '',
  // null/missing means "never configured" (use defaults). An explicit [] is respected:
  // the admin deleted every method on purpose.
  paymentGateways: Array.isArray(row.payment_gateways)
    ? normalizePaymentGateways(row.payment_gateways)
    : getLocalStoreSettings().paymentGateways,
});

export const getLocalStoreSettings = (): StoreSettings => {
  try {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_STORE_SETTINGS,
        ...parsed,
        insideDhakaFee:
          typeof parsed.insideDhakaFee === 'number' && !Number.isNaN(parsed.insideDhakaFee)
            ? parsed.insideDhakaFee
            : DEFAULT_STORE_SETTINGS.insideDhakaFee,
        outsideDhakaFee:
          typeof parsed.outsideDhakaFee === 'number' && !Number.isNaN(parsed.outsideDhakaFee)
            ? parsed.outsideDhakaFee
            : DEFAULT_STORE_SETTINGS.outsideDhakaFee,
        paymentGateways: normalizePaymentGateways(
          parsed.paymentGateways ?? DEFAULT_PAYMENT_GATEWAYS
        ),
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_STORE_SETTINGS, paymentGateways: DEFAULT_PAYMENT_GATEWAYS };
};

export const saveLocalStoreSettings = (settings: StoreSettings): void => {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
};

export const getLocalAppearanceSettings = (): AppearanceSettings => {
  try {
    const saved = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (saved) {
      return normalizeAppearanceSettings(JSON.parse(saved));
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_APPEARANCE_SETTINGS;
};

export const saveLocalAppearanceSettings = (appearance: AppearanceSettings): void => {
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(appearance));
  } catch {
    // ignore
  }
};

export const getLocalProducts = (): Product[] => {
  try {
    const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((p: Product) => {
          const stock =
            typeof p.stock === 'number' && !Number.isNaN(p.stock)
              ? Math.max(0, p.stock)
              : resolveFallbackStock(p.id, p.inStock ?? true);
          return {
            ...p,
            stock,
            inStock: stock > 0,
          };
        });
      }
    }
  } catch {
    // ignore storage errors
  }
  return ALL_PRODUCTS;
};

export const saveLocalProducts = (products: Product[]): void => {
  try {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  } catch {
    // ignore
  }
};

export const getLocalOrders = (): OrderConfirmation[] => {
  try {
    const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

export const saveLocalOrders = (orders: OrderConfirmation[]): void => {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // ignore
  }
};

export const fetchProducts = async (): Promise<FetchProductsResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return {
      products: getLocalProducts(),
      isDatabaseEmpty: false,
      fromDatabase: false,
    };
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      const failure = reportSupabaseError('fetchProducts', error, 'Could not load products from the database.');
      return {
        products: getLocalProducts(),
        isDatabaseEmpty: false,
        fromDatabase: false,
        errorMessage: failure.message,
      };
    }

    if (!data || data.length === 0) {
      // The database is reachable but empty: show the demo catalog and let admin seed it.
      return {
        products: ALL_PRODUCTS,
        isDatabaseEmpty: true,
        fromDatabase: true,
      };
    }

    return {
      products: (data as ProductRow[]).map(mapRowToProduct),
      isDatabaseEmpty: false,
      fromDatabase: true,
    };
  } catch (err) {
    const failure = reportSupabaseError('fetchProducts', err, 'Could not load products from the database.');
    return {
      products: getLocalProducts(),
      isDatabaseEmpty: false,
      fromDatabase: false,
      errorMessage: failure.message,
    };
  }
};

export const seedDemoProductsToStore = async (): Promise<SeedProductsResult> => {
  if (!isSupabaseConfigured || !supabase) {
    saveLocalProducts(ALL_PRODUCTS);
    return {
      ok: false,
      products: ALL_PRODUCTS,
      errorMessage: 'Supabase is not configured in this preview. Using local demo catalog.',
    };
  }

  try {
    const rows = ALL_PRODUCTS.map(mapProductToRow);
    const { data, error } = await supabase
      .from('products')
      .upsert(rows, { onConflict: 'id' })
      .select('*');

    if (error) {
      return {
        ok: false,
        products: ALL_PRODUCTS,
        errorMessage: error.message,
      };
    }

    const mapped =
      Array.isArray(data) && data.length > 0
        ? (data as ProductRow[]).map(mapRowToProduct)
        : ALL_PRODUCTS;
    saveLocalProducts(mapped);
    return { ok: true, products: mapped };
  } catch (err) {
    return {
      ok: false,
      products: ALL_PRODUCTS,
      errorMessage: err instanceof Error ? err.message : 'Unable to seed demo products.',
    };
  }
};

export const createProductInStore = async (product: Product, adminSecret: string): Promise<SupabaseWriteResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; product saved on this browser only.' };
  }
  try {
    const row = mapProductToRow(product);
    // Sanitize image URLs before sending to database
    row.image_url = sanitizeImageUrl(row.image_url) ?? row.image_url;
    row.gallery_images = row.gallery_images?.map(img => sanitizeImageUrl(img) ?? img).filter(Boolean) ?? [];

    const { data, error } = await supabase.rpc('admin_create_product', {
      p_secret: adminSecret,
      p_product: row as Record<string, unknown>,
    });
    if (error) {
      return reportSupabaseError('createProduct', error, 'Product was not saved to the database.');
    }
    if (data && !data.success) {
      return { ok: false, message: data.message || 'Product was not saved to the database.' };
    }
    return { ok: true };
  } catch (err) {
    return reportSupabaseError('createProduct', err, 'Product was not saved to the database.');
  }
};

export const updateProductInStore = async (product: Product, adminSecret: string): Promise<SupabaseWriteResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; change saved on this browser only.' };
  }
  try {
    const row = mapProductToRow(product);
    // Sanitize image URLs before sending to database
    row.image_url = sanitizeImageUrl(row.image_url) ?? row.image_url;
    row.gallery_images = row.gallery_images?.map(img => sanitizeImageUrl(img) ?? img).filter(Boolean) ?? [];

    const { data, error } = await supabase.rpc('admin_update_product', {
      p_secret: adminSecret,
      p_product: row as Record<string, unknown>,
    });
    if (error) {
      return reportSupabaseError('updateProduct', error, 'Product change was not saved to the database.');
    }
    if (data && !data.success) {
      return { ok: false, message: data.message || 'Product change was not saved to the database.' };
    }
    return { ok: true };
  } catch (err) {
    return reportSupabaseError('updateProduct', err, 'Product change was not saved to the database.');
  }
};

export const updateProductStockInStore = async (
  productId: string,
  stock: number
): Promise<SupabaseWriteResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; stock saved on this browser only.' };
  }
  const safeStock = Math.max(0, stock);
  try {
    const { error } = await supabase
      .from('products')
      .update({ stock: safeStock, in_stock: safeStock > 0 })
      .eq('id', productId);
    if (error) {
      return reportSupabaseError('updateStock', error, 'Stock change was not saved to the database.');
    }
    return { ok: true };
  } catch (err) {
    return reportSupabaseError('updateStock', err, 'Stock change was not saved to the database.');
  }
};

export const deleteProductFromStore = async (productId: string, adminSecret: string): Promise<SupabaseWriteResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; deletion applied on this browser only.' };
  }
  try {
    const { data, error } = await supabase.rpc('admin_delete_product', {
      p_secret: adminSecret,
      p_product_id: productId,
    });
    if (error) {
      return reportSupabaseError('deleteProduct', error, 'Product was not deleted from the database.');
    }
    if (data && !data.success) {
      return { ok: false, message: data.message || 'Product was not deleted from the database.' };
    }
    return { ok: true };
  } catch (err) {
    return reportSupabaseError('deleteProduct', err, 'Product was not deleted from the database.');
  }
};

export interface ResetCatalogResult {
  products: Product[];
  write: SupabaseWriteResult;
}

export const resetCatalogInStore = async (): Promise<ResetCatalogResult> => {
  saveLocalProducts(ALL_PRODUCTS);
  if (!isSupabaseConfigured || !supabase) {
    return {
      products: ALL_PRODUCTS,
      write: { ok: false, message: 'Supabase is not configured; catalog reset on this browser only.' },
    };
  }
  try {
    const { error: deleteError } = await supabase.from('products').delete().neq('id', '');
    if (deleteError) {
      // Stop here: continuing would leave the catalog partially cleared.
      return {
        products: ALL_PRODUCTS,
        write: reportSupabaseError('resetCatalog.delete', deleteError, 'Catalog was not cleared in the database.'),
      };
    }
    const { error: upsertError } = await supabase
      .from('products')
      .upsert(ALL_PRODUCTS.map(mapProductToRow), { onConflict: 'id' });
    if (upsertError) {
      return {
        products: ALL_PRODUCTS,
        write: reportSupabaseError('resetCatalog.upsert', upsertError, 'Default catalog was not written to the database.'),
      };
    }
    return { products: ALL_PRODUCTS, write: { ok: true } };
  } catch (err) {
    return {
      products: ALL_PRODUCTS,
      write: reportSupabaseError('resetCatalog', err, 'Catalog reset failed in the database.'),
    };
  }
};

/* ================================================================== */
/* Customer accounts                                                  */
/* ================================================================== */

const CUSTOMER_SESSION_KEY = 'amarmart_customer_session_v1';
const LOCAL_CUSTOMERS_KEY = 'amarmart_customers_local_v1';

export interface CustomerSessionState {
  token: string;
  customer: CustomerAccount;
}

export interface CustomerProfileInput {
  name: string;
  phone: string;
  email: string;
  district: string;
  address: string;
  avatarUrl: string;
}

/** Local-only customer record (used when Supabase is not configured). Password is hashed. */
interface LocalCustomerRecord extends CustomerAccount {
  passwordDigest: string;
  salt: string;
}

const BD_PHONE_CLEAN = /^01[3-9][0-9]{8}$/;

const normalizePhone = (raw: string): string => raw.replace(/[\s-]/g, '');

const digestPassword = async (salt: string, password: string): Promise<string> => {
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

const randomHex = (bytes: number): string => {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
};

export const readLocalCustomers = (): LocalCustomerRecord[] => {
  try {
    const raw = localStorage.getItem(LOCAL_CUSTOMERS_KEY);
    const parsed = raw ? (JSON.parse(raw) as LocalCustomerRecord[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeLocalCustomers = (records: LocalCustomerRecord[]) => {
  try {
    localStorage.setItem(LOCAL_CUSTOMERS_KEY, JSON.stringify(records));
  } catch {
    // quota or private mode: fall back to in-memory behaviour for this session
  }
};

export const readCustomerSession = (): CustomerSessionState | null => {
  try {
    const raw = localStorage.getItem(CUSTOMER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomerSessionState;
    return parsed && typeof parsed.token === 'string' && parsed.customer ? parsed : null;
  } catch {
    return null;
  }
};

export const writeCustomerSession = (session: CustomerSessionState | null) => {
  try {
    if (session) localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(CUSTOMER_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
};

const toCustomerAccount = (raw: Record<string, unknown>): CustomerAccount => ({
  id: String(raw.id ?? ''),
  name: String(raw.name ?? ''),
  phone: String(raw.phone ?? ''),
  email: typeof raw.email === 'string' && raw.email ? raw.email : null,
  avatarUrl: typeof raw.avatarUrl === 'string' && raw.avatarUrl ? raw.avatarUrl : null,
  district: typeof raw.district === 'string' ? raw.district : '',
  address: typeof raw.address === 'string' ? raw.address : '',
  isBlocked: raw.isBlocked === true,
  createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
});

/** Turns a Postgres error from our RPCs into the message shown to the customer. */
const customerErrorMessage = (error: { message?: string } | null | undefined, fallback: string): string => {
  const raw = error?.message ?? '';
  // Our own RAISE messages are already user-facing. Anything else gets the generic fallback.
  return raw && !/permission denied|function .* does not exist|could not|violates|relation/i.test(raw)
    ? raw
    : fallback;
};

/** Registers a customer. Returns the new session on success, or throws an Error with a user-facing message. */
export const registerCustomer = async (input: {
  name: string;
  phone: string;
  email: string;
  password: string;
}): Promise<CustomerSessionState> => {
  const phone = normalizePhone(input.phone);
  if (!BD_PHONE_CLEAN.test(phone)) throw new Error('Enter a valid 11-digit phone number (01xxxxxxxxx).');
  if (input.name.trim().length < 2) throw new Error('Enter your full name.');
  if (input.password.length < 6) throw new Error('Password must be at least 6 characters.');

  if (!isSupabaseConfigured || !supabase) {
    const records = readLocalCustomers();
    if (records.some((r) => r.phone === phone)) {
      throw new Error('An account already exists for this phone number. Please log in.');
    }
    const salt = randomHex(16);
    const email = input.email.trim().toLowerCase() || null;
    const record: LocalCustomerRecord = {
      id: `local-${randomHex(8)}`,
      name: input.name.trim(),
      phone,
      email,
      avatarUrl: null,
      district: '',
      address: '',
      isBlocked: false,
      createdAt: new Date().toISOString(),
      salt,
      passwordDigest: await digestPassword(salt, input.password),
    };
    writeLocalCustomers([...records, record]);
    const { salt: _s, passwordDigest: _p, ...account } = record;
    return { token: `local-${randomHex(16)}`, customer: account };
  }

  const { data, error } = await supabase.rpc('register_customer', {
    p_name: input.name.trim(),
    p_phone: phone,
    p_email: input.email.trim(),
    p_password: input.password,
  });
  if (error || !data) {
    throw new Error(customerErrorMessage(error, 'Could not create your account. Please try again.'));
  }
  const payload = data as { token: string; customer: Record<string, unknown> };
  return { token: payload.token, customer: toCustomerAccount(payload.customer) };
};

/** Logs in by phone and password. Throws an Error with a user-facing message on failure. */
export const loginCustomer = async (phoneRaw: string, password: string): Promise<CustomerSessionState> => {
  const phone = normalizePhone(phoneRaw);
  if (!BD_PHONE_CLEAN.test(phone)) throw new Error('Enter a valid 11-digit phone number (01xxxxxxxxx).');

  if (!isSupabaseConfigured || !supabase) {
    const record = readLocalCustomers().find((r) => r.phone === phone);
    const digest = record ? await digestPassword(record.salt, password) : '';
    if (!record || digest !== record.passwordDigest) {
      throw new Error('Phone number or password is incorrect.');
    }
    if (record.isBlocked) throw new Error('This account has been suspended. Please contact the helpline.');
    const { salt: _s, passwordDigest: _p, ...account } = record;
    return { token: `local-${randomHex(16)}`, customer: account };
  }

  const { data, error } = await supabase.rpc('login_customer', { p_phone: phone, p_password: password });
  if (error || !data) {
    throw new Error(customerErrorMessage(error, 'Could not log you in. Please try again.'));
  }
  const payload = data as { token: string; customer: Record<string, unknown> };
  return { token: payload.token, customer: toCustomerAccount(payload.customer) };
};

/** Validates a stored session and refreshes the customer record. Returns null if the session is no longer valid. */
export const refreshCustomerSession = async (session: CustomerSessionState): Promise<CustomerAccount | null> => {
  if (!isSupabaseConfigured || !supabase || session.token.startsWith('local-')) {
    const record = readLocalCustomers().find((r) => r.id === session.customer.id);
    if (!record) return null;
    if (record.isBlocked) return null;
    const { salt: _s, passwordDigest: _p, ...account } = record;
    return account;
  }
  const { data, error } = await supabase.rpc('get_customer', { p_token: session.token });
  if (error || !data) return null;
  return toCustomerAccount(data as Record<string, unknown>);
};

export const logoutCustomer = async (session: CustomerSessionState | null): Promise<void> => {
  if (!session || !isSupabaseConfigured || !supabase || session.token.startsWith('local-')) return;
  await supabase.rpc('logout_customer', { p_token: session.token });
};

export const updateCustomerProfile = async (
  session: CustomerSessionState,
  input: CustomerProfileInput
): Promise<CustomerAccount> => {
  const phone = normalizePhone(input.phone);
  if (!BD_PHONE_CLEAN.test(phone)) throw new Error('Enter a valid 11-digit phone number (01xxxxxxxxx).');
  if (input.name.trim().length < 2) throw new Error('Enter your full name.');

  if (!isSupabaseConfigured || !supabase || session.token.startsWith('local-')) {
    const records = readLocalCustomers();
    const idx = records.findIndex((r) => r.id === session.customer.id);
    if (idx < 0) throw new Error('Please log in again.');
    if (records.some((r, i) => i !== idx && r.phone === phone)) {
      throw new Error('That phone number is already used by another account.');
    }
    records[idx] = {
      ...records[idx],
      name: input.name.trim(),
      phone,
      email: input.email.trim().toLowerCase() || null,
      district: input.district,
      address: input.address,
      avatarUrl: input.avatarUrl || null,
    };
    writeLocalCustomers(records);
    const { salt: _s, passwordDigest: _p, ...account } = records[idx];
    return account;
  }

  const { data, error } = await supabase.rpc('update_customer_profile', {
    p_token: session.token,
    p_name: input.name.trim(),
    p_phone: phone,
    p_email: input.email.trim(),
    p_district: input.district,
    p_address: input.address,
    p_avatar_url: input.avatarUrl,
  });
  if (error || !data) {
    throw new Error(customerErrorMessage(error, 'Could not save your profile. Please try again.'));
  }
  return toCustomerAccount(data as Record<string, unknown>);
};

export const changeCustomerPassword = async (
  session: CustomerSessionState,
  current: string,
  next: string
): Promise<void> => {
  if (next.length < 6) throw new Error('New password must be at least 6 characters.');

  if (!isSupabaseConfigured || !supabase || session.token.startsWith('local-')) {
    const records = readLocalCustomers();
    const idx = records.findIndex((r) => r.id === session.customer.id);
    if (idx < 0) throw new Error('Please log in again.');
    const currentDigest = await digestPassword(records[idx].salt, current);
    if (currentDigest !== records[idx].passwordDigest) throw new Error('Current password is incorrect.');
    const salt = randomHex(16);
    records[idx] = { ...records[idx], salt, passwordDigest: await digestPassword(salt, next) };
    writeLocalCustomers(records);
    return;
  }

  const { error } = await supabase.rpc('change_customer_password', {
    p_token: session.token,
    p_current: current,
    p_next: next,
  });
  if (error) {
    throw new Error(customerErrorMessage(error, 'Could not change your password. Please try again.'));
  }
};

/** Orders belonging to a customer. Uses the database function, so only the caller's orders return. */
export const fetchCustomerOrders = async (session: CustomerSessionState): Promise<OrderConfirmation[]> => {
  if (!isSupabaseConfigured || !supabase || session.token.startsWith('local-')) {
    return getLocalOrders().filter(
      (o) => o.customerId === session.customer.id || (!o.customerId && o.phone === session.customer.phone)
    );
  }
  const { data, error } = await supabase.rpc('list_customer_orders', { p_token: session.token });
  if (error || !data) return [];
  return (data as OrderRow[]).map(mapRowToOrder);
};

/* ---------------- Admin customer management ---------------- */

export const fetchAdminCustomers = async (adminSecret: string): Promise<AdminCustomerRow[]> => {
  if (!isSupabaseConfigured || !supabase) {
    const orders = getLocalOrders();
    return readLocalCustomers().map((r) => {
      const mine = orders.filter((o) => o.customerId === r.id || (!o.customerId && o.phone === r.phone));
      const { salt: _s, passwordDigest: _p, ...account } = r;
      return {
        ...account,
        orderCount: mine.length,
        totalSpent: mine.filter((o) => o.status !== 'Cancelled').reduce((sum, o) => sum + o.total, 0),
      };
    });
  }
  const { data, error } = await supabase.rpc('admin_list_customers', { p_secret: adminSecret });
  if (error) throw new Error(customerErrorMessage(error, 'Could not load customers.'));
  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    ...toCustomerAccount(row),
    orderCount: Number(row.orderCount ?? 0),
    totalSpent: Number(row.totalSpent ?? 0),
  }));
};

export const setCustomerBlocked = async (
  adminSecret: string,
  customerId: string,
  blocked: boolean
): Promise<void> => {
  if (!isSupabaseConfigured || !supabase) {
    const records = readLocalCustomers();
    writeLocalCustomers(records.map((r) => (r.id === customerId ? { ...r, isBlocked: blocked } : r)));
    return;
  }
  const { error } = await supabase.rpc('admin_set_customer_blocked', {
    p_secret: adminSecret,
    p_id: customerId,
    p_blocked: blocked,
  });
  if (error) throw new Error(customerErrorMessage(error, 'Could not update this account.'));
};

export const deleteCustomer = async (adminSecret: string, customerId: string): Promise<void> => {
  if (!isSupabaseConfigured || !supabase) {
    writeLocalCustomers(readLocalCustomers().filter((r) => r.id !== customerId));
    return;
  }
  const { error } = await supabase.rpc('admin_delete_customer', { p_secret: adminSecret, p_id: customerId });
  if (error) throw new Error(customerErrorMessage(error, 'Could not delete this account.'));
};

export const fetchOrders = async (): Promise<OrderConfirmation[]> => {
  if (!isSupabaseConfigured || !supabase) {
    return getLocalOrders();
  }
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      return getLocalOrders();
    }
    return (data as OrderRow[]).map(mapRowToOrder);
  } catch {
    return getLocalOrders();
  }
};

export const createOrderInStore = async (order: OrderConfirmation): Promise<SupabaseWriteResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; order saved on this browser only.' };
  }
  try {
    // Use the guest checkout RPC for server-side price/qty validation
    // For logged-in users, we still use the direct insert but the RPC handles both
    const { data, error } = await supabase.rpc('rpc_create_order_guest', {
      p_order_code: order.orderId,
      p_customer_id: order.customerId ?? null,
      p_customer_name: order.customerName,
      p_phone: order.phone,
      p_address: order.address,
      p_district: order.district,
      p_delivery_zone: order.deliveryZone,
      p_delivery_charge: order.deliveryCharge,
      p_payment_method: order.paymentMethod,
      p_payment_method_title: order.paymentMethodTitle ?? null,
      p_payment_gateway_type: order.paymentGatewayType ?? null,
      p_bkash_number: order.bkashNumber ?? null,
      p_trx_id: order.bkashTrxId ?? null,
      p_payment_email: order.paymentEmail ?? null,
      p_payment_phone: order.paymentPhone ?? null,
      p_items: order.items,
      p_subtotal: order.subtotal,
      p_promo_discount: order.promoDiscount,
      p_total_amount: order.total,
      p_status: order.status,
    });
    if (error) {
      return reportSupabaseError('createOrder', error, 'Order was not saved to the database.');
    }
    if (data && !data.success) {
      return { ok: false, message: data.message || 'Order was not saved to the database.' };
    }
    return { ok: true };
  } catch (err) {
    return reportSupabaseError('createOrder', err, 'Order was not saved to the database.');
  }
};

export const updateOrderStatusInStore = async (
  orderId: string,
  status: OrderStatus,
  adminSecret: string
): Promise<SupabaseWriteResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; status saved on this browser only.' };
  }
  try {
    const { data, error } = await supabase.rpc('admin_update_order_status', {
      p_secret: adminSecret,
      p_order_code: orderId,
      p_status: status,
    });
    if (error) {
      return reportSupabaseError('updateOrderStatus', error, 'Order status was not saved to the database.');
    }
    if (data && !data.success) {
      return { ok: false, message: data.message || 'Order status was not saved to the database.' };
    }
    return { ok: true };
  } catch (err) {
    return reportSupabaseError('updateOrderStatus', err, 'Order status was not saved to the database.');
  }
};

export const searchOrdersInStore = async (rawQuery: string): Promise<OrderConfirmation[]> => {
  const clean = rawQuery.trim().replace(/^#/, '');
  const safeToken = clean.replace(/[^a-zA-Z0-9-]/g, '');
  if (!safeToken) return [];

  const localMatches = getLocalOrders().filter((o) => {
    const needle = safeToken.toLowerCase();
    return (
      o.orderId.toLowerCase().includes(needle) ||
      o.phone.toLowerCase().includes(needle)
    );
  });

  if (!isSupabaseConfigured || !supabase) {
    return localMatches;
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .or(`order_code.ilike.%${safeToken}%,phone.ilike.%${safeToken}%`)
      .order('created_at', { ascending: false });

    if (error || !data) {
      return localMatches;
    }

    const dbMatches = (data as OrderRow[]).map(mapRowToOrder);
    const seen = new Set(dbMatches.map((o) => o.orderId));
    for (const localOrd of localMatches) {
      if (!seen.has(localOrd.orderId)) {
        dbMatches.push(localOrd);
      }
    }
    return dbMatches;
  } catch {
    return localMatches;
  }
};

export const fetchStoreConfiguration = async (): Promise<{
  settings: StoreSettings;
  appearance: AppearanceSettings;
}> => {
  const localSettings = getLocalStoreSettings();
  const localAppearance = getLocalAppearanceSettings();

  if (!isSupabaseConfigured || !supabase) {
    return { settings: localSettings, appearance: localAppearance };
  }

  try {
    const { data, error } = await supabase
      .from('store_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      reportSupabaseError('fetchStoreConfiguration', error, 'Could not load store settings from the database.');
      return { settings: localSettings, appearance: localAppearance };
    }
    if (!data) {
      // No row yet: the schema's seed insert has not run. Use local values.
      console.warn('[Supabase] store_settings has no row with id = 1. Run supabase/schema.sql.');
      return { settings: localSettings, appearance: localAppearance };
    }

    const row = data as StoreSettingsRow;
    const mappedSettings = mapRowToSettings(row);
    saveLocalStoreSettings(mappedSettings);

    const hasRemoteAppearance =
      row.appearance_config &&
      typeof row.appearance_config === 'object' &&
      Object.keys(row.appearance_config).length > 0;

    const mappedAppearance = hasRemoteAppearance
      ? normalizeAppearanceSettings(row.appearance_config)
      : localAppearance;

    if (hasRemoteAppearance) {
      saveLocalAppearanceSettings(mappedAppearance);
    }

    return { settings: mappedSettings, appearance: mappedAppearance };
  } catch {
    return { settings: localSettings, appearance: localAppearance };
  }
};

export const fetchStoreSettings = async (): Promise<StoreSettings> => {
  const { settings } = await fetchStoreConfiguration();
  return settings;
};

export const saveStoreSettingsToStore = async (
  settings: StoreSettings,
  appearance?: AppearanceSettings,
  adminSecret?: string
): Promise<SupabaseWriteResult> => {
  saveLocalStoreSettings(settings);
  if (appearance) {
    saveLocalAppearanceSettings(appearance);
  }
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; settings saved on this browser only.' };
  }

  // Use the new admin RPC if adminSecret is provided
  if (adminSecret) {
    try {
      // Sanitize hero banner image
      const sanitizedHeroBanner = sanitizeImageUrl(settings.heroBannerImage) ?? settings.heroBannerImage;

      const { data, error } = await supabase.rpc('admin_update_store_settings', {
        p_secret: adminSecret,
        p_store_name: settings.storeName,
        p_helpline_number: settings.helplineNumber,
        p_bkash_number: settings.bkashNumber,
        p_inside_dhaka_fee: Math.max(0, settings.insideDhakaFee),
        p_outside_dhaka_fee: Math.max(0, settings.outsideDhakaFee),
        p_hero_headline: settings.heroHeadline,
        p_hero_subtext: settings.heroSubtext,
        p_hero_banner_image: sanitizedHeroBanner,
        p_payment_gateways: settings.paymentGateways,
        p_appearance_config: appearance ?? null,
      });
      if (error) {
        return reportSupabaseError('saveStoreSettings', error, 'Settings were not saved to the database.');
      }
      if (data && !data.success) {
        return { ok: false, message: data.message || 'Settings were not saved to the database.' };
      }
      return { ok: true };
    } catch (err) {
      return reportSupabaseError('saveStoreSettings', err, 'Settings were not saved to the database.');
    }
  }

  // Fallback to direct table upsert (for backwards compatibility without adminSecret)
  const basePayload = {
    id: 1,
    store_name: settings.storeName,
    helpline_number: settings.helplineNumber,
    bkash_number: settings.bkashNumber,
    inside_dhaka_fee: Math.max(0, settings.insideDhakaFee),
    outside_dhaka_fee: Math.max(0, settings.outsideDhakaFee),
    hero_headline: settings.heroHeadline,
    hero_subtext: settings.heroSubtext,
    hero_banner_image: settings.heroBannerImage || '',
    updated_at: new Date().toISOString(),
  };

  const gatewayPayload = { payment_gateways: settings.paymentGateways };

  try {
    const payload = {
      ...basePayload,
      ...gatewayPayload,
      ...(appearance ? { appearance_config: appearance } : {}),
    };

    const { error } = await supabase
      .from('store_settings')
      .upsert(payload, { onConflict: 'id' });

    if (!error) return { ok: true };

    // Graceful degradation when the DB predates the newer columns: retry with the
    // core columns only. Gateways remain persisted in localStorage in that case.
    const missingColumn = error.message.toLowerCase();
    if (missingColumn.includes('appearance_config') || missingColumn.includes('payment_gateways')) {
      console.warn('[Supabase] store_settings is missing newer columns; retrying with core columns. Run supabase/schema.sql.');
      const { error: fallbackError } = await supabase
        .from('store_settings')
        .upsert(basePayload, { onConflict: 'id' });
      if (fallbackError) {
        return reportSupabaseError('saveStoreSettings.fallback', fallbackError, 'Settings were not saved to the database.');
      }
      return { ok: true, message: 'Saved core settings. Run supabase/schema.sql to enable appearance and gateway sync.' };
    }

    return reportSupabaseError('saveStoreSettings', error, 'Settings were not saved to the database.');
  } catch (err) {
    return reportSupabaseError('saveStoreSettings', err, 'Settings were not saved to the database.');
  }
};
