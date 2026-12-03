import React from 'react';
import { formatBDT } from '../data/catalog';
import { Product } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface CompareModalProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onRemoveProduct: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onClearAll: () => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  isOpen,
  products,
  onClose,
  onRemoveProduct,
  onAddToCart,
  onClearAll,
}) => {
  if (!isOpen) return null;

  const lowestPrice =
    products.length > 0 ? Math.min(...products.map((p) => p.price)) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Compare Products"
        className="relative z-10 w-full max-w-5xl bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_20px_50px_rgba(0,0,0,0.22)] overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between bg-white dark:bg-[#141417]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#FCE7F3] dark:bg-[#EC4899]/15 text-[#9D174D] dark:text-[#F43F5E] flex items-center justify-center">
              <i className="fa-solid fa-right-left text-base" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#111111] dark:text-white">
                Product Comparison ({products.length}/3)
              </h2>
              <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                Compare prices in BDT, warranty coverage, ratings, and key specifications
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {products.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="px-3 py-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#BE185D] dark:hover:border-[#F43F5E] text-xs font-bold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] hover:text-[#BE185D] dark:hover:text-[#F43F5E] cursor-pointer"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="p-1.5 rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#09090B] cursor-pointer"
            >
              <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="p-5 overflow-auto no-scrollbar">
          {products.length < 2 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-bold text-[#111111] dark:text-white">
                Select at least 2 products to compare side-by-side
              </p>
              <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                Click the compare icon on any 2 or 3 product cards across AmarMart.
              </p>
            </div>
          ) : (
            <div className="min-w-[640px] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] overflow-hidden">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#FAF8F9] dark:bg-[#09090B] border-b border-[#E4E4E7] dark:border-[#27272A]">
                    <th className="w-40 p-4 text-xs font-extrabold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] align-top">
                      Product
                    </th>
                    {products.map((p) => (
                      <th key={p.id} className="p-4 align-top border-l border-[#E4E4E7] dark:border-[#27272A]">
                        <div className="relative flex flex-col items-center text-center gap-2">
                          <button
                            type="button"
                            onClick={() => onRemoveProduct(p.id)}
                            aria-label={`Remove ${p.name} from compare`}
                            className="absolute right-0 top-0 p-1 rounded-md text-[#52525B] dark:text-[#A1A1AA] hover:text-[#BE185D] dark:hover:text-[#F43F5E] hover:bg-[#FCE7F3] dark:hover:bg-[#EC4899]/15 cursor-pointer"
                          >
                            <i className="fa-solid fa-trash-can text-xs" aria-hidden="true" />
                          </button>
                          <div className="w-28 h-28 aspect-square rounded-lg bg-white dark:bg-[#141417] border border-[#E4E4E7] dark:border-[#27272A] p-3 flex items-center justify-center">
                            <ProductVisual
                              type={p.visualType}
                              accentColor={p.accentColor}
                              secondaryColor={p.secondaryColor}
                              brand={p.brand}
                              imageUrl={p.imageUrl}
                              name={p.name}
                              className="w-full h-full"
                            />
                          </div>
                          <p className="text-xs font-extrabold text-[#111111] dark:text-white line-clamp-2 leading-snug">
                            {p.name}
                          </p>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7] dark:divide-[#27272A] text-xs">
                  {/* Price Row */}
                  <tr>
                    <td className="p-3.5 font-bold text-[#52525B] dark:text-[#A1A1AA] bg-[#FAF8F9] dark:bg-[#09090B]">Price (BDT)</td>
                    {products.map((p) => {
                      const isBest = p.price === lowestPrice;
                      return (
                        <td key={p.id} className="p-3.5 border-l border-[#E4E4E7] dark:border-[#27272A] text-center">
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="text-base font-extrabold text-[#111111] dark:text-[#F43F5E] tabular-nums">
                              {formatBDT(p.price)}
                            </span>
                            <span className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] line-through tabular-nums">
                              {formatBDT(p.originalPrice)} (-{p.discountPercent}%)
                            </span>
                            {isBest && (
                              <span className="mt-1 px-2 py-0.5 rounded bg-[#FCE7F3] dark:bg-[#EC4899]/20 text-[#9D174D] dark:text-[#F9A8D4] text-[10px] font-extrabold uppercase tracking-wider">
                                Best Price
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Brand & Category */}
                  <tr>
                    <td className="p-3.5 font-bold text-[#52525B] dark:text-[#A1A1AA] bg-[#FAF8F9] dark:bg-[#09090B]">Brand &amp; Type</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-l border-[#E4E4E7] dark:border-[#27272A] text-center font-semibold text-[#111111] dark:text-white">
                        {p.brand} · {p.subCategory}
                      </td>
                    ))}
                  </tr>

                  {/* Warranty */}
                  <tr>
                    <td className="p-3.5 font-bold text-[#52525B] dark:text-[#A1A1AA] bg-[#FAF8F9] dark:bg-[#09090B]">Warranty</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-l border-[#E4E4E7] dark:border-[#27272A] text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 font-bold">
                          <i className="fa-solid fa-shield-halved text-xs" aria-hidden="true" />
                          {p.warranty}
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* Rating */}
                  <tr>
                    <td className="p-3.5 font-bold text-[#52525B] dark:text-[#A1A1AA] bg-[#FAF8F9] dark:bg-[#09090B]">Rating</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-l border-[#E4E4E7] dark:border-[#27272A] text-center">
                        <span className="inline-flex items-center gap-1 font-bold text-[#111111] dark:text-white">
                          <i className="fa-solid fa-star text-xs text-amber-500" aria-hidden="true" />
                          {p.rating} ({p.reviewCount} reviews)
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* Key Specifications */}
                  <tr>
                    <td className="p-3.5 font-bold text-[#52525B] dark:text-[#A1A1AA] bg-[#FAF8F9] dark:bg-[#09090B] align-top">
                      Key Specifications
                    </td>
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-l border-[#E4E4E7] dark:border-[#27272A] align-top">
                        <ul className="space-y-1.5">
                          {p.specs.map((spec) => (
                            <li key={spec} className="flex items-start gap-1.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                              <i className="fa-solid fa-circle-check text-xs text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{spec}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>

                  {/* Action Row */}
                  <tr className="bg-[#FAF8F9] dark:bg-[#09090B]">
                    <td className="p-3.5 font-bold text-[#52525B] dark:text-[#A1A1AA]">Action</td>
                    {products.map((p) => {
                      const outOfStock = p.stock <= 0 || !p.inStock;
                      return (
                        <td key={p.id} className="p-3.5 border-l border-[#E4E4E7] dark:border-[#27272A] text-center">
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => onAddToCart(p)}
                            className={`w-full min-h-[42px] py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
                              outOfStock
                                ? 'bg-[#E4E4E7] dark:bg-[#27272A] text-[#52525B] cursor-not-allowed'
                                : 'bg-[#0D0D0D] hover:bg-[#9D174D] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#F43F5E] dark:hover:text-white text-white cursor-pointer'
                            }`}
                          >
                            <i className="fa-solid fa-bag-shopping text-xs" aria-hidden="true" />
                            <span>{outOfStock ? 'Out of Stock' : 'Add to Bag'}</span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
