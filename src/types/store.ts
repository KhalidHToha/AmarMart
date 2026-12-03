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

export interface UserSession {
  name: string;
  phone: string;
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

export interface AppearanceSettings {
  themePreset: ThemePresetId;
  primaryColor: string;
  buttonColor: string;
  logoMode: 'text' | 'image';
  logoUrl: string;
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

