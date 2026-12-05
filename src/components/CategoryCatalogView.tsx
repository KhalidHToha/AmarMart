import React, { useMemo, useState } from 'react';
import { getProductsByCategoryKey } from '../data/catalog';
import { Product } from '../types/store';
import { ProductCard } from './ProductCard';

interface CategoryCatalogViewProps {
  products: Product[];
  categoryKey: string;
  categoryLabel: string;
  initialBrand?: string;
  wishlistIds: string[];
  compareIds: string[];
  onBackToHome: () => void;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onQuickPreview: (product: Product) => void;
  onOpenProductPage: (product: Product) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';

export const CategoryCatalogView: React.FC<CategoryCatalogViewProps> = ({
  products,
  categoryKey,
  categoryLabel,
  initialBrand,
  wishlistIds,
  compareIds,
  onBackToHome,
  onToggleWishlist,
  onToggleCompare,
  onAddToCart,
  onQuickView,
  onQuickPreview,
  onOpenProductPage,
}) => {
  const [selectedBrand, setSelectedBrand] = useState<string>(initialBrand || 'All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const baseProducts = useMemo(
    () => getProductsByCategoryKey(categoryKey, products),
    [categoryKey, products]
  );

  const brandTabs = useMemo(() => {
    const uniqueBrands = Array.from(new Set(baseProducts.map((p) => p.brand)));
    return ['All', ...uniqueBrands];
  }, [baseProducts]);

  const displayedProducts = useMemo(() => {
    const filtered =
      selectedBrand === 'All'
        ? baseProducts
        : baseProducts.filter((p) => p.brand === selectedBrand);

    const sorted = [...filtered];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'discount') {
      sorted.sort((a, b) => b.discountPercent - a.discountPercent);
    }
    return sorted;
  }, [baseProducts, selectedBrand, sortBy]);

  const words = categoryLabel.trim().split(' ');
  const firstWord = words.slice(0, -1).join(' ') || words[0];
  const lastWord = words.length > 1 ? words[words.length - 1] : '';

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 md:py-12 min-h-[65vh]">
      {/* Top Bar with Back to Home */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToHome}
          className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-white dark:bg-[#141417] border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#BE185D] dark:hover:border-[#F43F5E] text-xs font-bold uppercase tracking-wider text-[#111111] dark:text-white hover:text-[#BE185D] dark:hover:text-[#F43F5E] transition-all active:scale-[0.98] shadow-[0_2px_10px_rgba(0,0,0,0.03)] cursor-pointer whitespace-nowrap"
        >
          <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <div className="flex items-center gap-2">
          <i className="fa-solid fa-sliders text-xs text-[#52525B] dark:text-zinc-400" aria-hidden="true" />
          <label htmlFor="category-sort" className="text-xs font-semibold text-[#52525B] dark:text-zinc-400">
            Sort:
          </label>
          <select
            id="category-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="min-h-[42px] px-3.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#141417] text-xs font-bold text-[#111111] dark:text-white focus:outline-none focus:border-[#0D0D0D] dark:focus:border-[#F43F5E]"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount">Biggest Discount</option>
          </select>
        </div>
      </div>

      {/* Category Heading & Brand Filter Tabs */}
      <div className="bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-5 sm:p-6 mb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] dark:text-white">
            {firstWord}{' '}
            {lastWord && <span className="text-[#BE185D] dark:text-[#F43F5E]">{lastWord}</span>}
          </h1>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#52525B] dark:text-zinc-400 tabular-nums">
            Showing {displayedProducts.length} {displayedProducts.length === 1 ? 'product' : 'products'}
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {brandTabs.map((brand) => {
            const active = selectedBrand === brand;
            return (
              <button
                key={brand}
                type="button"
                onClick={() => setSelectedBrand(brand)}
                className={`min-h-[42px] px-4 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider border transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0D0D0D] dark:bg-[#F43F5E] text-white border-[#0D0D0D] dark:border-[#F43F5E]'
                    : 'bg-[#FAF8F9] dark:bg-[#09090B] text-[#52525B] dark:text-zinc-300 border-[#E4E4E7] dark:border-[#27272A] hover:border-[#0D0D0D] dark:hover:border-zinc-500'
                }`}
              >
                {brand}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtered Products Grid */}
      {displayedProducts.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {displayedProducts.map((product) => (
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
        <div className="bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[#52525B] dark:text-zinc-300">
            No products found for {selectedBrand} in {categoryLabel}.
          </p>
          <button
            type="button"
            onClick={() => setSelectedBrand('All')}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-[#0D0D0D] dark:bg-white hover:bg-[#9D174D] dark:hover:bg-[#F43F5E] text-white dark:text-[#09090B] dark:hover:text-white text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer"
          >
            Show All in {categoryLabel}
          </button>
        </div>
      )}
    </main>
  );
};
