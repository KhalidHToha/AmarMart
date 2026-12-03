import React from 'react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../data/catalog';
import { CartItem } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, variant: string | undefined, delta: number) => void;
  onRemoveItem: (productId: string, variant: string | undefined) => void;
  onProceedToCheckout: () => void;
}

const FREE_DELIVERY_THRESHOLD = 2500;

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedToCheckout,
}) => {
  const { settings } = useStore();
  if (!isOpen) return null;

  const subtotal = items.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progressPercent = Math.min(
    100,
    Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );
  const freeDeliveryUnlocked = subtotal >= FREE_DELIVERY_THRESHOLD;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        className="relative z-10 w-full max-w-md bg-white dark:bg-[#141417] h-full shadow-2xl flex flex-col border-l border-[#E4E4E7] dark:border-[#27272A]"
        aria-label="Shopping Cart"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <i className="fa-solid fa-bag-shopping text-base text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
            <h2 className="text-base font-extrabold tracking-tight text-[#111111] dark:text-white">
              Your Bag <span className="text-[#52525B] dark:text-[#A1A1AA] font-semibold">({totalItems})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-9 h-9 rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#09090B] flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>
        </div>

        {/* Free Delivery Progress Bar */}
        <div
          className={`px-5 py-3 border-b ${
            freeDeliveryUnlocked
              ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200/70 dark:border-emerald-900/60'
              : 'bg-[#FAF8F9] dark:bg-[#09090B] border-[#E4E4E7] dark:border-[#27272A]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs mb-2">
            <div className="flex items-center gap-1.5 font-bold">
              {freeDeliveryUnlocked ? (
                <>
                  <i className="fa-solid fa-circle-check text-sm text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="text-emerald-800 dark:text-emerald-300">
                    You&apos;ve unlocked FREE Delivery!
                  </span>
                </>
              ) : (
                <>
                  <i className="fa-solid fa-truck-fast text-sm text-[#BE185D] dark:text-[#F43F5E] shrink-0" aria-hidden="true" />
                  <span className="text-[#111111] dark:text-white">
                    Add{' '}
                    <strong className="text-[#BE185D] dark:text-[#F43F5E] tabular-nums">
                      {formatBDT(remainingForFreeDelivery)}
                    </strong>{' '}
                    more for FREE Delivery!
                  </span>
                </>
              )}
            </div>
            <span className="text-[11px] font-extrabold text-[#52525B] dark:text-[#A1A1AA] tabular-nums shrink-0">
              {progressPercent}%
            </span>
          </div>

          <div className="w-full h-1.5 rounded-full bg-[#E4E4E7] dark:bg-[#27272A] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                freeDeliveryUnlocked ? 'bg-emerald-600' : 'bg-[#BE185D] dark:bg-[#F43F5E]'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Cart Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#FCE7F3] dark:bg-[#EC4899]/15 flex items-center justify-center text-[#9D174D] dark:text-[#F43F5E]">
                <i className="fa-solid fa-bag-shopping text-2xl" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-[#111111] dark:text-white">
                  Your bag is empty
                </p>
                <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] max-w-[240px]">
                  Explore official smartphones, fashion, beauty essentials, and home appliances.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {items.map((item) => {
                const key = `${item.product.id}-${item.selectedVariant || 'default'}`;
                return (
                  <div
                    key={key}
                    className="flex gap-3 p-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B]"
                  >
                    <div className="w-20 h-20 aspect-square rounded-lg bg-white dark:bg-[#141417] p-2 border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center shrink-0 overflow-hidden">
                      <ProductVisual
                        type={item.product.visualType}
                        accentColor={item.product.accentColor}
                        secondaryColor={item.product.secondaryColor}
                        brand={item.product.brand}
                        imageUrl={item.product.imageUrl}
                        name={item.product.name}
                        className="w-full h-full"
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-[#111111] dark:text-white line-clamp-2 leading-snug">
                            {item.product.name}
                          </h3>
                          {item.selectedVariant && (
                            <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                              {item.selectedVariant}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id, item.selectedVariant)}
                          aria-label={`Remove ${item.product.name}`}
                          className="p-1 text-[#52525B] dark:text-[#A1A1AA] hover:text-[#BE185D] dark:hover:text-[#F43F5E] cursor-pointer shrink-0"
                        >
                          <i className="fa-solid fa-trash-can text-xs" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <span className="text-sm font-extrabold text-[#111111] dark:text-[#F43F5E] tabular-nums">
                          {formatBDT(item.product.price * item.quantity)}
                        </span>

                        <div className="inline-flex items-center border border-[#E4E4E7] dark:border-[#27272A] rounded-lg bg-white dark:bg-[#141417]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.selectedVariant, -1)}
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white cursor-pointer"
                          >
                            <i className="fa-solid fa-minus text-[11px]" aria-hidden="true" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold tabular-nums text-[#111111] dark:text-white">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.selectedVariant, 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white cursor-pointer"
                          >
                            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="border-t border-[#E4E4E7] dark:border-[#27272A] p-5 bg-white dark:bg-[#141417] space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#52525B] dark:text-[#A1A1AA] font-medium">Subtotal</span>
              <span className="text-lg font-extrabold text-[#111111] dark:text-white tabular-nums">
                {formatBDT(subtotal)}
              </span>
            </div>
            <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
              {freeDeliveryUnlocked ? (
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                  Free Delivery applied on orders ৳2,500+
                </span>
              ) : (
                <>
                  Delivery charge: Inside Dhaka{' '}
                  <strong className="text-[#111111] dark:text-white tabular-nums">
                    {formatBDT(settings.insideDhakaFee)}
                  </strong>{' '}
                  · Outside Dhaka{' '}
                  <strong className="text-[#111111] dark:text-white tabular-nums">
                    {formatBDT(settings.outsideDhakaFee)}
                  </strong>{' '}
                  (Free at ৳2,500+)
                </>
              )}
            </p>
            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full min-h-[46px] py-3 px-4 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <i className="fa-solid fa-arrow-right text-sm" aria-hidden="true" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
