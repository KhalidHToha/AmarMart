import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../data/catalog';
import { Product } from '../types/store';
import { EmiCalculatorModal } from './EmiCalculatorModal';
import { handleImageFallbackError, ProductVisual } from './ProductVisual';

interface ProductModalProps {
  product: Product | null;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, variant?: string, quantity?: number) => void;
  onBuyNow: (product: Product, variant?: string, quantity?: number) => void;
}

export interface ColorOption {
  label: string;
  hex: string;
}

export interface TierOption {
  label: string;
  priceDelta: number;
}

const COLOR_HEX_MAP: Record<string, string> = {
  black: '#18181B',
  midnight: '#1E293B',
  obsidian: '#0F172A',
  charcoal: '#334155',
  graphite: '#3F3F46',
  titanium: '#94A3B8',
  silver: '#CBD5E1',
  white: '#F8FAFC',
  pearl: '#F1F5F9',
  ivory: '#FEFCE8',
  cream: '#FEF3C7',
  crimson: '#E11D48',
  red: '#DC2626',
  maroon: '#881337',
  magenta: '#BE185D',
  gold: '#D97706',
  golden: '#F59E0B',
  mustard: '#CA8A04',
  tan: '#B45309',
  brown: '#78350F',
  walnut: '#78350F',
  oak: '#D97706',
  teak: '#92400E',
  mahogany: '#7F1D1D',
  blue: '#2563EB',
  navy: '#1E3A8A',
  royal: '#1D4ED8',
  aurora: '#0EA5E9',
  glacier: '#38BDF8',
  cyan: '#06B6D4',
  green: '#10B981',
  emerald: '#059669',
  olive: '#65A30D',
  mint: '#34D399',
  pink: '#EC4899',
  lilac: '#A855F7',
  lavender: '#8B5CF6',
  orange: '#F97316',
};

const inferSwatchHex = (name: string, fallback: string): string => {
  const lower = name.toLowerCase();
  for (const [key, hex] of Object.entries(COLOR_HEX_MAP)) {
    if (lower.includes(key)) return hex;
  }
  return fallback;
};

export const getColorOptions = (product: Product): ColorOption[] => {
  const fromProduct = (product.variants || []).map((v) => ({
    label: v,
    hex: inferSwatchHex(v, product.accentColor),
  }));

  if (fromProduct.length > 0) {
    return fromProduct;
  }

  return [{ label: 'Standard Edition', hex: product.accentColor || '#111111' }];
};

export const getTierOptions = (product: Product): { labelTitle: string; options: TierOption[] } | null => {
  if (product.sizes && product.sizes.length > 0) {
    const isGrocery =
      product.categoryKey === 'organic-grocery' ||
      product.subCategory.toLowerCase().includes('grocery');
    return {
      labelTitle: isGrocery ? 'Pack / Weight' : 'Select Size',
      options: product.sizes.map((sz) => ({ label: sz, priceDelta: 0 })),
    };
  }

  if (product.subCategory === 'Smartphones') {
    return {
      labelTitle: 'RAM / Storage',
      options: [
        { label: '8GB / 128GB', priceDelta: 0 },
        { label: '8GB / 256GB', priceDelta: 3000 },
        { label: '12GB / 512GB', priceDelta: 7000 },
      ],
    };
  }

  if (product.subCategory === 'Feature Phone') {
    return {
      labelTitle: 'Storage / Bundle',
      options: [
        { label: 'Standard Dual SIM', priceDelta: 0 },
        { label: 'With 32GB MicroSD', priceDelta: 450 },
      ],
    };
  }

  return null;
};

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}) => {
  const { settings } = useStore();
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedTierIdx, setSelectedTierIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [emiOpen, setEmiOpen] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Main thumbnail first, then up to three gallery angles, de-duplicated.
  const galleryView = useMemo(() => {
    if (!product) return [];
    const all = [product.imageUrl, ...(product.galleryImages ?? [])].filter(
      (src): src is string => typeof src === 'string' && src.trim().length > 0
    );
    return [...new Set(all)].slice(0, 4);
  }, [product]);

  const colorOptions = useMemo(
    () => (product ? getColorOptions(product) : []),
    [product]
  );

  const tierConfig = useMemo(
    () => (product ? getTierOptions(product) : null),
    [product]
  );

  useEffect(() => {
    setSelectedColorIdx(0);
    setSelectedTierIdx(0);
    setQuantity(1);
    setEmiOpen(false);
    setActiveImageIdx(0);
  }, [product?.id]);

  if (!product) return null;

  const activeColor = colorOptions[selectedColorIdx] || colorOptions[0];
  const activeTier = tierConfig
    ? tierConfig.options[selectedTierIdx] || tierConfig.options[0]
    : null;

  const adjustedPrice = product.price + (activeTier?.priceDelta || 0);
  const adjustedOriginalPrice = product.originalPrice + (activeTier?.priceDelta || 0);
  const savings = Math.max(0, adjustedOriginalPrice - adjustedPrice);
  const adjustedDiscountPercent =
    adjustedOriginalPrice > adjustedPrice
      ? Math.round(((adjustedOriginalPrice - adjustedPrice) / adjustedOriginalPrice) * 100)
      : product.discountPercent;

  const totalAmount = adjustedPrice * quantity;
  const fullVariantLabel = activeTier
    ? `${activeColor.label} · ${activeTier.label}`
    : activeColor.label;
  const monthlyFrom = Math.ceil(adjustedPrice / 12);
  const showEmi = adjustedPrice >= 5000;
  const isOutOfStock = product.stock <= 0 || !product.inStock;
  const maxQty = Math.max(1, Math.min(10, product.stock));

  const configuredProduct: Product = {
    ...product,
    price: adjustedPrice,
    originalPrice: adjustedOriginalPrice,
    discountPercent: adjustedDiscountPercent,
    accentColor: activeColor.hex,
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
          aria-hidden="true"
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          className="relative z-10 w-full max-w-4xl bg-white dark:bg-[#141417] rounded-lg shadow-[0_20px_50px_rgba(0,0,0,0.22)] overflow-hidden border border-[#E4E4E7] dark:border-[#27272A] max-h-[92vh] overflow-y-auto no-scrollbar"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="absolute right-4 top-4 z-20 w-10 h-10 rounded-lg bg-[#FAF8F9] dark:bg-[#09090B] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] text-[#111111] dark:text-white flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-base" aria-hidden="true" />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left Large Product Showcase */}
            <div className="md:col-span-5 bg-[#FAF8F9] dark:bg-[#09090B] p-6 sm:p-8 flex flex-col items-center justify-between border-b md:border-b-0 md:border-r border-[#E4E4E7] dark:border-[#27272A]">
              <div className="w-full flex items-center justify-between gap-2">
                {isOutOfStock ? (
                  <span className="px-2.5 py-1 rounded bg-[#0D0D0D] dark:bg-[#27272A] text-white text-[11px] font-bold uppercase tracking-wider">
                    Out of Stock
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded bg-[#FCE7F3] text-[#9D174D] dark:bg-[#EC4899]/20 dark:text-[#F9A8D4] text-[11px] font-bold uppercase tracking-wider tabular-nums">
                    -{adjustedDiscountPercent}% OFF
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                    isWishlisted
                      ? 'border-[#F9A8D4] dark:border-[#EC4899]/40 bg-[#FCE7F3] dark:bg-[#EC4899]/15 text-[#9D174D] dark:text-[#F43F5E]'
                      : 'border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#141417] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#BE185D] dark:hover:text-[#F43F5E]'
                  }`}
                >
                  <i className={`${isWishlisted ? 'fa-solid' : 'fa-regular'} fa-heart text-xs`} aria-hidden="true" />
                  <span>{isWishlisted ? 'Saved' : 'Save'}</span>
                </button>
              </div>

              <div className="w-full aspect-square max-h-72 my-4 bg-white dark:bg-[#141417] p-4 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center">
                <ProductVisual
                  type={product.visualType}
                  accentColor={activeColor.hex}
                  secondaryColor={product.secondaryColor}
                  brand={product.brand}
                  imageUrl={galleryView[activeImageIdx] ?? product.imageUrl}
                  name={product.name}
                  className="w-full h-full"
                />
              </div>

              {/* Gallery thumbnail switcher: only shown when extra images exist */}
              {galleryView.length > 1 && (
                <div className="w-full flex items-center gap-2 overflow-x-auto no-scrollbar" role="group" aria-label="Product images">
                  {galleryView.map((src, idx) => (
                    <button
                      key={`${src}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`Show image ${idx + 1}`}
                      aria-pressed={activeImageIdx === idx}
                      className={`w-14 h-14 shrink-0 rounded-md border bg-white dark:bg-[#141417] p-1 flex items-center justify-center overflow-hidden cursor-pointer transition-colors ${
                        activeImageIdx === idx
                          ? 'border-[#111827] dark:border-white ring-1 ring-[#111827] dark:ring-white'
                          : 'border-[#E4E4E7] dark:border-[#27272A] hover:border-[#111827] dark:hover:border-white'
                      }`}
                    >
                      <img
                        src={src}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={handleImageFallbackError}
                        className="w-full h-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Warranty & Authenticity Strip */}
              <div className="w-full grid grid-cols-2 gap-2 pt-3 border-t border-[#E4E4E7] dark:border-[#27272A]">
                <div className="flex items-center gap-2 bg-white dark:bg-[#141417] rounded-lg p-2.5 border border-[#E4E4E7] dark:border-[#27272A]">
                  <i className="fa-solid fa-shield-halved text-sm text-[#BE185D] dark:text-[#F43F5E] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-[#52525B] dark:text-[#A1A1AA] font-semibold uppercase tracking-wider">Warranty</p>
                    <p className="text-[11px] font-bold text-[#111111] dark:text-white truncate">
                      {product.warranty}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-white dark:bg-[#141417] rounded-lg p-2.5 border border-[#E4E4E7] dark:border-[#27272A]">
                  <i className="fa-solid fa-rotate text-sm text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-[#52525B] dark:text-[#A1A1AA] font-semibold uppercase tracking-wider">Return</p>
                    <p className="text-[11px] font-bold text-[#111111] dark:text-white truncate">
                      7-Day Easy
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Detailed Specifications & Purchase Controls */}
            <div className="md:col-span-7 p-6 sm:p-7 space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  <span className="font-extrabold uppercase tracking-wider text-[#111111] dark:text-white">{product.brand}</span>
                  <span>·</span>
                  <span>{product.subCategory}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-amber-500 font-bold">
                    <i className="fa-solid fa-star text-xs" aria-hidden="true" />
                    {product.rating}
                  </span>
                  <span>({product.reviewCount} verified reviews)</span>
                  {product.sku && (
                    <>
                      <span>·</span>
                      <span className="font-mono-num font-bold text-[#111111] dark:text-white">SKU {product.sku}</span>
                    </>
                  )}
                </div>

                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111111] dark:text-white mt-1.5 leading-snug">
                  {product.name}
                </h2>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold">
                    <i className="fa-solid fa-shield-halved text-xs" aria-hidden="true" />
                    <span>100% Authentic · {product.warranty}</span>
                  </div>
                  {isOutOfStock && (
                    <span className="px-2.5 py-1 rounded bg-[#FCE7F3] dark:bg-[#EC4899]/20 border border-[#F9A8D4] dark:border-[#EC4899]/40 text-[#9D174D] dark:text-[#F9A8D4] text-[11px] font-bold uppercase tracking-wider">
                      Currently Out of Stock
                    </span>
                  )}
                </div>
              </div>

              {/* Dynamic BDT Price, Savings & View EMI Plans */}
              <div className="rounded-lg bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] p-4 space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-2xl sm:text-3xl font-extrabold text-[#111111] dark:text-[#F43F5E] tabular-nums tracking-tight">
                      {formatBDT(adjustedPrice)}
                    </span>
                    <span className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] line-through tabular-nums">
                      {formatBDT(adjustedOriginalPrice)}
                    </span>
                  </div>
                  {savings > 0 && (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#9D174D] dark:text-[#F9A8D4] bg-[#FCE7F3] dark:bg-[#EC4899]/20 px-2.5 py-1 rounded tabular-nums">
                      Save {formatBDT(savings)} ({adjustedDiscountPercent}% OFF)
                    </span>
                  )}
                </div>

                {showEmi && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4E4E7] dark:border-[#27272A]">
                    <span className="text-xs text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                      0% EMI from{' '}
                      <strong className="text-[#111111] dark:text-white">
                        {formatBDT(monthlyFrom)}/mo
                      </strong>{' '}
                      for 12 months
                    </span>
                    <button
                      type="button"
                      onClick={() => setEmiOpen(true)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#141417] border border-[#BE185D]/40 dark:border-[#F43F5E]/40 hover:bg-[#BE185D] dark:hover:bg-[#F43F5E] text-[#BE185D] dark:text-[#F43F5E] hover:text-white text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <i className="fa-solid fa-calculator text-xs" aria-hidden="true" />
                      <span>View EMI Plans</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Interactive Color / Variant Selector */}
              <div>
                <p className="text-xs font-bold text-[#52525B] dark:text-[#A1A1AA] mb-2">
                  Color / Variant:{' '}
                  <span className="text-[#111111] dark:text-white">{activeColor.label}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {colorOptions.map((c, idx) => {
                    const isSelected = idx === selectedColorIdx;
                    return (
                      <button
                        key={c.label}
                        type="button"
                        onClick={() => setSelectedColorIdx(idx)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#0D0D0D] dark:border-[#F43F5E] bg-[#0D0D0D] dark:bg-[#F43F5E] text-white shadow-2xs'
                            : 'border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] text-[#111111] dark:text-[#A1A1AA] hover:border-[#0D0D0D] dark:hover:border-white'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{c.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Size / Pack / Storage Options (Category-Specific) */}
              {tierConfig && activeTier && (
                <div>
                  <p className="text-xs font-bold text-[#52525B] dark:text-[#A1A1AA] mb-2">
                    {tierConfig.labelTitle}:{' '}
                    <span className="text-[#111111] dark:text-white">{activeTier.label}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {tierConfig.options.map((opt, idx) => {
                      const isSelected = idx === selectedTierIdx;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setSelectedTierIdx(idx)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer tabular-nums ${
                            isSelected
                              ? 'border-[#BE185D] dark:border-[#F43F5E] bg-[#FCE7F3] dark:bg-[#EC4899]/20 text-[#9D174D] dark:text-[#F9A8D4] ring-1 ring-[#BE185D] dark:ring-[#F43F5E]'
                              : 'border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] text-[#111111] dark:text-[#A1A1AA] hover:border-[#0D0D0D] dark:hover:border-white'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {opt.priceDelta > 0 && (
                            <span className="ml-1.5 text-[10px] opacity-80">
                              (+{formatBDT(opt.priceDelta)})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Key Highlights (falls back to specs for products saved before highlights existed) */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] mb-1.5">
                  {product.highlights && product.highlights.length > 0 ? 'Key Highlights' : 'Full Specifications'}
                </h3>
                <ul className="grid grid-cols-1 gap-1.5 bg-[#FAF8F9] dark:bg-[#09090B] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] p-3">
                  {(product.highlights && product.highlights.length > 0 ? product.highlights : product.specs).map(
                    (spec) => (
                      <li key={spec} className="flex items-start gap-2 text-xs text-[#111111] dark:text-[#A1A1AA]">
                        <i className="fa-solid fa-circle-check text-xs text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{spec}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>

              {/* Full product description */}
              {product.description && product.description.trim() && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] mb-1.5">
                    About this product
                  </h3>
                  <p className="text-xs leading-relaxed text-[#111111] dark:text-[#A1A1AA] whitespace-pre-line">
                    {product.description}
                  </p>
                </div>
              )}

              {/* Quantity Selector & Subtotal */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-[#52525B] dark:text-[#A1A1AA]">Quantity:</span>
                  <div className="inline-flex items-center border border-[#E4E4E7] dark:border-[#27272A] rounded-lg bg-white dark:bg-[#09090B]">
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="w-9 h-9 flex items-center justify-center text-[#111111] dark:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#141417] rounded-l-lg cursor-pointer disabled:opacity-40"
                    >
                      <i className="fa-solid fa-minus text-xs" aria-hidden="true" />
                    </button>
                    <span className="w-10 text-center text-sm font-extrabold tabular-nums text-[#111111] dark:text-white">
                      {isOutOfStock ? 0 : quantity}
                    </span>
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      aria-label="Increase quantity"
                      className="w-9 h-9 flex items-center justify-center text-[#111111] dark:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#141417] rounded-r-lg cursor-pointer disabled:opacity-40"
                    >
                      <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">Total Price</p>
                  <p className="text-base font-extrabold text-[#111111] dark:text-white tabular-nums">
                    {formatBDT(isOutOfStock ? 0 : totalAmount)}
                  </p>
                </div>
              </div>

              {/* Delivery Info */}
              <div className="rounded-lg bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] px-3.5 py-2 flex items-center gap-2 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                <i className="fa-solid fa-truck-fast text-sm text-[#BE185D] dark:text-[#F43F5E] shrink-0" aria-hidden="true" />
                <span>
                  Inside Dhaka{' '}
                  <strong className="text-[#111111] dark:text-white">
                    {formatBDT(settings.insideDhakaFee)}
                  </strong>{' '}
                  (24h Express) · Outside Dhaka{' '}
                  <strong className="text-[#111111] dark:text-white">
                    {formatBDT(settings.outsideDhakaFee)}
                  </strong>{' '}
                  (2–3 Days COD)
                </span>
              </div>

              {/* Primary CTAs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => {
                    onAddToCart(configuredProduct, fullVariantLabel, quantity);
                    onClose();
                  }}
                  className={`min-h-[44px] py-3 px-4 rounded-lg border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                    isOutOfStock
                      ? 'border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] text-[#52525B] cursor-not-allowed'
                      : 'border-[#E11D48] text-[#E11D48] hover:bg-[#E11D48] hover:text-white cursor-pointer'
                  }`}
                >
                  <i className="fa-solid fa-bag-shopping text-sm" aria-hidden="true" />
                  <span>{isOutOfStock ? 'Out of Stock' : `Add to Bag (${quantity})`}</span>
                </button>
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => {
                    onBuyNow(configuredProduct, fullVariantLabel, quantity);
                    onClose();
                  }}
                  className={`min-h-[44px] py-3 px-4 rounded-lg text-xs font-extrabold uppercase tracking-wider tabular-nums transition-all active:scale-[0.98] ${
                    isOutOfStock
                      ? 'bg-[#E4E4E7] dark:bg-[#27272A] text-[#52525B] cursor-not-allowed'
                      : 'bg-[#E11D48] hover:bg-[#BE123C] text-white cursor-pointer'
                  }`}
                >
                  {isOutOfStock ? 'Unavailable' : `Order Now · ${formatBDT(totalAmount)}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 0% EMI Calculator Modal */}
      <EmiCalculatorModal
        isOpen={emiOpen}
        productName={product.name}
        variantLabel={fullVariantLabel}
        price={adjustedPrice}
        onClose={() => setEmiOpen(false)}
      />
    </>
  );
};
