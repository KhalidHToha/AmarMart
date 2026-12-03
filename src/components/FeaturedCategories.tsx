import React from 'react';
import { FEATURED_CATEGORIES } from '../data/catalog';
import { CategoryTile } from '../types/store';

interface FeaturedCategoriesProps {
  onSelectCategory: (tile: CategoryTile) => void;
}

export const FeaturedCategories: React.FC<FeaturedCategoriesProps> = ({ onSelectCategory }) => {
  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 md:py-12">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111111] dark:text-white">
          Featured <span className="text-[#BE185D] dark:text-[#F43F5E]">Categories</span>
        </h2>
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#52525B] dark:text-zinc-400 hidden sm:inline">
          10 Everyday Departments
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-3">
        {FEATURED_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat)}
            className="group bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3.5 min-h-[96px] flex flex-col items-center justify-center gap-2.5 text-center hover:border-[#BE185D] dark:hover:border-[#F43F5E] hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(0,0,0,0.06)] active:scale-[0.98] transition-all cursor-pointer"
          >
            <div
              className="w-11 h-11 rounded-lg flex items-center justify-center transition-transform duration-200 group-hover:scale-110"
              style={{ backgroundColor: `${cat.accent}15`, color: cat.accent }}
            >
              <i className={`${cat.iconName} text-lg`} aria-hidden="true" />
            </div>
            <span className="text-[11px] font-semibold text-[#111111] dark:text-zinc-200 group-hover:text-[#BE185D] dark:group-hover:text-[#F43F5E] leading-tight line-clamp-2">
              {cat.label}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};
