import { ALL_PRODUCTS } from '../data/catalog';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AppearanceSettings,
  CartItem,
  DeliveryZone,
  HomepageSectionKey,
  OrderConfirmation,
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

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  themePreset: 'sephora-berry',
  primaryColor: '#BE185D',
  buttonColor: '#0D0D0D',
  logoMode: 'text',
  logoUrl: '',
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
}

interface OrderRow {
  order_code?: string;
  order_id?: string;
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
});

const mapRowToOrder = (row: OrderRow): OrderConfirmation => ({
  orderId: row.order_code || row.order_id || '',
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

export const createProductInStore = async (product: Product): Promise<SupabaseWriteResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; product saved on this browser only.' };
  }
  try {
    const { error } = await supabase.from('products').insert(mapProductToRow(product));
    if (error) {
      return reportSupabaseError('createProduct', error, 'Product was not saved to the database.');
    }
    return { ok: true };
  } catch (err) {
    return reportSupabaseError('createProduct', err, 'Product was not saved to the database.');
  }
};

export const updateProductInStore = async (product: Product): Promise<SupabaseWriteResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; change saved on this browser only.' };
  }
  try {
    const { error } = await supabase
      .from('products')
      .update(mapProductToRow(product))
      .eq('id', product.id);
    if (error) {
      return reportSupabaseError('updateProduct', error, 'Product change was not saved to the database.');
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

export const deleteProductFromStore = async (productId: string): Promise<SupabaseWriteResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; deletion applied on this browser only.' };
  }
  try {
    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (error) {
      return reportSupabaseError('deleteProduct', error, 'Product was not deleted from the database.');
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
    const { error } = await supabase.from('orders').insert({
      order_code: order.orderId,
      customer_name: order.customerName,
      phone: order.phone,
      district: order.district,
      address: order.address,
      delivery_zone: order.deliveryZone,
      delivery_charge: order.deliveryCharge,
      payment_method: order.paymentMethod,
      payment_method_title: order.paymentMethodTitle ?? null,
      payment_gateway_type: order.paymentGatewayType ?? null,
      bkash_number: order.bkashNumber ?? null,
      trx_id: order.bkashTrxId ?? null,
      payment_email: order.paymentEmail ?? null,
      payment_phone: order.paymentPhone ?? null,
      items: order.items,
      subtotal: order.subtotal,
      promo_discount: order.promoDiscount,
      total_amount: order.total,
      status: order.status,
    });
    if (error) {
      return reportSupabaseError('createOrder', error, 'Order was not saved to the database.');
    }
    return { ok: true };
  } catch (err) {
    return reportSupabaseError('createOrder', err, 'Order was not saved to the database.');
  }
};

export const updateOrderStatusInStore = async (
  orderId: string,
  status: OrderStatus
): Promise<SupabaseWriteResult> => {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; status saved on this browser only.' };
  }
  try {
    const { error } = await supabase
      .from('orders')
      .update({ status })
      .eq('order_code', orderId);
    if (error) {
      return reportSupabaseError('updateOrderStatus', error, 'Order status was not saved to the database.');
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
  appearance?: AppearanceSettings
): Promise<SupabaseWriteResult> => {
  saveLocalStoreSettings(settings);
  if (appearance) {
    saveLocalAppearanceSettings(appearance);
  }
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase is not configured; settings saved on this browser only.' };
  }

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
