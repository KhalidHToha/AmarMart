import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../data/catalog';
import { findProductByRouteKey } from '../services/storeService';
import { Product } from '../types/store';
import { getColorOptions, getTierOptions } from './ProductModal';
import { ProductCard } from './ProductCard';
import { handleImageFallbackError, ProductVisual } from './ProductVisual';

interface SingleProductPageProps {
  /** Slug or product ID from the URL. */
  productKey: string | null;
  products: Product[];
  wishlistIds: string[];
  compareIds: string[];
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (product: Product) => void;
  onAddToCart: (product: Product, variant?: string, quantity?: number) => void;
  onBuyNow: (product: Product, variant?: string, quantity?: number) => void;
  onOpenProductPage: (product: Product) => void;
  onOpenCategory: (categoryKey: string, label: string) => void;
  onBackToHome: () => void;
  onQuickPreview: (product: Product) => void;
}

type TabKey = 'description' | 'information' | 'reviews';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'description', label: 'Description' },
  { key: 'information', label: 'Additional Information' },
  { key: 'reviews', label: 'Customer Reviews' },
];

/** Builds the share/copy URL for this product on the current site. */
const productUrl = (product: Product): string => {
  const key = product.slug ?? product.id;
  return `${window.location.origin}/product/${key}`;
};

const Stars: React.FC<{ rating: number }> = ({ rating }) => {
  const rounded = Math.round(rating * 2) / 2;
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500" aria-label={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <i
          key={i}
          className={`${rounded >= i ? 'fa-solid' : rounded >= i - 0.5 ? 'fa-solid fa-star-half-stroke' : 'fa-regular'} fa-star text-xs`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
};

export const SingleProductPage: React.FC<SingleProductPageProps> = ({
  productKey,
  products,
  wishlistIds,
  compareIds,
  onToggleWishlist,
  onToggleCompare,
  onAddToCart,
  onBuyNow,
  onOpenProductPage,
  onOpenCategory,
  onBackToHome,
  onQuickPreview,
}) => {
  const { settings } = useStore();
  const product = useMemo(
    () => (productKey ? findProductByRouteKey(products, productKey) : undefined),
    [products, productKey]
  );

  const [activeImage, setActiveImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [colorIdx, setColorIdx] = useState(0);
  const [tierIdx, setTierIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState<TabKey>('description');
  const [copied, setCopied] = useState(false);
  const [addedNotice, setAddedNotice] = useState(false);

  const colorOptions = useMemo(() => (product ? getColorOptions(product) : []), [product]);
  const tierConfig = useMemo(() => (product ? getTierOptions(product) : null), [product]);

  // Reset selections and the gallery whenever the product changes.
  useEffect(() => {
    setActiveImage(0);
    setColorIdx(0);
    setTierIdx(0);
    setQuantity(1);
    setTab('description');
    setZoomed(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [product?.id]);

  const gallery = useMemo(() => {
    if (!product) return [];
    const all = [product.imageUrl, ...(product.galleryImages ?? [])].filter(
      (src): src is string => typeof src === 'string' && src.trim().length > 0
    );
    return [...new Set(all)].slice(0, 4);
  }, [product]);

  const related = useMemo(() => {
    if (!product) return [];
    const sameCategory = products.filter(
      (p) =>
        p.id !== product.id &&
        p.isActive !== false &&
        (p.categoryKey ? p.categoryKey === product.categoryKey : p.subCategory === product.subCategory)
    );
    // Prefer same sub-category, then fill with other active items so the row is never empty.
    const sorted = [
      ...sameCategory.filter((p) => p.subCategory === product.subCategory),
      ...sameCategory.filter((p) => p.subCategory !== product.subCategory),
    ];
    return sorted.slice(0, 5);
  }, [products, product]);

  if (!product) {
    return (
      <main className="flex-1 max-w-[820px] w-full mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[#E11D48]">Product not found</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] dark:text-white">
          We could not find that product
        </h1>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
          It may have been removed, or the link is out of date.
        </p>
        <button
          type="button"
          onClick={onBackToHome}
          className="mt-2 px-6 py-3 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-[0_4px_14px_rgba(225,29,72,0.35)] hover:shadow-[0_8px_24px_rgba(225,29,72,0.45)]"
        >
          Back to Home
        </button>
      </main>
    );
  }

  const isOutOfStock = product.stock <= 0 || !product.inStock;
  const isWishlisted = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const maxQty = Math.max(1, Math.min(10, product.stock));

  const activeColor = colorOptions[colorIdx] || colorOptions[0];
  const activeTier = tierConfig ? tierConfig.options[tierIdx] || tierConfig.options[0] : null;
  const price = product.price + (activeTier?.priceDelta || 0);
  const originalPrice = product.originalPrice + (activeTier?.priceDelta || 0);
  const discount =
    originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : product.discountPercent;
  const savings = Math.max(0, originalPrice - price);

  // Cart variant label matches the quick-view modal: "Color · Size".
  const variantLabel = activeTier ? `${activeColor.label} · ${activeTier.label}` : activeColor.label;
  const configured: Product = { ...product, price, originalPrice, discountPercent: discount };

  const stockState =
    product.stock <= 0 || !product.inStock
      ? { label: 'Out of stock', tone: 'text-[#E11D48] bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900' }
      : product.stock < 5
      ? { label: `Only ${product.stock} left`, tone: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900' }
      : { label: 'In stock', tone: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900' };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(productUrl(product));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy this product link:', productUrl(product));
    }
  };

  const shareOnWhatsApp = () => {
    const text = `${product.name} — ${formatBDT(price)}\n${productUrl(product)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    onAddToCart(configured, variantLabel, quantity);
    setAddedNotice(true);
    window.setTimeout(() => setAddedNotice(false), 1400);
  };

  const handleOrderNow = () => {
    if (isOutOfStock) return;
    onBuyNow(configured, variantLabel, quantity);
  };

  const highlights = product.highlights && product.highlights.length > 0 ? product.highlights : product.specs;

  return (
    <main className="flex-1 w-full">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* Breadcrumb: Home > Category > Product */}
        <nav aria-label="Breadcrumb" className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <button type="button" onClick={onBackToHome} className="font-semibold hover:text-[#E11D48] cursor-pointer">
                Home
              </button>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <button
                type="button"
                onClick={() => onOpenCategory(product.categoryKey ?? 'mens-fashion', product.subCategory)}
                className="font-semibold hover:text-[#E11D48] cursor-pointer"
              >
                {product.subCategory}
              </button>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[#111111] dark:text-white font-semibold truncate max-w-[50vw]" aria-current="page">
              {product.name}
            </li>
          </ol>
        </nav>

        {/* Main product: gallery + purchase box */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div
              className="relative aspect-square rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 bg-white dark:bg-[#141417] p-6 overflow-hidden shadow-[0_2px_16px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.3)] transition-colors"
              onMouseEnter={() => setZoomed(true)}
              onMouseLeave={() => setZoomed(false)}
            >
              <div className={`w-full h-full flex items-center justify-center transition-transform duration-300 ${zoomed ? 'scale-125' : 'scale-100'} ${isOutOfStock ? 'opacity-50 grayscale' : ''}`}>
                <ProductVisual
                  type={product.visualType}
                  accentColor={activeColor.hex}
                  secondaryColor={product.secondaryColor}
                  brand={product.brand}
                  imageUrl={gallery[activeImage] ?? product.imageUrl}
                  name={product.name}
                  className="w-full h-full"
                />
              </div>
            </div>

            {gallery.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar" role="group" aria-label="Product images">
                {gallery.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    aria-label={`Show image ${idx + 1}`}
                    aria-pressed={activeImage === idx}
                    className={`w-16 h-16 shrink-0 rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 bg-white dark:bg-[#141417] p-1 flex items-center justify-center overflow-hidden cursor-pointer ${
                      activeImage === idx
                        ? 'border-[#111827] dark:border-white ring-1 ring-[#111827] dark:ring-white'
                        : 'border-[#E4E4E7] dark:border-[#27272A] hover:border-[#111827] dark:hover:border-white'
                    }`}
                  >
                    <img src={src} alt="" referrerPolicy="no-referrer" onError={handleImageFallbackError} className="w-full h-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: purchase box */}
          <div className="lg:col-span-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-xl bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7]/70 dark:border-[#27272A]/80 text-[11px] font-extrabold uppercase tracking-wider text-[#111111] dark:text-white">
                {product.brand}
              </span>
              {product.isNew && (
                <span className="px-2 py-1 rounded bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 text-[10px] font-extrabold uppercase tracking-wider">
                  New
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-[#111111] dark:text-white">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <span className="inline-flex items-center gap-2">
                <Stars rating={product.rating} />
                <span className="font-bold text-[#111111] dark:text-white">{product.rating}</span>
              </span>
              <span>{product.reviewCount} reviews</span>
              {product.sku && (
                <span>
                  SKU <span className="font-mono-num font-bold text-[#111111] dark:text-white">{product.sku}</span>
                </span>
              )}
            </div>

            {/* Price */}
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-3xl font-extrabold text-[#111111] dark:text-[#F43F5E] tabular-nums tracking-tight">
                {formatBDT(price)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-sm text-[#52525B] dark:text-[#A1A1AA] line-through tabular-nums">
                    {formatBDT(originalPrice)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#FCE7F3] dark:bg-[#EC4899]/20 text-[#9D174D] dark:text-[#F9A8D4] text-[11px] font-extrabold tabular-nums">
                    -{discount}%
                  </span>
                  {savings > 0 && (
                    <span className="text-xs font-bold text-[#9D174D] dark:text-[#F9A8D4]">Save {formatBDT(savings)}</span>
                  )}
                </>
              )}
            </div>

            <div>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${stockState.tone}`}>
                <i className="fa-solid fa-circle text-[6px]" aria-hidden="true" />
                {stockState.label}
              </span>
            </div>

            {/* Color selector */}
            {colorOptions.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#111111] dark:text-white">
                  Color: <span className="font-semibold text-[#52525B] dark:text-[#A1A1AA]">{activeColor.label}</span>
                </p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Color">
                  {colorOptions.map((opt, idx) => (
                    <button
                      key={opt.label}
                      type="button"
                      role="radio"
                      aria-checked={colorIdx === idx}
                      aria-label={opt.label}
                      title={opt.label}
                      onClick={() => setColorIdx(idx)}
                      className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                        colorIdx === idx ? 'border-[#111827] dark:border-white ring-2 ring-offset-2 ring-[#111827] dark:ring-white dark:ring-offset-[#09090B]' : 'border-[#E4E4E7] dark:border-[#27272A]'
                      }`}
                      style={{ backgroundColor: opt.hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Size / pack selector */}
            {tierConfig && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#111111] dark:text-white">{tierConfig.labelTitle}</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={tierConfig.labelTitle}>
                  {tierConfig.options.map((opt, idx) => (
                    <button
                      key={opt.label}
                      type="button"
                      role="radio"
                      aria-checked={tierIdx === idx}
                      onClick={() => setTierIdx(idx)}
                      className={`min-w-[52px] h-10 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        tierIdx === idx
                          ? 'border-[#111827] dark:border-white bg-[#111827] dark:bg-white text-white dark:text-[#09090B] shadow-[0_4px_14px_rgba(0,0,0,0.18)]'
                          : 'border-[#E4E4E7]/70 dark:border-[#27272A]/80 text-[#111111] dark:text-white hover:border-[#111827] dark:hover:border-white hover:bg-[#FAF8F9] dark:hover:bg-[#141417]'
                      }`}
                    >
                      {opt.label}
                      {opt.priceDelta > 0 && <span className="ml-1 font-semibold opacity-70">+{formatBDT(opt.priceDelta)}</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-[#111111] dark:text-white">Quantity</span>
              <div className="inline-flex items-center rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 bg-white dark:bg-[#141417] shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 flex items-center justify-center text-[#111111] dark:text-white disabled:opacity-40 cursor-pointer"
                >
                  <i className="fa-solid fa-minus text-xs" aria-hidden="true" />
                </button>
                <span className="w-10 text-center text-sm font-extrabold tabular-nums text-[#111111] dark:text-white" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={quantity >= maxQty || isOutOfStock}
                  aria-label="Increase quantity"
                  className="w-10 h-10 flex items-center justify-center text-[#111111] dark:text-white disabled:opacity-40 cursor-pointer"
                >
                  <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Primary actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleOrderNow}
                disabled={isOutOfStock}
                className="min-h-[52px] px-5 py-3.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-extrabold uppercase tracking-wider transition-colors cursor-pointer shadow-[0_4px_14px_rgba(225,29,72,0.35)] hover:shadow-[0_8px_24px_rgba(225,29,72,0.45)]"
              >
                Order Now
              </button>
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className="min-h-[52px] px-5 py-3.5 rounded-xl border-2 border-[#E11D48] text-[#E11D48] hover:bg-[#E11D48] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed text-sm font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
              >
                {addedNotice ? 'Added to cart' : 'Add to Cart'}
              </button>
            </div>

            {/* Secondary actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-pressed={isWishlisted}
                className={`inline-flex items-center gap-2 h-10 px-4 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  isWishlisted
                    ? 'border-[#F9A8D4] dark:border-[#EC4899]/40 bg-[#FCE7F3] dark:bg-[#EC4899]/15 text-[#9D174D] dark:text-[#F43F5E]'
                    : 'border-[#E4E4E7]/70 dark:border-[#27272A]/80 text-[#111111] dark:text-white hover:border-[#111111] dark:hover:border-white'
                }`}
              >
                <i className={`${isWishlisted ? 'fa-solid' : 'fa-regular'} fa-heart`} aria-hidden="true" />
                {isWishlisted ? 'Saved to wishlist' : 'Add to wishlist'}
              </button>
              <button
                type="button"
                onClick={() => onToggleCompare(product)}
                aria-pressed={isCompared}
                className={`inline-flex items-center gap-2 h-10 px-4 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  isCompared
                    ? 'border-[#BE185D] bg-[#FCE7F3] dark:bg-[#EC4899]/15 text-[#9D174D] dark:text-[#F43F5E]'
                    : 'border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-white hover:border-[#111111] dark:hover:border-white'
                }`}
              >
                <i className="fa-solid fa-right-left" aria-hidden="true" />
                {isCompared ? 'In compare' : 'Compare'}
              </button>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] text-xs font-bold text-[#111111] dark:text-white hover:border-[#111111] dark:hover:border-white cursor-pointer"
              >
                <i className={`fa-solid ${copied ? 'fa-check' : 'fa-link'}`} aria-hidden="true" />
                {copied ? 'Link copied' : 'Copy product link'}
              </button>
              <button
                type="button"
                onClick={shareOnWhatsApp}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#25D366] hover:bg-[#1EBE5A] text-white text-xs font-bold cursor-pointer transition-colors shadow-[0_4px_14px_rgba(37,211,102,0.35)] hover:shadow-[0_8px_24px_rgba(37,211,102,0.45)]"
              >
                <i className="fa-brands fa-whatsapp" aria-hidden="true" />
                Share on WhatsApp
              </button>
            </div>

            {/* Trust strip */}
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
              {[
                { icon: 'fa-solid fa-shield-halved', title: 'Authentic', sub: product.warranty },
                { icon: 'fa-solid fa-truck-fast', title: 'Fast delivery', sub: 'Dhaka & all districts' },
                { icon: 'fa-solid fa-rotate', title: '7-day return', sub: 'Size & product exchange' },
              ].map((item) => (
                <li key={item.title} className="flex items-center gap-2.5 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#141417] p-3">
                  <i className={`${item.icon} text-[#BE185D] dark:text-[#F43F5E]`} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-[#111111] dark:text-white truncate">{item.title}</span>
                    <span className="block text-[11px] text-[#52525B] dark:text-[#A1A1AA] truncate">{item.sub}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Tabs */}
        <section className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#141417]">
          <div role="tablist" aria-label="Product information" className="flex flex-wrap border-b border-[#E4E4E7] dark:border-[#27272A] px-2 sm:px-4">
            {TABS.map((t) => (
              <button
                key={t.key}
                id={`tab-${t.key}`}
                role="tab"
                type="button"
                aria-selected={tab === t.key}
                aria-controls={`panel-${t.key}`}
                onClick={() => setTab(t.key)}
                className={`px-4 py-3.5 text-xs sm:text-sm font-extrabold uppercase tracking-wider border-b-2 -mb-px cursor-pointer transition-colors ${
                  tab === t.key
                    ? 'border-[#E11D48] text-[#111111] dark:text-white'
                    : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-5 sm:p-7">
            {tab === 'description' && (
              <div id="panel-description" role="tabpanel" aria-labelledby="tab-description" className="space-y-5 max-w-3xl">
                {product.description && product.description.trim() ? (
                  <p className="text-sm leading-7 text-[#3F3F46] dark:text-[#D4D4D8] whitespace-pre-line">{product.description}</p>
                ) : (
                  <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">No detailed description has been added for this product yet.</p>
                )}
                {highlights.length > 0 && (
                  <div>
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] mb-2">Key highlights</h2>
                    <ul className="space-y-2">
                      {highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2.5 text-sm text-[#111111] dark:text-[#D4D4D8]">
                          <i className="fa-solid fa-circle-check text-emerald-600 dark:text-emerald-400 mt-1 text-xs" aria-hidden="true" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {tab === 'information' && (
              <div id="panel-information" role="tabpanel" aria-labelledby="tab-information" className="max-w-2xl">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
                    {[
                      { k: 'Brand', v: product.brand },
                      { k: 'SKU', v: product.sku ?? '—' },
                      { k: 'Category', v: product.subCategory },
                      { k: 'Warranty', v: product.warranty },
                      { k: 'Available sizes', v: product.sizes && product.sizes.length > 0 ? product.sizes.join(', ') : '—' },
                      { k: 'Available colors', v: (product.variants ?? []).length > 0 ? (product.variants ?? []).join(', ') : '—' },
                    ].map((row) => (
                      <tr key={row.k}>
                        <th scope="row" className="py-3 pr-4 text-left font-bold text-[#111111] dark:text-white w-44">{row.k}</th>
                        <td className="py-3 text-[#3F3F46] dark:text-[#D4D4D8]">{row.v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'reviews' && (
              <div id="panel-reviews" role="tabpanel" aria-labelledby="tab-reviews" className="space-y-4 max-w-2xl">
                <div className="flex flex-wrap items-center gap-4 rounded-xl bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7]/70 dark:border-[#27272A]/80 p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                  <span className="text-4xl font-extrabold tabular-nums text-[#111111] dark:text-white">{product.rating}</span>
                  <div className="space-y-1">
                    <Stars rating={product.rating} />
                    <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">Based on {product.reviewCount} verified reviews</p>
                  </div>
                </div>
                <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                  Written reviews are not shown on this page yet. Customers who buy this product can share feedback through our helpline at{' '}
                  <span className="font-bold text-[#111111] dark:text-white">{settings.helplineNumber}</span>.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Related products */}
        {related.length > 0 && (
          <section className="space-y-4" aria-labelledby="related-heading">
            <h2 id="related-heading" className="text-lg sm:text-xl font-extrabold tracking-tight text-[#111111] dark:text-white">
              Related products
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              {related.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  isWishlisted={wishlistIds.includes(p.id)}
                  isCompared={compareIds.includes(p.id)}
                  onToggleWishlist={onToggleWishlist}
                  onToggleCompare={onToggleCompare}
                  onAddToCart={(item) => onAddToCart(item)}
                  onQuickView={onQuickPreview}
                  onQuickPreview={onQuickPreview}
                  onOpenProductPage={onOpenProductPage}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
