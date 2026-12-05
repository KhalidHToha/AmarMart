import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/store';
import { ProductCard } from './ProductCard';

interface FlashSaleSectionProps {
  products: Product[];
  wishlistIds: string[];
  compareIds: string[];
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onQuickPreview: (product: Product) => void;
  onOpenProductPage: (product: Product) => void;
  onShopAllDeals: () => void;
}

const DEFAULT_COUNTDOWN_SECONDS = 23 * 3600 + 4 * 60 + 48;

const computeRemainingSeconds = (endAt: string): number | null => {
  const clean = endAt.trim();
  if (!clean) return null;
  const targetMs = new Date(clean).getTime();
  if (Number.isNaN(targetMs)) return null;
  const diff = Math.floor((targetMs - Date.now()) / 1000);
  return diff > 0 ? diff : 0;
};

export const FlashSaleSection: React.FC<FlashSaleSectionProps> = ({
  products,
  wishlistIds,
  compareIds,
  onToggleWishlist,
  onToggleCompare,
  onAddToCart,
  onQuickView,
  onQuickPreview,
  onOpenProductPage,
  onShopAllDeals,
}) => {
  const { appearance } = useStore();
  const [secondsLeft, setSecondsLeft] = useState<number>(
    () => computeRemainingSeconds(appearance.flashSaleEndAt) ?? DEFAULT_COUNTDOWN_SECONDS
  );

  useEffect(() => {
    const targetInitial = computeRemainingSeconds(appearance.flashSaleEndAt);
    if (targetInitial !== null) {
      setSecondsLeft(targetInitial);
    } else {
      setSecondsLeft(DEFAULT_COUNTDOWN_SECONDS);
    }

    const interval = window.setInterval(() => {
      const targetDiff = computeRemainingSeconds(appearance.flashSaleEndAt);
      if (targetDiff !== null) {
        setSecondsLeft(targetDiff);
      } else {
        setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 23 * 3600 + 59 * 60 + 59));
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [appearance.flashSaleEndAt]);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  return (
    <section id="flash-sale" className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 md:py-12">
      <div className="bg-gradient-to-br from-[#0D0D0D] via-[#1E0611] to-[#3B071E] border border-[#9D174D]/40 dark:border-[#27272A] rounded-lg p-5 sm:p-7 shadow-[0_12px_32px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Countdown Panel */}
          <div className="lg:col-span-3 text-white flex flex-col justify-between space-y-5">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-[#FCE7F3] text-[#9D174D] flex items-center justify-center">
                  <i className="fa-solid fa-bolt text-lg" aria-hidden="true" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white/10 border border-[#FBCFE8]/25 text-[#FBCFE8] text-[10px] font-bold uppercase tracking-wider">
                  Exclusive Deals
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-balance">Flash Sale</h2>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                Curated limited-time markdowns across Fashion, Gadgets &amp; Home Essentials.
              </p>
            </div>

            {/* Live Ticking Timer with Metallic Rose-Gold & White Digits */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F9A8D4] mb-2">
                Ending In
              </p>
              <div className="flex items-center gap-2">
                <div className="bg-[#141417]/90 border border-[#FBCFE8]/30 text-white rounded-lg px-3 py-2 text-center min-w-[56px]">
                  <span className="block text-lg font-extrabold font-mono-num leading-none tabular-nums text-white">
                    {hours}
                  </span>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#FBCFE8] mt-1">Hrs</span>
                </div>
                <span className="text-[#F9A8D4] font-bold text-lg">:</span>
                <div className="bg-[#141417]/90 border border-[#FBCFE8]/30 text-white rounded-lg px-3 py-2 text-center min-w-[56px]">
                  <span className="block text-lg font-extrabold font-mono-num leading-none tabular-nums text-white">
                    {minutes}
                  </span>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#FBCFE8] mt-1">Min</span>
                </div>
                <span className="text-[#F9A8D4] font-bold text-lg">:</span>
                <div className="bg-[#141417]/90 border border-[#FBCFE8]/30 text-white rounded-lg px-3 py-2 text-center min-w-[56px]">
                  <span className="block text-lg font-extrabold font-mono-num leading-none tabular-nums text-[#FBCFE8]">
                    {seconds}
                  </span>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#FBCFE8] mt-1">Sec</span>
                </div>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={onShopAllDeals}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-5 py-2 rounded-lg bg-white hover:bg-[#FCE7F3] text-[#0D0D0D] text-xs font-extrabold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <span>Shop all deals</span>
                <i className="fa-solid fa-chevron-right text-xs" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right 4 Discounted Product Cards */}
          <div className="lg:col-span-9 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {products.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistIds.includes(product.id)}
                isCompared={compareIds.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onToggleCompare={onToggleCompare}
                onAddToCart={onAddToCart}
                onQuickView={onQuickView}
                onQuickPreview={onQuickPreview}
                onOpenProductPage={onOpenProductPage}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
