import React, { useEffect, useState } from 'react';
import { formatBDT } from '../data/catalog';
import { Product } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, variant?: string, quantity?: number) => void;
  onOpenFullDetails: (product: Product) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  onClose,
  onAddToCart,
  onOpenFullDetails,
}) => {
  const [selectedVariant, setSelectedVariant] = useState<string | undefined>(
    product?.variants?.[0]
  );
  const [selectedSize, setSelectedSize] = useState<string | undefined>(
    product?.sizes?.[0]
  );
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants?.[0]);
      setSelectedSize(product.sizes?.[0]);
      setQuantity(1);
    }
  }, [product]);

  if (!product) return null;

  const activeVariant =
    selectedVariant && product.variants?.includes(selectedVariant)
      ? selectedVariant
      : product.variants?.[0];

  const activeSize =
    selectedSize && product.sizes?.includes(selectedSize)
      ? selectedSize
      : product.sizes?.[0];

  const combinedVariant = [activeVariant, activeSize].filter(Boolean).join(' · ') || undefined;

  const savings = Math.max(0, product.originalPrice - product.price);
  const isOutOfStock = product.stock <= 0 || !product.inStock;
  const maxQty = Math.max(1, Math.min(10, product.stock));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Quick view ${product.name}`}
        className="relative z-10 w-full max-w-2xl bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_20px_50px_rgba(0,0,0,0.22)] overflow-hidden max-h-[90vh] overflow-y-auto no-scrollbar"
      >
        <div className="px-5 py-3.5 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between bg-[#FAF8F9] dark:bg-[#09090B]">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#111111] dark:text-white">
            <i className="fa-solid fa-eye text-sm text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
            <span>Quick View</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="w-9 h-9 rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#E4E4E7]/60 dark:hover:bg-[#27272A] flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-base" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 p-5 sm:p-6 gap-5 items-center">
          {/* Left Studio Preview */}
          <div className="sm:col-span-5 flex flex-col gap-2.5">
            <div className="w-full flex items-center justify-between gap-2">
              {isOutOfStock ? (
                <span className="px-2 py-0.5 rounded bg-[#0D0D0D] dark:bg-[#27272A] text-white text-[10px] font-bold uppercase tracking-wider">
                  Out of Stock
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-[#FCE7F3] text-[#9D174D] dark:bg-[#EC4899]/20 dark:text-[#F9A8D4] text-[10px] font-bold uppercase tracking-wider tabular-nums">
                  -{product.discountPercent}%
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-[10px] font-semibold text-[#52525B] dark:text-[#A1A1AA]">
                <i className="fa-solid fa-shield-halved text-[10px] text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
                {product.warranty}
              </span>
            </div>
            <div className="aspect-square bg-[#FAF8F9] dark:bg-[#09090B] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] p-4 flex items-center justify-center">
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
          </div>

          {/* Right Quick Specs & Add to Cart */}
          <div className="sm:col-span-7 space-y-3.5">
            <div>
              <div className="flex items-center gap-2 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                <span className="font-bold uppercase tracking-wider text-[#111111] dark:text-white">{product.brand}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                  <i className="fa-solid fa-star text-[11px]" aria-hidden="true" />
                  {product.rating}
                </span>
                <span>({product.reviewCount})</span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#111111] dark:text-white mt-0.5 leading-snug">
                {product.name}
              </h3>
            </div>

            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-xl font-extrabold text-[#111111] dark:text-[#F43F5E] tabular-nums">
                {formatBDT(product.price)}
              </span>
              <span className="text-xs text-[#52525B] dark:text-[#A1A1AA] line-through tabular-nums">
                {formatBDT(product.originalPrice)}
              </span>
              {savings > 0 && (
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#9D174D] dark:text-[#F9A8D4] bg-[#FCE7F3] dark:bg-[#EC4899]/20 px-2 py-0.5 rounded tabular-nums">
                  Save {formatBDT(savings)}
                </span>
              )}
            </div>

            {product.variants && product.variants.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-[#52525B] dark:text-[#A1A1AA] mb-1">
                  Variant / Color:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {product.variants.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSelectedVariant(v)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        activeVariant === v
                          ? 'border-[#0D0D0D] dark:border-[#F43F5E] bg-[#0D0D0D] dark:bg-[#F43F5E] text-white'
                          : 'border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] text-[#111111] dark:text-[#A1A1AA] hover:border-[#0D0D0D] dark:hover:border-white'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.sizes && product.sizes.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-[#52525B] dark:text-[#A1A1AA] mb-1">
                  Size / Pack:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        activeSize === sz
                          ? 'border-[#BE185D] dark:border-[#F43F5E] bg-[#FCE7F3] dark:bg-[#EC4899]/20 text-[#9D174D] dark:text-[#F9A8D4]'
                          : 'border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] text-[#111111] dark:text-[#A1A1AA] hover:border-[#0D0D0D] dark:hover:border-white'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <ul className="space-y-1">
              {product.specs.slice(0, 4).map((spec) => (
                <li key={spec} className="flex items-start gap-1.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  <i className="fa-solid fa-circle-check text-xs text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{spec}</span>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-3 pt-1">
              <div className="inline-flex items-center border border-[#E4E4E7] dark:border-[#27272A] rounded-lg bg-white dark:bg-[#09090B] h-[42px]">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-9 h-full flex items-center justify-center text-[#111111] dark:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#141417] rounded-l-lg cursor-pointer disabled:opacity-40"
                >
                  <i className="fa-solid fa-minus text-[11px]" aria-hidden="true" />
                </button>
                <span className="w-8 text-center text-xs font-extrabold tabular-nums text-[#111111] dark:text-white">
                  {isOutOfStock ? 0 : quantity}
                </span>
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  aria-label="Increase quantity"
                  className="w-9 h-full flex items-center justify-center text-[#111111] dark:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#141417] rounded-r-lg cursor-pointer disabled:opacity-40"
                >
                  <i className="fa-solid fa-plus text-[11px]" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  onAddToCart(product, combinedVariant, quantity);
                  onClose();
                }}
                className={`flex-1 min-h-[42px] px-4 rounded-lg text-xs font-extrabold uppercase tracking-wider tabular-nums flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
                  isOutOfStock
                    ? 'bg-[#E4E4E7] dark:bg-[#27272A] text-[#52525B] cursor-not-allowed'
                    : 'bg-[#E11D48] hover:bg-[#BE123C] text-white cursor-pointer'
                }`}
              >
                <i className="fa-solid fa-bag-shopping text-xs" aria-hidden="true" />
                <span>
                  {isOutOfStock
                    ? 'Out of Stock'
                    : `Add to Bag · ${formatBDT(product.price * quantity)}`}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullDetails(product);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#52525B] dark:text-[#A1A1AA] hover:text-[#BE185D] dark:hover:text-[#F43F5E] transition-colors cursor-pointer"
            >
              <i className="fa-solid fa-arrow-up-right-from-square text-[11px]" aria-hidden="true" />
              <span>View Full Details, Size &amp; Variant Options</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
