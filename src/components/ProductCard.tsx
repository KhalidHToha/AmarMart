import React, { useState } from 'react';
import { formatBDT } from '../data/catalog';
import { Product } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  isCompared?: boolean;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare?: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  /** Kept for callers that open the full details modal. The card itself no longer uses it. */
  onQuickView: (product: Product) => void;
  onQuickPreview?: (product: Product) => void;
  /** Opens the dedicated product page at /product/:slug. Used by the title and image links. */
  onOpenProductPage?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted,
  isCompared = false,
  onToggleWishlist,
  onToggleCompare,
  onAddToCart,
  onQuickPreview,
  onOpenProductPage,
}) => {
  const [justAdded, setJustAdded] = useState(false);
  const savings = product.originalPrice - product.price;
  const isOutOfStock = product.stock <= 0 || !product.inStock;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    onAddToCart(product);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1100);
  };

  // Title and image navigate to the product page. A plain click is handled in-app so the
  // page changes without a reload; modified clicks (new tab, middle click) use the real href.
  const handleOpenPage = (e: React.MouseEvent) => {
    if (!onOpenProductPage || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onOpenProductPage(product);
  };

  const productHref = `/product/${product.slug ?? product.id}`;

  return (
    <article
      className={`group relative bg-white dark:bg-[#141417] rounded-xl border p-4 sm:p-4.5 flex flex-col cursor-pointer transition-all duration-300 hover:-translate-y-1 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-[0_16px_40px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_16px_40px_rgba(0,0,0,0.5)] ${
        isCompared
          ? 'border-[#BE185D] dark:border-[#F43F5E] ring-1 ring-[#BE185D]/30 dark:ring-[#F43F5E]/30'
          : 'border-[#E4E4E7] dark:border-[#27272A] hover:border-[#0D0D0D]/30 dark:hover:border-zinc-600'
      }`}
    >
      {/* Top Non-Intrusive Tags Row (never blocks product photo) */}
      <div className="flex items-center justify-between gap-1.5 mb-2.5">
        {isOutOfStock ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#0D0D0D] dark:bg-[#27272A] text-white text-[10px] font-bold uppercase tracking-wider leading-none whitespace-nowrap shrink-0">
            Out of Stock
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FCE7F3] dark:bg-[#EC4899]/20 text-[#9D174D] dark:text-[#F9A8D4] text-[10px] font-extrabold uppercase tracking-wider tabular-nums leading-none whitespace-nowrap shrink-0">
            -{product.discountPercent}%
          </span>
        )}

        <div className="flex items-center gap-1 min-w-0">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#52525B] dark:text-zinc-300 bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] px-2 py-0.5 rounded-full whitespace-nowrap truncate max-w-[92px] sm:max-w-[110px]">
            <i className="fa-solid fa-shield-halved text-[10px] text-[#BE185D] dark:text-[#F43F5E] shrink-0" aria-hidden="true" />
            <span className="truncate">{product.warranty}</span>
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product.id);
            }}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer shrink-0 ${
              isWishlisted
                ? 'text-[#BE185D] dark:text-[#F43F5E] bg-[#FCE7F3] dark:bg-[#27272A]'
                : 'text-zinc-400 hover:text-[#BE185D] dark:hover:text-[#F43F5E] hover:bg-[#FAF8F9] dark:hover:bg-[#27272A]'
            }`}
          >
            <i className={`${isWishlisted ? 'fa-solid' : 'fa-regular'} fa-heart text-xs`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Clean Aspect-Square Image Stage with Smooth Zoom & Utility Controls */}
      <div className="relative aspect-square bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7]/70 dark:border-[#27272A] p-4 rounded-xl mb-3 flex items-center justify-center overflow-hidden">
        <a
          href={productHref}
          onClick={handleOpenPage}
          aria-label={`View ${product.name}`}
          className="absolute inset-0 z-0 rounded-xl focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:outline-none"
        />
        <div
          className={`relative pointer-events-none w-full h-full flex items-center justify-center transition-transform duration-300 ease-out group-hover:scale-105 ${
            isOutOfStock ? 'opacity-50 grayscale' : ''
          }`}
        >
          <ProductVisual
            type={product.visualType}
            accentColor={product.accentColor}
            secondaryColor={product.secondaryColor}
            brand={product.brand}
            imageUrl={product.imageUrl}
            name={product.name}
            className="w-full h-full"
          />
        </div>

        {isOutOfStock && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="px-3 py-1 rounded-full bg-black/80 text-white text-[10px] font-bold uppercase tracking-wider">
              Out of Stock
            </span>
          </div>
        )}

        {/* Quick View (Eye) & Compare Toggle Controls */}
        <div className="absolute right-2 bottom-2 z-10 flex items-center gap-1">
          {onQuickPreview && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickPreview(product);
              }}
              title="Quick View"
              aria-label={`Quick view ${product.name}`}
              className="w-8 h-8 sm:w-7 sm:h-7 rounded-full bg-white/95 dark:bg-[#141417]/95 border border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-zinc-300 hover:text-[#BE185D] dark:hover:text-[#F43F5E] hover:border-[#BE185D] dark:hover:border-[#F43F5E] shadow-[0_2px_6px_rgba(0,0,0,0.05)] flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer"
            >
              <i className="fa-solid fa-eye text-[11px]" aria-hidden="true" />
            </button>
          )}
          {onToggleCompare && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare(product);
              }}
              title={isCompared ? 'Remove from Compare' : 'Add to Compare'}
              aria-label={isCompared ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
              className={`w-8 h-8 sm:w-7 sm:h-7 rounded-full border shadow-[0_2px_6px_rgba(0,0,0,0.05)] flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer ${
                isCompared
                  ? 'bg-[#BE185D] dark:bg-[#F43F5E] border-[#BE185D] dark:border-[#F43F5E] text-white'
                  : 'bg-white/95 dark:bg-[#141417]/95 border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-zinc-300 hover:text-[#111111] dark:hover:text-white hover:border-[#0D0D0D] dark:hover:border-zinc-500'
              }`}
            >
              <i className="fa-solid fa-right-left text-[11px]" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#52525B] dark:text-zinc-400 truncate mb-0.5">
            {product.brand}
          </p>
          <h3 className="text-[13px] sm:text-sm font-semibold text-[#111111] dark:text-white leading-[1.25rem] line-clamp-2 min-h-[2.5rem]">
            <a
              href={productHref}
              onClick={handleOpenPage}
              className="rounded-sm underline-offset-2 hover:underline hover:text-[#BE185D] dark:hover:text-[#F43F5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] transition-colors"
            >
              {product.name}
            </a>
          </h3>
        </div>

        <div className="space-y-2.5">
          {/* Pricing Block */}
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-[15px] sm:text-base font-extrabold text-[#111111] dark:text-[#F43F5E] tabular-nums tracking-tight">
              {formatBDT(product.price)}
            </span>
            <span className="text-xs text-zinc-400 dark:text-zinc-500 line-through tabular-nums">
              {formatBDT(product.originalPrice)}
            </span>
            {savings > 0 && (
              <span className="text-[10px] font-bold text-[#9D174D] dark:text-[#F9A8D4] tabular-nums">
                Save {formatBDT(savings)}
              </span>
            )}
          </div>

          {/* Add to Cart Button */}
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAdd}
            className={`w-full min-h-[42px] py-2 px-3 rounded-xl text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
              isOutOfStock
                ? 'bg-zinc-100 dark:bg-[#27272A] text-zinc-400 dark:text-zinc-500 border border-[#E4E4E7] dark:border-[#27272A] cursor-not-allowed'
                : justAdded
                ? 'bg-[#BE185D] dark:bg-[#EC4899] text-white border border-[#BE185D] dark:border-[#EC4899] cursor-pointer shadow-[0_4px_14px_rgba(190,24,93,0.35)]'
                : 'bg-[#E11D48] hover:bg-[#BE123C] border border-[#E11D48] hover:border-[#BE123C] text-white cursor-pointer shadow-[0_4px_14px_rgba(225,29,72,0.35)] hover:shadow-[0_8px_24px_rgba(225,29,72,0.45)]'
            }`}
          >
            {isOutOfStock ? (
              <span>Out of Stock</span>
            ) : justAdded ? (
              <>
                <i className="fa-solid fa-check text-xs" aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <>
                <i className="fa-solid fa-cart-shopping text-xs" aria-hidden="true" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
