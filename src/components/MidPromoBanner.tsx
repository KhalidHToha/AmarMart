import React from 'react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../data/catalog';

interface MidPromoBannerProps {
  onExploreDeals: () => void;
}

export const MidPromoBanner: React.FC<MidPromoBannerProps> = ({ onExploreDeals }) => {
  const { settings } = useStore();
  const brandTrimmed = settings.storeName.trim() || 'AmarMart';
  const hasMartSuffix = /mart$/i.test(brandTrimmed) && brandTrimmed.length > 4;

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 md:py-12">
      <div className="relative bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
        <div className="grid grid-cols-1 md:grid-cols-12 items-center">
          {/* Left Copy */}
          <div className="md:col-span-7 p-6 sm:p-10 space-y-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#BE185D] dark:text-[#F43F5E]">
              {brandTrimmed} Express Advantage
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] dark:text-white leading-tight text-balance">
              Shop faster. <span className="text-[#BE185D] dark:text-[#F43F5E]">Pay less.</span>
              <br />
              Track every order live.
            </h2>
            <p className="text-sm text-[#52525B] dark:text-zinc-400 max-w-lg leading-relaxed">
              Enjoy instant bKash checkout, Cash on Delivery across 64 districts, and verified brand warranty on every single order.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-xs font-semibold text-[#111111] dark:text-zinc-200">
                <i className="fa-solid fa-circle-check text-xs text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
                <span>App-Only Flash Deals</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-xs font-semibold text-[#111111] dark:text-zinc-200">
                <i className="fa-solid fa-truck-fast text-xs text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
                <span>24h Dhaka Delivery</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-xs font-semibold text-[#111111] dark:text-zinc-200">
                <i className="fa-solid fa-bell text-xs text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
                <span>Live SMS Order Alerts</span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onExploreDeals}
                className="min-h-[42px] px-5 py-2.5 rounded-lg bg-[#0D0D0D] dark:bg-white hover:bg-[#9D174D] dark:hover:bg-[#F43F5E] text-white dark:text-[#09090B] dark:hover:text-white text-xs font-extrabold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                Explore Flash Deals
              </button>
              <span className="text-xs font-semibold text-[#52525B] dark:text-zinc-400">
                Coupons: <strong className="text-[#111111] dark:text-white font-mono-num">AMAR10</strong> ·{' '}
                <strong className="text-[#111111] dark:text-white font-mono-num">WELCOME100</strong>
              </span>
            </div>
          </div>

          {/* Right App Preview Artwork */}
          <div className="md:col-span-5 bg-[#FAF8F9] dark:bg-[#09090B] h-full p-6 sm:p-8 flex items-center justify-center border-t md:border-t-0 md:border-l border-[#E4E4E7] dark:border-[#27272A]">
            <div className="relative flex items-center gap-4">
              <div className="w-44 sm:w-48 bg-[#0D0D0D] rounded-2xl p-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.16)] border border-[#27272A]">
                <div className="bg-white dark:bg-[#141417] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#111111] dark:text-white">
                      {hasMartSuffix ? (
                        <>
                          {brandTrimmed.slice(0, -4)}
                          <span className="text-[#BE185D] dark:text-[#F43F5E]">{brandTrimmed.slice(-4)}</span>
                        </>
                      ) : (
                        brandTrimmed
                      )}
                    </span>
                    <i className="fa-solid fa-mobile-screen-button text-xs text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
                  </div>
                  <div className="rounded-lg bg-gradient-to-r from-[#0D0D0D] to-[#3B071E] p-2.5 text-white">
                    <p className="text-[9px] font-bold text-[#FBCFE8] font-mono-num uppercase tracking-wider">LIVE ORDER #AM-8492</p>
                    <p className="text-[11px] font-bold mt-0.5">Out for Delivery · Dhaka</p>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="rounded-md bg-[#FAF8F9] dark:bg-[#09090B] p-2 border border-[#E4E4E7] dark:border-[#27272A]">
                      <p className="text-[9px] text-[#52525B] dark:text-zinc-400">bKash</p>
                      <p className="text-[10px] font-bold text-[#BE185D] dark:text-[#F43F5E]">Verified</p>
                    </div>
                    <div className="rounded-md bg-[#FAF8F9] dark:bg-[#09090B] p-2 border border-[#E4E4E7] dark:border-[#27272A]">
                      <p className="text-[9px] text-[#52525B] dark:text-zinc-400">COD</p>
                      <p className="text-[10px] font-bold text-[#111111] dark:text-white tabular-nums">
                        {formatBDT(settings.insideDhakaFee)} Fee
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
