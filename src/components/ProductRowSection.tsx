import React, { useMemo, useState } from 'react';
import { Product } from '../types/store';
import { ProductCard } from './ProductCard';

interface ProductRowSectionProps {
  id: string;
  titleBlack: string;
  titleRed: string;
  products: Product[];
  filterTabs: string[];
  wishlistIds: string[];
  compareIds: string[];
  externalFilter?: string | null;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onQuickPreview: (product: Product) => void;
  onOpenProductPage: (product: Product) => void;
  onSeeAll: (categoryKey: string, label: string) => void;
}

export const ProductRowSection: React.FC<ProductRowSectionProps> = ({
  id,
  titleBlack,
  titleRed,
  products,
  filterTabs,
  wishlistIds,
  compareIds,
  externalFilter,
  onToggleWishlist,
  onToggleCompare,
  onAddToCart,
  onQuickView,
  onQuickPreview,
  onOpenProductPage,
  onSeeAll,
}) => {
  const [selectedTab, setSelectedTab] = useState<string>('All');

  const activeTab = externalFilter && filterTabs.includes(externalFilter) ? externalFilter : selectedTab;

  const filteredProducts = useMemo(() => {
    if (activeTab === 'All') return products;
    return products.filter(
      (p) =>
        p.brand.toLowerCase() === activeTab.toLowerCase() ||
        p.subCategory.toLowerCase() === activeTab.toLowerCase()
    );
  }, [products, activeTab]);

  const visibleProducts = filteredProducts.slice(0, 5);

  return (
    <section id={id} className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 md:py-12">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111111] dark:text-white">
          {titleBlack} <span className="text-[#BE185D] dark:text-[#F43F5E]">{titleRed}</span>
        </h2>

        <button
          type="button"
          onClick={() => onSeeAll(id, `${titleBlack} ${titleRed}`)}
          className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-[#0D0D0D] dark:bg-white hover:bg-[#9D174D] dark:hover:bg-[#F43F5E] text-white dark:text-[#09090B] dark:hover:text-white text-[11px] font-extrabold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>See All</span>
          <i className="fa-solid fa-chevron-right text-[11px]" aria-hidden="true" />
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4">
        {filterTabs.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setSelectedTab(tab)}
              className={`min-h-[42px] px-4 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider border transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#0D0D0D] dark:bg-[#F43F5E] text-white border-[#0D0D0D] dark:border-[#F43F5E]'
                  : 'bg-white dark:bg-[#141417] text-[#52525B] dark:text-zinc-300 border-[#E4E4E7] dark:border-[#27272A] hover:border-[#0D0D0D] dark:hover:border-zinc-500 hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* 5-Column Product Grid */}
      {visibleProducts.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {visibleProducts.map((product) => (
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
      ) : (
        <div className="bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-8 text-center">
          <p className="text-sm text-[#52525B] dark:text-zinc-400 leading-relaxed">
            No items match &ldquo;{activeTab}&rdquo; right now.
          </p>
          <button
            type="button"
            onClick={() => setSelectedTab('All')}
            className="mt-3 min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider text-[#BE185D] dark:text-[#F43F5E] hover:underline active:scale-[0.98] cursor-pointer"
          >
            Reset filter
          </button>
        </div>
      )}
    </section>
  );
};
