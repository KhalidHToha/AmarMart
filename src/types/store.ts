export type SectionCategory =
  | 'flash-sale'
  | 'trending-fashion'
  | 'smart-gadgets'
  | 'home-lifestyle'
  | 'essentials-beauty';

export type VisualType =
  | 'phone-pro'
  | 'phone-sleek'
  | 'phone-compact'
  | 'phone-budget'
  | 'feature-phone'
  | 'charger-gan'
  | 'charger-adapter'
  | 'cable-usb'
  | 'powerbank'
  | 'wireless-pad'
  | 'earbuds'
  | 'sneaker'
  | 'mule-shoe'
  | 'smartwatch'
  | 'backpack'
  | 'trimmer'
  | 'air-fryer'
  | 'steam-iron'
  | 'blender'
  | 'vacuum'
  | 'kettle'
  | 'panjabi'
  | 'saree'
  | 'polo-tee'
  | 'handbag'
  | 'laptop-gear'
  | 'study-table'
  | 'table-lamp'
  | 'kids-toy'
  | 'skincare'
  | 'honey-jar'
  | 'grocery-bottle';

export interface Product {
  id: string;
  name: string;
  brand: string;
  subCategory: string;
  categoryKey?: string;
  section: SectionCategory;
  price: number;
  originalPrice: number;
  discountPercent: number;
  warranty: string;
  badgeText?: string;
  stock: number;
  inStock: boolean;
  rating: number;
  reviewCount: number;
  visualType: VisualType;
  accentColor: string;
  secondaryColor: string;
  specs: string[];
  variants?: string[];
  sizes?: string[];
  tags?: string[];
  imageUrl?: string;
  /** Stock-keeping unit; auto-generated on create when left blank. */
  sku?: string | null;
  /** Long-form product description shown in the product details modal. */
  description?: string;
  /** Extra product images (up to 3) shown as a thumbnail switcher. */
  galleryImages?: string[];
  /** Short bullet points shown as key highlights. */
  highlights?: string[];
  /** When false the product is hidden from the storefront. Defaults to true. */
  isActive?: boolean;
  isNew?: boolean;
  isFeatured?: boolean;
  /**
   * URL slug for /product/:slug. Set once when the product is created and kept on rename,
   * so shared links do not break. Optional for older products, which resolve by ID.
   */
  slug?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant?: string;
}

export interface CategoryTile {
  id: string;
  label: string;
  categoryKey: string;
  targetSection: string;
  filterKey?: string;
  iconName: string;
  accent: string;
}

export type DeliveryZone = 'inside-dhaka' | 'outside-dhaka';
export type OrderStatus =
  | 'Pending'
  | 'Awaiting Payment'
  | 'Confirmed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

/** Payment gateway id: 'cod' | 'bkash' | 'nagad' | 'paypal' | any admin-created id. */
export type PaymentMethod = string;

export type PaymentGatewayType = 'local' | 'international';

export interface PaymentGateway {
  id: string;
  title: string;
  /** Image URL or data: URL from file upload. */
  logoUrl: string;
  type: PaymentGatewayType;
  /** Merchant/personal account shown to the customer (number or email). */
  accountNumber: string;
  instructions: string;
  /** Local methods only: customer must enter sender number + TrxID. */
  requireTrxId: boolean;
  /** International methods only: customer is redirected here after order placement. */
  redirectUrl: string;
  enabled: boolean;
}

export interface OrderConfirmation {
  orderId: string;
  /** Set when the order was placed by a logged-in customer. Guest orders leave it undefined. */
  customerId?: string;
  customerName: string;
  phone: string;
  address: string;
  district: string;
  deliveryZone: DeliveryZone;
  deliveryCharge: number;
  paymentMethod: PaymentMethod;
  /** Snapshot of the gateway title at order time, so renames don't rewrite history. */
  paymentMethodTitle?: string;
  /** Snapshot of the gateway type at order time. */
  paymentGatewayType?: PaymentGatewayType;
  bkashNumber?: string;
  bkashTrxId?: string;
  /** International gateways: PayPal email / phone supplied by the customer. */
  paymentEmail?: string;
  paymentPhone?: string;
  items: CartItem[];
  subtotal: number;
  promoDiscount: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  createdAtIso?: string;
}

/** Legacy name+phone session. Kept as the shape of the logged-in customer in the UI. */
export interface UserSession {
  name: string;
  phone: string;
}

/** Tabs of the customer account area at /account. */
export type AccountTab = 'profile' | 'orders' | 'wishlist';

/** A registered customer account as the storefront sees it. Never contains a password. */
export interface CustomerAccount {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  avatarUrl: string | null;
  district: string;
  address: string;
  isBlocked: boolean;
  createdAt: string;
}

/** Admin view of a customer, with order totals computed in the database. */
export interface AdminCustomerRow extends CustomerAccount {
  orderCount: number;
  totalSpent: number;
}

export interface StoreSettings {
  storeName: string;
  helplineNumber: string;
  bkashNumber: string;
  insideDhakaFee: number;
  outsideDhakaFee: number;
  heroHeadline: string;
  heroSubtext: string;
  heroBannerImage: string;
  paymentGateways: PaymentGateway[];
}

export type ThemePresetId =
  | 'sephora-berry'
  | 'crimson-mega'
  | 'royal-navy'
  | 'emerald-organic'
  | 'custom';

export type FontFamilyOption = 'Outfit' | 'Plus Jakarta Sans' | 'Poppins';

export type HomepageSectionKey =
  | 'hero-banner'
  | 'flash-sale'
  | 'featured-categories'
  | 'trending-fashion'
  | 'smart-gadgets'
  | 'mid-promo'
  | 'home-lifestyle'
  | 'essentials-beauty'
  | 'why-choose-us';

export interface NavMenuLink {
  id: string;
  label: string;
  targetType: 'category' | 'section';
  targetValue: string;
}

/**
 * A block of page content. Pages are built from typed blocks instead of raw HTML,
 * so the storefront never renders unsanitized markup.
 */
export type PageBlock =
  | { id: string; type: 'heading'; text: string }
  | { id: string; type: 'paragraph'; text: string }
  | { id: string; type: 'bullets'; items: string[] };

export interface CustomPage {
  id: string;
  title: string;
  /** URL segment after /page/. Lowercase letters, digits, and hyphens. */
  slug: string;
  /** Hidden pages return a not-found view to customers. */
  published: boolean;
  blocks: PageBlock[];
  /** ISO date (YYYY-MM-DD) shown as "Last updated". */
  updatedAt: string;
}

/** One slide in the homepage hero carousel. Managed from the Appearance tab. */
export interface HeroBannerSlide {
  id: string;
  /** Small pill above the headline, e.g. "MEGA SALE 2026". Optional. */
  badgeText: string;
  headline: string;
  subtitle: string;
  /** Desktop/tablet banner image (data URL or https URL). Optional. */
  imageUrl: string;
  /** Optional image used on phones. Falls back to imageUrl when empty. */
  mobileImageUrl: string;
  buttonText: string;
  /** Storefront target: a homepage section key, or a category key like "smartphones-gadgets". */
  targetType: 'section' | 'category';
  targetValue: string;
  active: boolean;
}

export interface AppearanceSettings {
  themePreset: ThemePresetId;
  primaryColor: string;
  buttonColor: string;
  logoMode: 'text' | 'image';
  logoUrl: string;
  /** Browser tab icon (data URL or https URL). Empty = use the default favicon. */
  faviconUrl: string;
  /** Hero carousel slides. Only active slides are shown on the storefront. */
  heroBanners: HeroBannerSlide[];
  /** Editable store pages (About, Privacy, Returns, Terms, and any custom pages). */
  pages: CustomPage[];
  fontFamily: FontFamilyOption;
  showAnnouncementBar: boolean;
  announcementText: string;
  showHeroBanner: boolean;
  heroButtonText: string;
  showTrustBadges: boolean;
  showFlashSale: boolean;
  flashSaleEndAt: string;
  showFeaturedCategories: boolean;
  showMidPromoBanner: boolean;
  showWhyChooseUs: boolean;
  sectionOrder: HomepageSectionKey[];
  navLinks: NavMenuLink[];
  footerAbout: string;
  footerFacebookUrl: string;
  footerWhatsappUrl: string;
  footerInstagramUrl: string;
  footerCopyright: string;
}

