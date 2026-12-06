import React, { useState } from 'react';
import { FEATURED_CATEGORIES } from '../data/catalog';
import { AccountTab, CategoryTile, CustomerAccount } from '../types/store';

interface MobileBottomNavProps {
  activeTab: 'home' | 'categories' | 'cart' | 'account' | 'wishlist';
  cartCount: number;
  wishlistCount: number;
  /** Logged-in customer, or null for guests. */
  customer: CustomerAccount | null;
  onGoHome: () => void;
  onSelectCategory: (tile: CategoryTile) => void;
  onOpenCart: () => void;
  onOpenLogin: () => void;
  onOpenAccount: (tab: AccountTab) => void;
  onOpenWishlist: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  cartCount,
  wishlistCount,
  customer,
  onGoHome,
  onSelectCategory,
  onOpenCart,
  onOpenLogin,
  onOpenAccount,
  onOpenWishlist,
}) => {
  const [categoriesSheetOpen, setCategoriesSheetOpen] = useState(false);

  return (
    <>
      {/* Mobile Categories Quick-Picker Sheet */}
      {categoriesSheetOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            onClick={() => setCategoriesSheetOpen(false)}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Browse Categories"
            className="relative z-10 bg-white dark:bg-[#141417] rounded-t-xl border-t border-[#E4E4E7] dark:border-[#27272A] shadow-2xl max-h-[78vh] flex flex-col"
          >
            <div className="px-5 py-3.5 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-[#111111] dark:text-white">
                  All <span className="text-[#BE185D] dark:text-[#F43F5E]">Categories</span>
                </h2>
                <p className="text-[11px] text-[#52525B] dark:text-zinc-400">
                  Tap a department to browse products
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCategoriesSheetOpen(false)}
                aria-label="Close categories menu"
                className="w-10 h-10 rounded-xl bg-[#FAF8F9] dark:bg-[#09090B] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] text-[#111111] dark:text-zinc-200 flex items-center justify-center active:scale-[0.98] transition-all cursor-pointer shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_16px_rgba(0,0,0,0.08)]"
              >
                <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto no-scrollbar grid grid-cols-2 gap-2.5 pb-6">
              {FEATURED_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategoriesSheetOpen(false);
                    onSelectCategory(cat);
                  }}
                  className="min-h-[56px] p-3 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] active:scale-[0.98] active:bg-[#FCE7F3] dark:active:bg-[#27272A] active:border-[#BE185D] dark:active:border-[#F43F5E] flex items-center gap-2.5 text-left transition-all cursor-pointer shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)]"
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${cat.accent}18`, color: cat.accent }}
                  >
                    <i className={`${cat.iconName} text-base`} aria-hidden="true" />
                  </div>
                  <span className="text-xs font-bold text-[#111111] dark:text-white leading-tight flex-1">
                    {cat.label}
                  </span>
                  <i className="fa-solid fa-chevron-right text-xs text-zinc-400 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sticky Floating Glassmorphism Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 rounded-t-xl bg-white/95 dark:bg-[#141417]/95 backdrop-blur-md border-t border-[#E4E4E7] dark:border-[#27272A] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.5)] pb-safe"
      >
        <div className="grid grid-cols-5 items-end h-[64px] max-w-lg mx-auto px-1 pb-1.5">
          {/* 1. Home */}
          <button
            type="button"
            onClick={() => {
              setCategoriesSheetOpen(false);
              onGoHome();
            }}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] active:scale-95 transition-all cursor-pointer ${
              activeTab === 'home' && !categoriesSheetOpen
                ? 'text-[#BE185D] dark:text-[#F43F5E]'
                : 'text-[#52525B] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            <i className="fa-solid fa-house text-[17px] leading-none" aria-hidden="true" />
            <span className="text-[11px] font-semibold leading-none">Home</span>
          </button>

          {/* 2. Categories */}
          <button
            type="button"
            onClick={() => setCategoriesSheetOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] active:scale-95 transition-all cursor-pointer ${
              activeTab === 'categories' || categoriesSheetOpen
                ? 'text-[#BE185D] dark:text-[#F43F5E]'
                : 'text-[#52525B] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            <i className="fa-solid fa-border-all text-[17px] leading-none" aria-hidden="true" />
            <span className="text-[11px] font-semibold leading-none">Categories</span>
          </button>

          {/* 3. Center Highlighted Cart CTA */}
          <button
            type="button"
            onClick={() => {
              setCategoriesSheetOpen(false);
              onOpenCart();
            }}
            aria-label={`Shopping Cart (${cartCount} items)`}
            className="flex flex-col items-center justify-end gap-1 h-14 active:scale-95 transition-transform cursor-pointer"
          >
            <div className="relative -mt-5 w-12 h-12 rounded-full bg-[#BE185D] dark:bg-[#F43F5E] text-white ring-4 ring-white dark:ring-[#141417] shadow-[0_6px_16px_rgba(190,24,93,0.32)] flex items-center justify-center">
              <i className="fa-solid fa-bag-shopping text-lg leading-none" aria-hidden="true" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-[#0D0D0D] dark:bg-white text-white dark:text-[#09090B] text-[10px] font-extrabold flex items-center justify-center tabular-nums ring-2 ring-white dark:ring-[#141417]">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </div>
            <span
              className={`text-[11px] font-semibold leading-none ${
                activeTab === 'cart' ? 'text-[#BE185D] dark:text-[#F43F5E]' : 'text-[#52525B] dark:text-zinc-400'
              }`}
            >
              Cart
            </span>
          </button>

          {/* 4. Account: login for guests, account area for customers */}
          <button
            type="button"
            onClick={() => {
              setCategoriesSheetOpen(false);
              if (customer) onOpenAccount('profile');
              else onOpenLogin();
            }}
            aria-label={customer ? `My account (${customer.name})` : 'Log in'}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] active:scale-95 transition-all cursor-pointer ${
              activeTab === 'account'
                ? 'text-[#BE185D] dark:text-[#F43F5E]'
                : 'text-[#52525B] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            {customer ? (
              <span className="w-[18px] h-[18px] rounded-full bg-[#111827] text-white text-[9px] font-extrabold flex items-center justify-center overflow-hidden">
                {customer.avatarUrl ? (
                  <img src={customer.avatarUrl} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                ) : (
                  customer.name.trim().charAt(0).toUpperCase() || 'A'
                )}
              </span>
            ) : (
              <i className="fa-solid fa-user text-[17px] leading-none" aria-hidden="true" />
            )}
            <span className="text-[11px] font-semibold leading-none">{customer ? 'Account' : 'Login'}</span>
          </button>

          {/* 5. Wishlist */}
          <button
            type="button"
            onClick={() => {
              setCategoriesSheetOpen(false);
              onOpenWishlist();
            }}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] active:scale-95 transition-all cursor-pointer ${
              activeTab === 'wishlist'
                ? 'text-[#BE185D] dark:text-[#F43F5E]'
                : 'text-[#52525B] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            <div className="relative">
              <i
                className={`${activeTab === 'wishlist' ? 'fa-solid' : 'fa-regular'} fa-heart text-[17px] leading-none`}
                aria-hidden="true"
              />
              {wishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#0D0D0D] dark:bg-white text-white dark:text-[#09090B] text-[9px] font-extrabold flex items-center justify-center tabular-nums ring-1.5 ring-white dark:ring-[#141417]">
                  {wishlistCount > 99 ? '99+' : wishlistCount}
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold leading-none">Wishlist</span>
          </button>
        </div>
      </nav>
    </>
  );
};
