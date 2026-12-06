import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { FEATURED_CATEGORIES, formatBDT } from '../data/catalog';
import { AccountTab, Product, UserSession } from '../types/store';

interface NavbarProps {
  products: Product[];
  cartCount: number;
  wishlistCount: number;
  user: UserSession | null;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenTrackOrder: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onNavigateHome: () => void;
  onNavigateSection: (sectionId: string) => void;
  onSelectNavCategory: (categoryKey: string, label: string, initialBrand?: string) => void;
  onSelectProduct: (product: Product) => void;
  searchQuery: string;
  onApplySearch: (query: string) => void;
  /** Opens a published store page by its slug. */
  onOpenPage: (slug: string) => void;
  /** Opens the customer account area at /account on the given tab. */
  onOpenAccount: (tab: AccountTab) => void;
}



/** Avatar photo, or the customer's initials on a neutral tile. */
const Avatar: React.FC<{ name: string; avatarUrl: string | null; size: 'sm' | 'md' }> = ({ name, avatarUrl, size }) => {
  const dim = size === 'sm' ? 'w-7 h-7 text-[10px]' : 'w-9 h-9 text-xs';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <span className={`${dim} rounded-full bg-[#111827] text-white font-extrabold flex items-center justify-center overflow-hidden shrink-0`}>
      {avatarUrl ? (
        <img src={avatarUrl} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
      ) : (
        <span aria-hidden="true">{initials || 'AM'}</span>
      )}
    </span>
  );
};

/**
 * Signed-in account menu: avatar + name trigger, and a dropdown with My Profile, My Orders,
 * Wishlist, and Logout. Opens on click (works on touch), closes on outside click or Escape.
 */
const AccountMenu: React.FC<{
  name: string;
  avatarUrl: string | null;
  onOpenAccount: (tab: AccountTab) => void;
  onOpenWishlist: () => void;
  onLogout: () => void;
}> = ({ name, avatarUrl, onOpenAccount, onOpenWishlist, onLogout }) => {
  const [open, setOpen] = useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const first = name.split(' ')[0] || name;
  const item =
    'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-[#111111] dark:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#09090B] transition-colors cursor-pointer';

  return (
    <div ref={rootRef} className="relative md:pl-2 md:border-l md:border-[#E4E4E7] dark:md:border-[#27272A]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        className="flex items-center gap-2 min-h-[42px] pl-1 pr-2 py-1 rounded-xl hover:bg-[#FAF8F9] dark:hover:bg-[#141417] cursor-pointer"
      >
        <Avatar name={name} avatarUrl={avatarUrl} size="sm" />
        <span className="hidden md:inline text-xs font-bold text-[#111111] dark:text-white max-w-[90px] truncate">{name}</span>
        <span className="md:hidden text-[11px] font-bold text-[#111111] dark:text-white max-w-[56px] truncate">{first}</span>
        <i className={`fa-solid fa-chevron-down text-[9px] text-[#52525B] dark:text-[#A1A1AA] transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-56 z-50 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#141417] shadow-[0_16px_40px_rgba(0,0,0,0.16)] p-1.5"
        >
          <div className="flex items-center gap-2.5 px-3 py-2.5 border-b border-[#E4E4E7] dark:border-[#27272A] mb-1">
            <Avatar name={name} avatarUrl={avatarUrl} size="md" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#111111] dark:text-white truncate">{name}</p>
              <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">Signed in</p>
            </div>
          </div>
          <button type="button" role="menuitem" className={item} onClick={() => { setOpen(false); onOpenAccount('profile'); }}>
            <i className="fa-solid fa-user-pen w-4 text-center text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
            My Profile
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => { setOpen(false); onOpenAccount('orders'); }}>
            <i className="fa-solid fa-box w-4 text-center text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
            My Orders
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => { setOpen(false); onOpenWishlist(); }}>
            <i className="fa-solid fa-heart w-4 text-center text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
            Wishlist
          </button>
          <div className="my-1 border-t border-[#E4E4E7] dark:border-[#27272A]" />
          <button type="button" role="menuitem" className={`${item} text-[#E11D48]`} onClick={() => { setOpen(false); onLogout(); }}>
            <i className="fa-solid fa-right-from-bracket w-4 text-center" aria-hidden="true" />
            Logout
          </button>
        </div>
      )}
    </div>
  );
};

/** Order for the mobile "Help & Policies" group: core pages first, then custom pages. */
const CORE_PAGE_ORDER = ['about-us', 'return-policy', 'privacy-policy', 'terms'];

interface NavDropdownItem {
  label: string;
  categoryKey: string;
  categoryLabel: string;
  brand?: string;
}

interface NavCategoryMenu {
  label: string;
  categoryKey: string;
  categoryLabel: string;
  items: NavDropdownItem[];
}

const CATEGORY_MENUS: NavCategoryMenu[] = [
  {
    label: "Men's Fashion",
    categoryKey: 'mens-fashion',
    categoryLabel: "Men's Fashion",
    items: [
      { label: "All Men's Fashion", categoryKey: 'mens-fashion', categoryLabel: "Men's Fashion" },
      { label: 'Cotton Panjabi (DeshiLoom)', categoryKey: 'mens-fashion', categoryLabel: "Men's Fashion", brand: 'DeshiLoom' },
      { label: 'Polos & Casuals (EasyStyle)', categoryKey: 'mens-fashion', categoryLabel: "Men's Fashion", brand: 'EasyStyle' },
      { label: 'Sneakers & Footwear', categoryKey: 'mens-fashion', categoryLabel: "Men's Fashion", brand: 'ApexStride' },
    ],
  },
  {
    label: "Women's Fashion",
    categoryKey: 'womens-fashion',
    categoryLabel: "Women's Fashion",
    items: [
      { label: "All Women's Fashion", categoryKey: 'womens-fashion', categoryLabel: "Women's Fashion" },
      { label: 'Jamdani & Silk Saree', categoryKey: 'womens-fashion', categoryLabel: "Women's Fashion", brand: 'Tangail Craft' },
      { label: 'Designer Handbags', categoryKey: 'watches-bags', categoryLabel: 'Watches & Bags', brand: 'Aarong Craft' },
    ],
  },
  {
    label: 'Gadgets & Tech',
    categoryKey: 'smartphones-gadgets',
    categoryLabel: 'Smartphones & Gadgets',
    items: [
      { label: 'All Smartphones & Gadgets', categoryKey: 'smartphones-gadgets', categoryLabel: 'Smartphones & Gadgets' },
      { label: 'Samsung Official', categoryKey: 'smartphones-gadgets', categoryLabel: 'Smartphones & Gadgets', brand: 'Samsung' },
      { label: 'Xiaomi & Redmi', categoryKey: 'smartphones-gadgets', categoryLabel: 'Smartphones & Gadgets', brand: 'Xiaomi' },
      { label: 'Earbuds & GaN Chargers', categoryKey: 'smart-gadgets', categoryLabel: 'Smart Gadgets & Tech' },
      { label: 'Computer & Accessories', categoryKey: 'computer-accessories', categoryLabel: 'Computer & Accessories' },
    ],
  },
  {
    label: 'Home & Kitchen',
    categoryKey: 'home-kitchen',
    categoryLabel: 'Home & Kitchen',
    items: [
      { label: 'All Home & Kitchen', categoryKey: 'home-kitchen', categoryLabel: 'Home & Kitchen' },
      { label: 'Air Fryer & Rice Cooker', categoryKey: 'home-kitchen', categoryLabel: 'Home & Kitchen', brand: 'Miyako' },
      { label: 'Cordless Vacuums', categoryKey: 'home-kitchen', categoryLabel: 'Home & Kitchen', brand: 'Baseus' },
      { label: 'Furniture & Decor', categoryKey: 'furniture-decor', categoryLabel: 'Furniture & Decor' },
    ],
  },
  {
    label: 'Beauty & Organic',
    categoryKey: 'health-beauty',
    categoryLabel: 'Health & Beauty',
    items: [
      { label: 'All Health & Beauty', categoryKey: 'health-beauty', categoryLabel: 'Health & Beauty' },
      { label: 'Skincare & Serums', categoryKey: 'health-beauty', categoryLabel: 'Health & Beauty', brand: 'Himalaya' },
      { label: 'Organic Food & Grocery', categoryKey: 'organic-grocery', categoryLabel: 'Organic Food & Grocery' },
      { label: 'Pure Sundarbans Honey', categoryKey: 'organic-grocery', categoryLabel: 'Organic Food & Grocery', brand: 'Khaas Food' },
    ],
  },
  {
    label: 'More Departments',
    categoryKey: 'home-lifestyle',
    categoryLabel: 'Home & Lifestyle',
    items: [
      { label: 'Watches & Bags', categoryKey: 'watches-bags', categoryLabel: 'Watches & Bags' },
      { label: 'Kids & Toys', categoryKey: 'kids-toys', categoryLabel: 'Kids & Toys' },
      { label: 'Computer & Accessories', categoryKey: 'computer-accessories', categoryLabel: 'Computer & Accessories' },
      { label: 'Furniture & Decor', categoryKey: 'furniture-decor', categoryLabel: 'Furniture & Decor' },
      { label: 'Organic Food & Grocery', categoryKey: 'organic-grocery', categoryLabel: 'Organic Food & Grocery' },
    ],
  },
];

export const Navbar: React.FC<NavbarProps> = ({
  products,
  cartCount,
  wishlistCount,
  user,
  onOpenCart,
  onOpenWishlist,
  onOpenTrackOrder,
  onOpenAuth,
  onLogout,
  onOpenAccount,
  onNavigateHome,
  onNavigateSection,
  onSelectNavCategory,
  onSelectProduct,
  searchQuery,
  onApplySearch,
  onOpenPage,
}) => {
  const { settings, appearance, theme, toggleTheme, customer } = useStore();
  const [searchFocused, setSearchFocused] = useState(false);

  // Published pages in a stable order: core policies first, then any custom pages.
  const mobileInfoPages = useMemo(() => {
    const live = appearance.pages.filter((p) => p.published);
    const rank = (slug: string) => {
      const i = CORE_PAGE_ORDER.indexOf(slug);
      return i === -1 ? CORE_PAGE_ORDER.length : i;
    };
    return [...live].sort((a, b) => rank(a.slug) - rank(b.slug));
  }, [appearance.pages]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const safeLogoUrl = useMemo(() => {
    const raw = appearance.logoUrl.trim();
    if (!raw) return '';
    if (raw.startsWith('data:image/')) return raw;
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? raw : '';
    } catch {
      return '';
    }
  }, [appearance.logoUrl]);

  const showImageLogo = appearance.logoMode === 'image' && Boolean(safeLogoUrl);

  const renderBrandName = () => {
    const trimmed = settings.storeName.trim() || 'AmarMart';
    if (/mart$/i.test(trimmed) && trimmed.length > 4) {
      return (
        <>
          {trimmed.slice(0, -4)}
          <span className="text-[#BE185D] dark:text-[#F43F5E]">{trimmed.slice(-4)}</span>
        </>
      );
    }
    return trimmed;
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subCategory.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [products, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApplySearch(searchQuery.trim());
    setSearchFocused(false);
  };

  return (
    <header className="w-full z-40 sticky top-0 bg-white dark:bg-[#09090B] shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition-colors">
      {/* Sleek Jet Black Sephora-Style Announcement Bar */}
      {appearance.showAnnouncementBar && (
        <div className="bg-[#0D0D0D] text-white text-[10px] sm:text-[11px] py-1.5 px-4 sm:px-6 border-b border-[#27272A]">
          <div className="max-w-[1280px] mx-auto flex items-center justify-center md:justify-between gap-4">
            <p className="font-bold uppercase tracking-wider text-white truncate text-center md:text-left">
              {appearance.announcementText.trim() ||
                'FREE DELIVERY ON ORDERS OVER ৳2,500 | 100% AUTHENTIC PRODUCTS'}
            </p>
            <div className="hidden md:flex items-center gap-3 shrink-0 text-zinc-300">
              <button
                type="button"
                onClick={() => onNavigateSection('trending-fashion')}
                className="hover:text-white uppercase tracking-wider font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Curated Offers
              </button>
              <span className="text-zinc-700">|</span>
              <button
                type="button"
                onClick={() => onNavigateSection('flash-sale')}
                className="bg-[#BE185D] hover:bg-[#9D174D] text-white font-bold uppercase tracking-wider px-3 py-0.5 rounded-full text-[10px] transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                Use AMAR10 · WELCOME100
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Minimalist Header */}
      <div className="border-b border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] transition-colors">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2 md:gap-6">
          {/* 1. Brand Logo */}
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2 shrink-0 cursor-pointer group active:scale-[0.98] transition-transform"
          >
            {showImageLogo ? (
              <img
                src={safeLogoUrl}
                alt={settings.storeName}
                referrerPolicy="no-referrer"
                className="h-9 max-w-[160px] object-contain"
              />
            ) : (
              <>
                <div className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-[#0D0D0D] dark:bg-white flex items-center justify-center text-white dark:text-[#09090B] group-hover:bg-[#9D174D] dark:group-hover:bg-[#F43F5E] dark:group-hover:text-white transition-colors">
                  <i className="fa-solid fa-bag-shopping text-sm md:text-base" aria-hidden="true" />
                </div>
                <span className="text-lg sm:text-xl md:text-[22px] font-extrabold tracking-tight text-[#111111] dark:text-white whitespace-nowrap">
                  {renderBrandName()}
                </span>
              </>
            )}
          </button>

          {/* Search Bar with Black Search Button */}
          <div className="relative flex-1 max-w-xl hidden md:block">
            <form onSubmit={handleSearchSubmit} className="flex items-center w-full">
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => onApplySearch(e.target.value)}
                placeholder="Search panjabi, jamdani, earbuds, air fryer, honey..."
                className="w-full h-[42px] pl-4 pr-12 text-sm bg-[#FAF8F9] dark:bg-[#141417] border border-[#E4E4E7]/70 dark:border-[#27272A]/80 text-[#111111] dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 rounded-xl focus:outline-none focus:border-[#0D0D0D] dark:focus:border-[#F43F5E] focus:bg-white dark:focus:bg-[#141417] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onApplySearch('')}
                  aria-label="Clear search"
                  className="absolute right-12 p-1.5 text-zinc-400 hover:text-[#111111] dark:hover:text-white cursor-pointer"
                >
                  <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Search products"
                className="absolute right-0 top-0 h-[42px] w-11 bg-[#0D0D0D] dark:bg-white hover:bg-[#9D174D] dark:hover:bg-[#F43F5E] text-white dark:text-[#09090B] dark:hover:text-white rounded-r-xl flex items-center justify-center transition-colors cursor-pointer shadow-[0_4px_14px_rgba(0,0,0,0.12)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.18)]">
                <i className="fa-solid fa-magnifying-glass text-sm" aria-hidden="true" />
              </button>
            </form>

            {/* Instant Search Dropdown */}
            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-11 bg-white dark:bg-[#141417] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.14)] overflow-hidden z-50">
                {searchResults.length > 0 ? (
                  <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
                    {searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={() => {
                          onSelectProduct(item);
                          setSearchFocused(false);
                        }}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F9] dark:hover:bg-[#27272A]/60 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#111111] dark:text-white truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#52525B] dark:text-zinc-400">
                            {item.brand} · {item.warranty}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-[#BE185D] dark:text-[#F43F5E] tabular-nums shrink-0">
                          {formatBDT(item.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-4 py-4 text-sm text-[#52525B] dark:text-zinc-400 text-center">
                    No products found for &ldquo;{searchQuery}&rdquo;
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-1 md:gap-2 shrink-0">
            {/* Track Order (Desktop only) */}
            <button
              type="button"
              onClick={onOpenTrackOrder}
              className="hidden md:flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-[#52525B] dark:text-zinc-300 hover:bg-[#FAF8F9] dark:hover:bg-[#141417] hover:text-[#BE185D] dark:hover:text-[#F43F5E] transition-colors cursor-pointer whitespace-nowrap"
              aria-label="Track Order"
            >
              <i className="fa-solid fa-truck-fast text-[15px]" aria-hidden="true" />
              <span className="hidden xl:inline">Track Order</span>
            </button>

            {/* Wishlist (Desktop only) */}
            <button
              type="button"
              onClick={onOpenWishlist}
              className="hidden md:flex relative items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-[#52525B] dark:text-zinc-300 hover:bg-[#FAF8F9] dark:hover:bg-[#141417] hover:text-[#BE185D] dark:hover:text-[#F43F5E] transition-colors cursor-pointer whitespace-nowrap"
              aria-label="Open wishlist"
            >
              <i className="fa-regular fa-heart text-[15px]" aria-hidden="true" />
              <span className="hidden lg:inline">Wishlist</span>
              {wishlistCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0D0D0D] dark:bg-white text-white dark:text-[#09090B] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Dark Mode / Light Mode Toggle (Desktop only in main navbar) */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="hidden md:flex w-9 h-9 rounded-xl items-center justify-center border border-[#E4E4E7]/70 dark:border-[#27272A]/80 bg-[#FAF8F9] dark:bg-[#141417] text-[#111111] dark:text-amber-400 hover:border-[#BE185D] dark:hover:border-[#F43F5E] transition-all cursor-pointer shrink-0 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_16px_rgba(0,0,0,0.08)]"
            >
              {theme === 'dark' ? (
                <i
                  className="fa-solid fa-sun text-[15px] text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.7)]"
                  aria-hidden="true"
                />
              ) : (
                <i className="fa-solid fa-moon text-[15px] text-[#111111]" aria-hidden="true" />
              )}
            </button>

            {/* 2. Cart with Live Counter */}
            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex items-center gap-1.5 min-h-[42px] px-2.5 rounded-xl text-xs font-semibold text-[#111111] dark:text-zinc-200 hover:bg-[#FAF8F9] dark:hover:bg-[#141417] hover:text-[#BE185D] dark:hover:text-[#F43F5E] transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
              aria-label="Open shopping cart"
            >
              <i className="fa-solid fa-cart-shopping text-[16px] md:text-[15px]" aria-hidden="true" />
              <span className="hidden lg:inline">Cart</span>
              <span
                className={`min-w-[18px] md:min-w-[20px] h-[18px] md:h-[20px] px-1 md:px-1.5 rounded-full text-[10px] md:text-[11px] font-bold flex items-center justify-center tabular-nums transition-colors ${
                  cartCount > 0
                    ? 'bg-[#BE185D] dark:bg-[#F43F5E] text-white'
                    : 'bg-[#E4E4E7] dark:bg-[#27272A] text-[#111111] dark:text-zinc-300'
                }`}
              >
                {cartCount}
              </span>
            </button>

            {/* 3. Account: guest Login button, or the signed-in account menu */}
            {user ? (
              <AccountMenu
                name={user.name}
                avatarUrl={customer?.avatarUrl ?? null}
                onOpenAccount={onOpenAccount}
                onOpenWishlist={onOpenWishlist}
                onLogout={onLogout}
              />
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 min-h-[42px] px-3 md:px-4 py-1.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-[11px] md:text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shadow-[0_4px_14px_rgba(225,29,72,0.35)] hover:shadow-[0_8px_24px_rgba(225,29,72,0.45)]"
              >
                <i className="fa-solid fa-user text-[11px] md:text-xs" aria-hidden="true" />
                <span>Login</span>
              </button>
            )}

            {/* 4. Mobile Hamburger Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden min-h-[42px] w-[42px] rounded-xl text-[#111111] dark:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#141417] flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer"
              aria-label="Open mobile menu"
              aria-expanded={mobileMenuOpen}
            >
              <i className="fa-solid fa-bars text-lg" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Sleek Jet Black Category Navigation Bar with Hover Dropdowns */}
        <nav
          aria-label="Product categories"
          className="hidden md:block bg-[#0D0D0D] dark:bg-[#141417] text-white border-t border-[#27272A]"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex items-center justify-between h-10 text-[11px] font-bold uppercase tracking-wider">
            <div className="flex items-center gap-1 lg:gap-2 overflow-x-auto no-scrollbar">
              {appearance.navLinks.map((link) => {
                const matchedDropdown =
                  link.targetType === 'category'
                    ? CATEGORY_MENUS.find((m) => m.categoryKey === link.targetValue)
                    : undefined;

                if (matchedDropdown) {
                  return (
                    <div key={link.id} className="relative group">
                      <button
                        type="button"
                        onClick={() => onSelectNavCategory(link.targetValue, link.label)}
                        className="inline-flex items-center gap-1.5 px-3 h-10 text-zinc-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{link.label}</span>
                        <i
                          className="fa-solid fa-chevron-down text-[10px] text-zinc-400 group-hover:text-[#F43F5E] group-hover:rotate-180 transition-transform duration-150"
                          aria-hidden="true"
                        />
                      </button>

                      {/* Hover & Focus Dropdown Menu */}
                      <div className="invisible opacity-0 translate-y-1 pointer-events-none group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto transition-all duration-150 absolute left-0 top-full w-56 bg-white dark:bg-[#141417] text-[#111111] dark:text-zinc-100 rounded-b-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_12px_32px_rgba(0,0,0,0.16)] py-1.5 z-50 normal-case tracking-normal">
                        {matchedDropdown.items.map((item) => (
                          <button
                            key={`${link.id}-${item.label}`}
                            type="button"
                            onClick={() =>
                              onSelectNavCategory(item.categoryKey, item.categoryLabel, item.brand)
                            }
                            className="w-full px-4 py-2 text-left text-xs font-semibold text-[#52525B] dark:text-zinc-300 hover:bg-[#FAF8F9] dark:hover:bg-[#27272A]/60 hover:text-[#BE185D] dark:hover:text-[#F43F5E] flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span>{item.label}</span>
                            {!item.brand && (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#BE185D] dark:text-[#F43F5E]">All</span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                }

                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() =>
                      link.targetType === 'section'
                        ? onNavigateSection(link.targetValue)
                        : onSelectNavCategory(link.targetValue, link.label)
                    }
                    className="inline-flex items-center gap-1.5 px-3 h-10 text-zinc-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{link.label}</span>
                  </button>
                );
              })}

              {appearance.showFlashSale && (
                <button
                  type="button"
                  onClick={() => onNavigateSection('flash-sale')}
                  className="inline-flex items-center gap-1.5 px-3 h-10 text-[#F43F5E] hover:text-white hover:bg-[#BE185D] transition-colors cursor-pointer whitespace-nowrap font-bold"
                >
                  <i className="fa-solid fa-fire text-xs" aria-hidden="true" />
                  <span>Flash Sale</span>
                </button>
              )}
            </div>

            <span className="hidden lg:inline text-[11px] font-semibold text-zinc-400 normal-case tracking-normal whitespace-nowrap shrink-0">
              Hotline: <span className="text-white font-bold tabular-nums">{settings.helplineNumber}</span>
            </span>
          </div>
        </nav>

        {/* Slide-out Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex justify-end">
            <div
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
              aria-hidden="true"
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Mobile Navigation Menu"
              className="relative z-10 w-[86%] max-w-sm bg-white dark:bg-[#141417] h-full shadow-2xl flex flex-col border-l border-[#E4E4E7] dark:border-[#27272A]"
            >
              {/* Drawer Header */}
              <div className="px-4 py-3.5 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {showImageLogo ? (
                    <img
                      src={safeLogoUrl}
                      alt={settings.storeName}
                      referrerPolicy="no-referrer"
                      className="h-8 max-w-[140px] object-contain"
                    />
                  ) : (
                    <>
                      <div className="w-8 h-8 rounded-xl bg-[#0D0D0D] dark:bg-white flex items-center justify-center text-white dark:text-[#09090B]">
                        <i className="fa-solid fa-bag-shopping text-sm" aria-hidden="true" />
                      </div>
                      <span className="text-lg font-extrabold tracking-tight text-[#111111] dark:text-white">
                        {renderBrandName()}
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    className="w-9 h-9 rounded-xl flex items-center justify-center border border-[#E4E4E7]/70 dark:border-[#27272A]/80 bg-[#FAF8F9] dark:bg-[#09090B] text-[#111111] dark:text-amber-400 hover:border-[#BE185D] dark:hover:border-[#F43F5E] transition-all cursor-pointer shrink-0 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_16px_rgba(0,0,0,0.08)]"
                  >
                    {theme === 'dark' ? (
                      <i
                        className="fa-solid fa-sun text-[15px] text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.7)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <i className="fa-solid fa-moon text-[15px] text-[#111111]" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close mobile menu"
                    className="w-9 h-9 rounded-xl text-[#52525B] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#27272A] flex items-center justify-center cursor-pointer"
                  >
                    <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-5">
                {/* Search Bar inside Mobile Drawer */}
                <div className="space-y-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    Search Store
                  </p>
                  <form
                    onSubmit={(e) => {
                      handleSearchSubmit(e);
                      setMobileMenuOpen(false);
                    }}
                    className="relative flex items-center w-full"
                  >
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => onApplySearch(e.target.value)}
                      placeholder="Search panjabi, jamdani, gadgets, honey..."
                      className="w-full h-11 pl-3.5 pr-12 text-sm bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7]/70 dark:border-[#27272A]/80 text-[#111111] dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 rounded-xl focus:outline-none focus:border-[#0D0D0D] dark:focus:border-[#F43F5E]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => onApplySearch('')}
                        aria-label="Clear search"
                        className="absolute right-12 p-1.5 text-zinc-400 hover:text-[#111111] dark:hover:text-white cursor-pointer"
                      >
                        <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="submit"
                      aria-label="Search products"
                      className="absolute right-0 top-0 h-11 w-11 bg-[#0D0D0D] dark:bg-white hover:bg-[#9D174D] dark:hover:bg-[#F43F5E] text-white dark:text-[#09090B] dark:hover:text-white rounded-r-lg flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <i className="fa-solid fa-magnifying-glass text-sm" aria-hidden="true" />
                    </button>
                  </form>

                  {/* Live Search Results inside Drawer */}
                  {searchQuery.trim().length > 0 && (
                    <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] divide-y divide-[#E4E4E7] dark:divide-[#27272A] shadow-[0_12px_24px_rgba(0,0,0,0.1)] overflow-hidden">
                      {searchResults.length > 0 ? (
                        searchResults.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              onSelectProduct(item);
                              setMobileMenuOpen(false);
                            }}
                            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#FAF8F9] dark:hover:bg-[#27272A]/60 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#111111] dark:text-white truncate">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-[#52525B] dark:text-zinc-400">
                                {item.brand}
                              </p>
                            </div>
                            <span className="text-xs font-extrabold text-[#BE185D] dark:text-[#F43F5E] tabular-nums shrink-0">
                              {formatBDT(item.price)}
                            </span>
                          </button>
                        ))
                      ) : (
                        <p className="px-3.5 py-3 text-xs text-[#52525B] dark:text-zinc-400 text-center">
                          No products found for &ldquo;{searchQuery}&rdquo;
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Wishlist & Track Order Links */}
                <div className="space-y-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B] dark:text-zinc-400">
                    Quick Links
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenWishlist();
                      }}
                      className="min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] hover:border-[#BE185D] dark:hover:border-[#F43F5E] flex items-center justify-between gap-2 text-xs font-bold text-[#111111] dark:text-white cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <i className="fa-regular fa-heart text-sm text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
                        <span>Wishlist</span>
                      </span>
                      {wishlistCount > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#BE185D] dark:bg-[#F43F5E] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                          {wishlistCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenTrackOrder();
                      }}
                      className="min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] hover:border-[#BE185D] dark:hover:border-[#F43F5E] flex items-center gap-2 text-xs font-bold text-[#111111] dark:text-white cursor-pointer"
                    >
                      <i className="fa-solid fa-truck-fast text-sm text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
                      <span>Track Order</span>
                    </button>
                  </div>
                </div>

                {/* Categories List (All 10 Departments) */}
                <div className="space-y-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B] dark:text-zinc-400">
                    All 10 Departments
                  </p>
                  <div className="space-y-1.5">
                    {FEATURED_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          onSelectNavCategory(cat.categoryKey, cat.label);
                          setMobileMenuOpen(false);
                        }}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] hover:border-[#BE185D] dark:hover:border-[#F43F5E] hover:bg-[#FCE7F3]/40 dark:hover:bg-[#27272A]/60 flex items-center justify-between text-xs font-bold text-[#111111] dark:text-white transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <span
                            className="w-7 h-7 rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${cat.accent}18`, color: cat.accent }}
                          >
                            <i className={`${cat.iconName} text-xs`} aria-hidden="true" />
                          </span>
                          <span>{cat.label}</span>
                        </span>
                        <i className="fa-solid fa-chevron-right text-[11px] text-zinc-400" aria-hidden="true" />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateSection('flash-sale');
                        setMobileMenuOpen(false);
                      }}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#0D0D0D] to-[#3B071E] text-white flex items-center justify-between text-xs font-extrabold uppercase tracking-wider cursor-pointer shadow-[0_4px_14px_rgba(0,0,0,0.18)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.24)]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <i className="fa-solid fa-fire text-[#F43F5E]" aria-hidden="true" />
                        <span>Flash Sale Deals</span>
                      </span>
                      <i className="fa-solid fa-chevron-right text-[11px] text-[#FBCFE8]" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Store info & policy pages (only published pages are listed) */}
                  {mobileInfoPages.length > 0 && (
                    <div className="pt-2 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-1.5">
                      <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Help &amp; Policies
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {mobileInfoPages.map((page) => (
                          <button
                            key={page.id}
                            type="button"
                            onClick={() => {
                              onOpenPage(page.slug);
                              setMobileMenuOpen(false);
                            }}
                            className="min-h-[40px] px-3 py-2 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#141417] text-left text-[11px] font-bold text-[#111111] dark:text-white hover:border-[#BE185D] cursor-pointer"
                          >
                            {page.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="px-4 py-3 border-t border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] text-[11px] text-[#52525B] dark:text-zinc-400 flex items-center justify-between">
                <span>Hotline: {settings.helplineNumber}</span>
                <span className="font-bold uppercase tracking-wider text-[#BE185D] dark:text-[#F43F5E]">64 Districts COD</span>
              </div>
            </aside>
          </div>
        )}
      </div>
    </header>
  );
};
