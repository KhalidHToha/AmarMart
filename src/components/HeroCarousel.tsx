import React, { useEffect, useState } from 'react';
import { HeroBannerSlide } from '../types/store';
import { handleImageFallbackError } from './ProductVisual';

interface HeroCarouselProps {
  /** Active slides only, in display order. */
  slides: HeroBannerSlide[];
  onNavigate: (targetType: HeroBannerSlide['targetType'], targetValue: string) => void;
  autoPlayMs?: number;
}

/**
 * Admin-managed hero banners.
 * - One slide: rendered statically (no arrows, dots, or timer).
 * - Two or more: auto-plays, pauses on hover/focus, and supports arrows + dots.
 */
export const HeroCarousel: React.FC<HeroCarouselProps> = ({ slides, onNavigate, autoPlayMs = 5500 }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const isCarousel = count > 1;

  // Keep the index valid when slides are added, removed, or deactivated.
  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  useEffect(() => {
    if (!isCarousel || paused) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [isCarousel, paused, count, autoPlayMs]);

  if (count === 0) return null;
  const current = slides[Math.min(index, count - 1)];

  const go = (next: number) => setIndex(((next % count) + count) % count);

  // Rendered as a plain function call (not a nested component) so React keeps the
  // same <img> element across renders and the banner image doesn't reload.
  const renderSlideImage = (slide: HeroBannerSlide) => (
    <picture className="absolute inset-0 block">
      {slide.mobileImageUrl && <source media="(max-width: 767px)" srcSet={slide.mobileImageUrl} />}
      <img
        src={slide.imageUrl || slide.mobileImageUrl}
        alt={slide.headline || slide.badgeText || 'Promotional banner'}
        referrerPolicy="no-referrer"
        onError={handleImageFallbackError}
        className="w-full h-full object-cover"
      />
    </picture>
  );

  return (
    <div
      className="relative rounded-lg overflow-hidden bg-[#0D0D0D] text-white border border-[#27272A] shadow-[0_8px_28px_rgba(0,0,0,0.12)] aspect-[16/7] min-h-[220px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-roledescription={isCarousel ? 'carousel' : undefined}
      aria-label="Promotional banners"
    >
      {/* Slides stack; only the current one is visible so the transition is a simple fade. */}
      {slides.map((slide, idx) => {
        const visible = idx === index;
        const hasImage = Boolean(slide.imageUrl || slide.mobileImageUrl);
        return (
          <div
            key={slide.id}
            aria-hidden={!visible}
            className={`absolute inset-0 transition-opacity duration-700 ${visible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
          >
            {hasImage ? (
              renderSlideImage(slide)
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#0D0D0D] via-[#240614] to-[#4C0519]" />
            )}
            {/* Scrim keeps copy readable over any image */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/10" />
          </div>
        );
      })}

      {/* Copy for the current slide */}
      <div className="relative z-10 h-full flex items-center px-8 sm:px-12 md:px-14 py-10">
        <div className="max-w-xl space-y-3 text-left">
          {current.badgeText && (
            <span className="inline-flex items-center bg-[#FCE7F3] text-[#9D174D] font-extrabold uppercase tracking-wider text-[10px] sm:text-[11px] px-3 py-1 rounded-full">
              {current.badgeText}
            </span>
          )}
          {current.headline && (
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-balance">
              {current.headline}
            </h1>
          )}
          {current.subtitle && (
            <p className="text-xs sm:text-sm text-zinc-200 max-w-md leading-relaxed">{current.subtitle}</p>
          )}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigate(current.targetType, current.targetValue)}
              className="min-h-[44px] px-6 py-2.5 rounded-lg bg-white hover:bg-[#FCE7F3] text-[#0D0D0D] text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              {current.buttonText}
            </button>
          </div>
        </div>
      </div>

      {isCarousel && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous banner"
            className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/40 hover:bg-[#9D174D] text-white flex items-center justify-center transition-all active:scale-[0.96] cursor-pointer"
          >
            <i className="fa-solid fa-chevron-left text-xs" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next banner"
            className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/40 hover:bg-[#9D174D] text-white flex items-center justify-center transition-all active:scale-[0.96] cursor-pointer"
          >
            <i className="fa-solid fa-chevron-right text-xs" aria-hidden="true" />
          </button>

          <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => go(idx)}
                aria-label={`Show banner ${idx + 1}`}
                aria-current={idx === index}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === index ? 'w-6 bg-[#F43F5E]' : 'w-1.5 bg-white/40 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
