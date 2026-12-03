import React from 'react';
import { formatBDT } from '../data/catalog';
import { Product } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface WishlistDrawerProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onClearAll: () => void;
  onMoveToCart: (product: Product) => void;
  onViewProduct: (product: Product) => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  isOpen,
  products,
  onClose,
  onRemove,
  onClearAll,
  onMoveToCart,
  onViewProduct,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        aria-hidden="true"
      />
      <aside
        className="relative z-10 w-full max-w-md bg-white dark:bg-[#141417] h-full shadow-2xl flex flex-col border-l border-[#E4E4E7] dark:border-[#27272A]"
        aria-label="Wishlist"
      >
        <div className="px-5 py-4 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <i className="fa-solid fa-heart text-base text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
            <h2 className="text-base font-extrabold tracking-tight text-[#111111] dark:text-white">
              Saved Wishlist <span className="text-[#52525B] dark:text-[#A1A1AA] font-semibold">({products.length})</span>
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {products.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="text-[11px] font-bold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] hover:text-[#BE185D] dark:hover:text-[#F43F5E] cursor-pointer"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close wishlist"
              className="w-9 h-9 rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#09090B] flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer"
            >
              <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-5">
          {products.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
              <div className="w-14 h-14 rounded-full bg-[#FCE7F3] dark:bg-[#EC4899]/15 text-[#9D174D] dark:text-[#F43F5E] flex items-center justify-center">
                <i className="fa-regular fa-heart text-2xl" aria-hidden="true" />
              </div>
              <p className="text-base font-bold text-[#111111] dark:text-white">
                No saved items yet
              </p>
              <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] max-w-[240px]">
                Tap the heart icon on any product card to save it here for later.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center gap-3 p-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewProduct(product);
                    }}
                    className="w-16 h-16 aspect-square rounded-lg bg-white dark:bg-[#141417] p-2 border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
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
                  </button>
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onViewProduct(product);
                      }}
                      className="text-left text-xs font-bold text-[#111111] dark:text-white hover:text-[#BE185D] dark:hover:text-[#F43F5E] line-clamp-2 cursor-pointer"
                    >
                      {product.name}
                    </button>
                    <p className="text-sm font-extrabold text-[#111111] dark:text-[#F43F5E] tabular-nums mt-0.5">
                      {formatBDT(product.price)}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        type="button"
                        disabled={product.stock <= 0 || !product.inStock}
                        onClick={() => onMoveToCart(product)}
                        className={`inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all active:scale-[0.98] ${
                          product.stock <= 0 || !product.inStock
                            ? 'bg-[#E4E4E7] dark:bg-[#27272A] text-[#52525B] dark:text-[#A1A1AA] cursor-not-allowed'
                            : 'bg-[#0D0D0D] hover:bg-[#9D174D] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#F43F5E] dark:hover:text-white text-white cursor-pointer'
                        }`}
                      >
                        <i className="fa-solid fa-bag-shopping text-[11px]" aria-hidden="true" />
                        <span>
                          {product.stock <= 0 || !product.inStock ? 'Out of Stock' : 'Add to Bag'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(product.id)}
                        className="p-1 text-[#52525B] dark:text-[#A1A1AA] hover:text-[#BE185D] dark:hover:text-[#F43F5E] cursor-pointer"
                        aria-label={`Remove ${product.name}`}
                      >
                        <i className="fa-solid fa-trash-can text-xs" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
