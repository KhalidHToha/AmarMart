import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { HeroCarousel } from './HeroCarousel';
import { handleImageFallbackError } from './ProductVisual';

interface HeroSectionProps {
  /** Scrolls to a homepage section by its key. */
  onShopNow: (targetSection: string) => void;
  /** Opens a category catalog by its category key. */
  onOpenCategory: (categoryKey: string) => void;
}

const TRUST_BADGES = [
  {
    iconClass: 'fa-solid fa-shield-halved',
    title: '100% Authentic',
    subtitle: 'Fashion, Tech & Organic',
  },
  {
    iconClass: 'fa-solid fa-truck-fast',
    title: '24h Express Delivery',
    subtitle: 'Dhaka & All 64 Districts',
  },
  {
    iconClass: 'fa-solid fa-credit-card',
    title: 'COD · bKash · 0% EMI',
    subtitle: 'Flexible BD Payments',
  },
  {
    iconClass: 'fa-solid fa-rotate',
    title: '7-Day Easy Return',
    subtitle: 'Size & Product Exchange',
  },
];

const splitHeadlineHighlight = (rawHeadline: string): { main: string; highlight: string } => {
  const trimmed = rawHeadline.trim();
  const discountMatch = trimmed.match(/^(.*?)(\s*(?:সর্বোচ্চ\s*[\d০-৯]+%.*|৳[\d,০-৯]+.*|\d+%\s*(?:OFF|ছাড়).*))$/i);
  if (discountMatch) {
    return {
      main: discountMatch[1].trim(),
      highlight: discountMatch[2].trim(),
    };
  }
  return { main: trimmed, highlight: '' };
};

export const HeroSection: React.FC<HeroSectionProps> = ({ onShopNow, onOpenCategory }) => {
  const { settings, appearance } = useStore();
  const [activeSlide, setActiveSlide] = useState(0);

  // Admin-managed slides replace the built-in showcase carousel whenever any are active.
  const activeHeroBanners = useMemo(
    () => appearance.heroBanners.filter((b) => b.active),
    [appearance.heroBanners]
  );

  const slides = useMemo(() => {
    const { main, highlight } = splitHeadlineHighlight(settings.heroHeadline);
    const brandName = settings.storeName.trim() || 'AmarMart';
    return [
      {
        id: 'slide-1',
        kicker: 'বাংলাদেশের সেরা মাল্টি-ক্যাটাগরি শপ',
        headline: main,
        priceHighlight: highlight,
        subtext: settings.heroSubtext,
        ctaLabel: appearance.heroButtonText.trim() || 'Shop Offers Now',
        target: 'flash-sale',
        bgClass: 'bg-gradient-to-br from-[#0D0D0D] via-[#240614] to-[#4C0519]',
        badge: '64 Districts COD',
        showcaseLeftImg: 'https://cdn.dummyjson.com/products/images/mens-shoes/Nike%20Air%20Jordan%201%20Red%20And%20Black/1.png',
        showcaseLeftTag: 'LIMITED EDITION',
        showcaseMainImg: 'https://cdn.dummyjson.com/products/images/smartphones/iPhone%2013%20Pro/1.png',
        showcaseMainTitle: 'All Departments Live',
      },
      {
        id: 'slide-2',
        kicker: `${brandName.toUpperCase()} FASHION & LIFESTYLE`,
        headline: 'Cotton Panjabi, Jamdani &',
        priceHighlight: 'Sneakers',
        subtext:
          'Eid-ready DeshiLoom Shirts, Heritage Dresses, Hazaribagh Leather & Watches with 7-day size exchange.',
        ctaLabel: 'Explore Trending Fashion',
        target: 'trending-fashion',
        bgClass: 'bg-[#0D0D0D]',
        badge: '7-Day Size Exchange',
        showcaseLeftImg: "https://cdn.dummyjson.com/products/images/womens-bags/Blue%20Women's%20Handbag/1.png",
        showcaseLeftTag: 'BEST SELLER',
        showcaseMainImg: 'https://cdn.dummyjson.com/products/images/mens-shirts/Blue%20&%20Black%20Check%20Shirt/1.png',
        showcaseMainTitle: 'Eid & Casual Edit',
      },
      {
        id: 'slide-3',
        kicker: 'TECH, HOME & ORGANIC GROCERY',
        headline: 'Smartphones, Air Fryers &',
        priceHighlight: 'Pure Honey',
        subtext:
          'Official electronics, modern furniture, Dior & skincare combos, and certified Sundarbans organic groceries.',
        ctaLabel: 'Shop Home & Essentials',
        target: 'home-lifestyle',
        bgClass: 'bg-gradient-to-br from-[#3B071E] via-[#1B0510] to-[#0D0D0D]',
        badge: '100% Authentic',
        showcaseLeftImg: 'https://cdn.dummyjson.com/products/images/groceries/Honey%20Jar/1.png',
        showcaseLeftTag: 'PURE ORGANIC',
        showcaseMainImg: 'https://cdn.dummyjson.com/products/images/kitchen-accessories/Boxed%20Blender/1.png',
        showcaseMainTitle: 'Kitchen & Living',
      },
    ];
  }, [appearance.heroButtonText, settings.heroHeadline, settings.heroSubtext, settings.storeName]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const slide = slides[activeSlide] || slides[0];
  const customBannerImg = settings.heroBannerImage.trim();

  if (!appearance.showHeroBanner && !appearance.showTrustBadges) {
    return null;
  }

  const handleSlideNavigate = (targetType: 'section' | 'category', targetValue: string) => {
    if (targetType === 'section') {
      onShopNow(targetValue);
    } else {
      onOpenCategory(targetValue);
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-5 pb-4 md:pt-7 md:pb-6">
      {/* Main Promotional Hero: admin slides when any are active, otherwise the built-in carousel */}
      {appearance.showHeroBanner && activeHeroBanners.length > 0 && (
        <HeroCarousel slides={activeHeroBanners} onNavigate={handleSlideNavigate} />
      )}

      {appearance.showHeroBanner && activeHeroBanners.length === 0 && (
      <div
        className={`relative rounded-2xl overflow-hidden ${slide.bgClass} text-white border border-[#27272A]/80 shadow-[0_2px_20px_rgba(0,0,0,0.1)] transition-colors duration-500`}
      >
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-center gap-6 px-8 sm:px-12 md:px-14 pt-8 pb-11 md:py-11 min-h-[240px] md:min-h-[305px]">
          {/* Multi-Category Showcase / Custom Banner Image (hidden on mobile, visible on tablet & desktop) */}
          <div className="hidden md:flex md:col-span-5 items-center justify-center order-2 md:order-1">
            {customBannerImg && activeSlide === 0 ? (
              <div className="w-full max-w-[320px] h-52 sm:h-56 rounded-xl bg-white border border-[#E4E4E7] p-4 shadow-[0_16px_40px_rgba(0,0,0,0.26)] flex items-center justify-center overflow-hidden">
                <img
                  src={customBannerImg}
                  alt={settings.heroHeadline}
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
            ) : (
              <div className="flex items-end justify-center gap-3.5">
                {/* Left Studio Product Cutout Card */}
                <div className="w-36 h-48 rounded-xl bg-[#FAF8F9] border border-white/80 shadow-[0_12px_28px_rgba(0,0,0,0.24)] p-3.5 flex flex-col justify-between">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-[#FCE7F3] text-[#9D174D] text-[9px] font-bold uppercase tracking-wider w-fit whitespace-nowrap">
                    {slide.showcaseLeftTag}
                  </span>
                  <div className="flex-1 flex items-center justify-center py-1.5 overflow-hidden">
                    <img
                      src={slide.showcaseLeftImg}
                      alt={slide.showcaseLeftTag}
                      referrerPolicy="no-referrer"
                      onError={handleImageFallbackError}
                      className="w-full h-24 object-contain"
                    />
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#111111] truncate text-center">
                    {settings.storeName} Pick
                  </p>
                </div>

                {/* Center Elevated Studio Product Cutout Card */}
                <div className="w-44 h-56 rounded-xl bg-white border border-white/90 shadow-[0_16px_40px_rgba(0,0,0,0.3)] p-3.5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#BE185D]">
                      10 Departments
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-[#9D174D] bg-[#FCE7F3] px-1.5 py-0.5 rounded-full">
                      COD
                    </span>
                  </div>
                  <div className="flex-1 rounded-xl bg-[#FAF8F9] p-2.5 my-1.5 flex items-center justify-center overflow-hidden">
                    <img
                      src={slide.showcaseMainImg}
                      alt={slide.showcaseMainTitle}
                      referrerPolicy="no-referrer"
                      onError={handleImageFallbackError}
                      className="w-full h-32 object-contain"
                    />
                  </div>
                  <p className="text-[11px] font-bold text-[#111111] truncate text-center">
                    {slide.showcaseMainTitle}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Campaign Copy */}
          <div className="md:col-span-7 text-center md:text-left space-y-3 order-1 md:order-2">
            <span className="inline-flex items-center bg-[#FCE7F3] text-[#9D174D] font-bold uppercase tracking-wider text-[10px] sm:text-[11px] px-3.5 py-1 rounded-full">
              {slide.kicker}
            </span>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-balance">
              {slide.headline}
              {slide.priceHighlight && (
                <>
                  {' '}
                  <span className="block sm:inline text-[#FBCFE8] text-3xl sm:text-4xl lg:text-5xl font-black tabular-nums mt-0.5 sm:mt-0">
                    {slide.priceHighlight}
                  </span>
                </>
              )}
            </h1>

            <p className="text-xs sm:text-sm text-zinc-200 max-w-md md:max-w-xl mx-auto md:mx-0 leading-relaxed">
              {slide.subtext}
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onShopNow(slide.target)}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-white hover:bg-[#FCE7F3] text-[#0D0D0D] text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shadow-[0_4px_14px_rgba(255,255,255,0.3)] hover:shadow-[0_8px_24px_rgba(255,255,255,0.4)]"
              >
                {slide.ctaLabel}
              </button>
              <div className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                <i className="fa-solid fa-shield-halved text-sm text-[#F9A8D4]" aria-hidden="true" />
                <span>{slide.badge}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Left / Right Slide Arrows */}
        <button
          type="button"
          onClick={() => setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)}
          aria-label="Previous slide"
          className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/40 hover:bg-[#9D174D] text-white flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer"
        >
          <i className="fa-solid fa-chevron-left text-xs" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
          aria-label="Next slide"
          className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/40 hover:bg-[#9D174D] text-white flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer"
        >
          <i className="fa-solid fa-chevron-right text-xs" aria-hidden="true" />
        </button>

        {/* Slide Dots */}
        <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === activeSlide ? 'w-6 bg-[#F43F5E]' : 'w-1.5 bg-white/40 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      </div>
      )}

      {/* 4 Trust Badges Bar */}
      {appearance.showTrustBadges && (
        <div
          className={`${
            appearance.showHeroBanner ? 'mt-4' : ''
          } bg-white dark:bg-[#141417] rounded-xl border border-[#27272A]/80 shadow-[0_2px_20px_rgba(0,0,0,0.1)] px-5 py-4 sm:py-5 sm:px-6 lg:px-8 transition-colors`}
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {TRUST_BADGES.map((badge) => (
              <div key={badge.title} className="flex items-center gap-3 px-2 py-1">
                <div className="w-9 h-9 rounded-xl bg-[#FCE7F3] dark:bg-[#27272A] text-[#9D174D] dark:text-[#F43F5E] flex items-center justify-center shrink-0">
                  <i className={`${badge.iconClass} text-base`} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex flex-col">
                  <p className="text-xs sm:text-[13px] font-bold text-[#111111] dark:text-white block">
                    {badge.title}
                  </p>
                  <p className="text-[11px] text-[#52525B] dark:text-zinc-400 block leading-relaxed">
                    {badge.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
