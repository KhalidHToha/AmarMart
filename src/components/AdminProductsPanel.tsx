import React, { useEffect, useMemo, useState } from 'react';
import { formatBDT } from '../data/catalog';
import { uniqueProductSlug } from '../services/storeService';
import { Product, SectionCategory, VisualType } from '../types/store';
import { handleImageFallbackError, ProductVisual } from './ProductVisual';

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

const SECTION_OPTIONS: { value: SectionCategory; label: string; defaultVisual: VisualType }[] = [
  { value: 'trending-fashion', label: 'Trending Fashion', defaultVisual: 'panjabi' },
  { value: 'smart-gadgets', label: 'Smart Gadgets & Tech', defaultVisual: 'phone-pro' },
  { value: 'home-lifestyle', label: 'Home & Lifestyle', defaultVisual: 'air-fryer' },
  { value: 'essentials-beauty', label: 'Daily Essentials & Beauty', defaultVisual: 'skincare' },
  { value: 'flash-sale', label: 'Flash Sale', defaultVisual: 'panjabi' },
];

const SIZE_PRESETS = ['S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
const COLOR_PRESETS = ['Black', 'White', 'Silver', 'Rose Gold', 'Navy', 'Red'];
const LOW_STOCK_THRESHOLD = 5;
const MAX_GALLERY = 3;

type StockStatus = 'in' | 'low' | 'out';

const stockStatusOf = (stock: number): StockStatus =>
  stock <= 0 ? 'out' : stock < LOW_STOCK_THRESHOLD ? 'low' : 'in';

/** Derives a readable SKU from the name and a short random suffix. Unique enough for demo use. */
const generateSku = (name: string, existing: Set<string>): string => {
  const base = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .split('-')
    .slice(0, 3)
    .join('-')
    .slice(0, 18) || 'SKU';
  let sku = '';
  do {
    sku = `${base}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  } while (existing.has(sku));
  return sku;
};

const newProductId = () =>
  `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/* ------------------------------------------------------------------ */
/* Form draft                                                         */
/* ------------------------------------------------------------------ */

interface ProductDraft {
  name: string;
  brand: string;
  sku: string;
  sectionKey: string;
  customCategory: string;
  subCategory: string;
  price: string;
  originalPrice: string;
  stock: string;
  warranty: string;
  imageUrl: string;
  galleryUrls: string[];
  sizes: string[];
  colors: string[];
  highlights: string[];
  description: string;
  isFeatured: boolean;
  isFlashSale: boolean;
  isNew: boolean;
  isActive: boolean;
}

const emptyDraft = (): ProductDraft => ({
  name: '',
  brand: '',
  sku: '',
  sectionKey: 'trending-fashion',
  customCategory: '',
  subCategory: '',
  price: '',
  originalPrice: '',
  stock: '15',
  warranty: '1 Year Official Warranty',
  imageUrl: '',
  galleryUrls: [],
  sizes: [],
  colors: [],
  highlights: [],
  description: '',
  isFeatured: false,
  isFlashSale: false,
  isNew: true,
  isActive: true,
});

const draftFromProduct = (p: Product): ProductDraft => ({
  name: p.name,
  brand: p.brand,
  sku: p.sku ?? '',
  sectionKey: p.section,
  customCategory: '',
  subCategory: p.subCategory,
  price: String(p.price),
  originalPrice: String(p.originalPrice),
  stock: String(p.stock),
  warranty: p.warranty,
  imageUrl: p.imageUrl ?? '',
  galleryUrls: p.galleryImages ?? [],
  sizes: p.sizes ?? [],
  colors: p.variants ?? [],
  highlights: p.highlights ?? p.specs ?? [],
  description: p.description ?? '',
  isFeatured: p.isFeatured === true,
  isFlashSale: p.section === 'flash-sale',
  isNew: p.isNew === true,
  isActive: p.isActive !== false,
});

const discountOf = (price: number, original: number): number =>
  original > price && original > 0 ? Math.round(((original - price) / original) * 100) : 0;

/* ------------------------------------------------------------------ */
/* Small UI pieces                                                    */
/* ------------------------------------------------------------------ */

const SectionCard: React.FC<{ step: number; title: string; hint?: string; children: React.ReactNode }> = ({
  step,
  title,
  hint,
  children,
}) => (
  <fieldset className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
    <legend className="px-1 flex items-center gap-2">
      <span className="w-5 h-5 rounded-full bg-[#111827] text-white text-[10px] font-extrabold flex items-center justify-center">
        {step}
      </span>
      <span className="text-xs font-extrabold text-[#111111] uppercase tracking-wider">{title}</span>
      {hint && <span className="text-[10px] text-gray-400 font-normal normal-case tracking-normal">{hint}</span>}
    </legend>
    {children}
  </fieldset>
);

const Label: React.FC<{ children: React.ReactNode; htmlFor?: string; required?: boolean }> = ({
  children,
  htmlFor,
  required,
}) => (
  <label htmlFor={htmlFor} className="block text-[11px] font-bold text-gray-700 mb-1">
    {children} {required && <span className="text-[#E11D48]">*</span>}
  </label>
);

const inputCls =
  'w-full h-9 px-3 rounded-lg border border-gray-200 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111827]';

/** Chip-style tag input: type a value, press Enter or comma to add, click × to remove. */
const TagInput: React.FC<{
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  presets?: string[];
  id: string;
}> = ({ values, onChange, placeholder, presets, id }) => {
  const [text, setText] = useState('');

  const commit = (raw: string) => {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const merged = [...values];
    for (const part of parts) {
      if (!merged.some((v) => v.toLowerCase() === part.toLowerCase())) merged.push(part);
    }
    onChange(merged);
    setText('');
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5 min-h-[36px] p-1.5 rounded-lg border border-gray-200 bg-white focus-within:border-[#111827]">
        {values.map((v) => (
          <span
            key={v}
            className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md bg-gray-100 text-[11px] font-bold text-[#111111]"
          >
            {v}
            <button
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              aria-label={`Remove ${v}`}
              className="w-4 h-4 rounded hover:bg-gray-300 flex items-center justify-center text-gray-500 cursor-pointer"
            >
              <i className="fa-solid fa-xmark text-[9px]" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          value={text}
          onChange={(e) => {
            const next = e.target.value;
            if (next.includes(',')) commit(next);
            else setText(next);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit(text);
            } else if (e.key === 'Backspace' && text === '' && values.length > 0) {
              onChange(values.slice(0, -1));
            }
          }}
          onBlur={() => commit(text)}
          placeholder={values.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[120px] h-7 px-1.5 text-xs bg-transparent focus:outline-none"
        />
      </div>
      {presets && presets.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {presets.map((p) => {
            const active = values.some((v) => v.toLowerCase() === p.toLowerCase());
            return (
              <button
                key={p}
                type="button"
                onClick={() =>
                  onChange(
                    active ? values.filter((v) => v.toLowerCase() !== p.toLowerCase()) : [...values, p]
                  )
                }
                className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                  active
                    ? 'bg-[#E11D48] text-white border-[#E11D48]'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/** Image field: URL input or direct file upload, with a live preview. */
const ImageField: React.FC<{
  value: string;
  onChange: (next: string) => void;
  id: string;
  label?: string;
}> = ({ value, onChange, id, label }) => {
  const readFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onChange(reader.result);
    };
    reader.readAsDataURL(file);
  };
  const isData = value.startsWith('data:');
  return (
    <div className="flex items-start gap-2.5">
      <div className="w-16 h-16 rounded-lg border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
        {value ? (
          <img
            src={value}
            alt={label ?? 'Image preview'}
            referrerPolicy="no-referrer"
            onError={handleImageFallbackError}
            className="w-full h-full object-contain p-1"
          />
        ) : (
          <i className="fa-regular fa-image text-gray-300" aria-hidden="true" />
        )}
      </div>
      <div className="flex-1 min-w-0 space-y-1.5">
        <input
          id={id}
          type="url"
          value={isData ? '' : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={isData ? 'Uploaded file in use — paste a URL to replace' : 'https://… image URL'}
          className={inputCls}
        />
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-gray-200 hover:border-[#E11D48] text-[11px] font-bold text-gray-700 cursor-pointer">
            <i className="fa-solid fa-upload text-[10px]" aria-hidden="true" />
            <span>Upload file</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                readFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="h-7 px-2.5 rounded-md border border-gray-200 text-[11px] font-bold text-gray-600 hover:text-[#E11D48] cursor-pointer"
            >
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Product form                                                       */
/* ------------------------------------------------------------------ */

interface ProductFormProps {
  mode: 'create' | 'edit';
  initial: ProductDraft;
  existingSkus: Set<string>;
  categories: string[];
  onSubmit: (draft: ProductDraft) => void;
  onCancel: () => void;
}

const ProductForm: React.FC<ProductFormProps> = ({
  mode,
  initial,
  existingSkus,
  categories,
  onSubmit,
  onCancel,
}) => {
  const [draft, setDraft] = useState<ProductDraft>(initial);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const priceNum = Number(draft.price) || 0;
  const originalNum = Number(draft.originalPrice) || 0;
  const discount = discountOf(priceNum, originalNum);
  const stockNum = Math.max(0, Number.parseInt(draft.stock, 10) || 0);
  const status = stockStatusOf(stockNum);

  const usedCategory = draft.customCategory.trim() || draft.subCategory.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return setError('Enter a product title.');
    if (priceNum <= 0) return setError('Enter a selling price greater than 0.');
    if (originalNum > 0 && originalNum < priceNum)
      return setError('Regular / old price must be higher than the selling price.');
    if (draft.sku.trim() && existingSkus.has(draft.sku.trim().toUpperCase()) && mode === 'create')
      return setError('That SKU already exists. Choose another or leave it blank.');
    setError(null);
    onSubmit(draft);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* 1. Basic info */}
      <SectionCard step={1} title="Basic info">
        <div>
          <Label htmlFor="pf-name" required>
            Product title
          </Label>
          <input
            id="pf-name"
            type="text"
            value={draft.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="e.g., Egyptian Cotton Eid Panjabi"
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="pf-brand">Brand name</Label>
            <input
              id="pf-brand"
              type="text"
              value={draft.brand}
              onChange={(e) => set('brand', e.target.value)}
              placeholder="Optional — e.g., DeshiLoom"
              className={inputCls}
            />
          </div>
          <div>
            <Label htmlFor="pf-sku">SKU / product code</Label>
            <div className="flex gap-1.5">
              <input
                id="pf-sku"
                type="text"
                value={draft.sku}
                onChange={(e) => set('sku', e.target.value.toUpperCase())}
                placeholder="Auto-generated if blank"
                className={`${inputCls} font-mono-num`}
              />
              <button
                type="button"
                onClick={() => set('sku', generateSku(draft.name || 'ITEM', existingSkus))}
                className="h-9 px-2.5 rounded-lg border border-gray-200 text-[11px] font-bold text-gray-700 hover:border-[#111827] cursor-pointer shrink-0"
              >
                Generate
              </button>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="pf-section">Category / homepage row</Label>
            <select
              id="pf-section"
              value={draft.sectionKey}
              onChange={(e) => {
                set('sectionKey', e.target.value);
                set('isFlashSale', e.target.value === 'flash-sale');
              }}
              className={`${inputCls} bg-white font-semibold`}
            >
              {SECTION_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="pf-custom-cat">Or add a new category</Label>
            <input
              id="pf-custom-cat"
              type="text"
              list="pf-category-list"
              value={draft.customCategory}
              onChange={(e) => set('customCategory', e.target.value)}
              placeholder="Type a new category name"
              className={inputCls}
            />
            <datalist id="pf-category-list">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        </div>
        <div>
          <Label htmlFor="pf-subcat">Sub-category</Label>
          <input
            id="pf-subcat"
            type="text"
            value={draft.subCategory}
            onChange={(e) => set('subCategory', e.target.value)}
            placeholder={usedCategory ? `e.g., ${usedCategory}` : 'e.g., Men’s Panjabi'}
            className={inputCls}
          />
        </div>
      </SectionCard>

      {/* 2. Pricing & inventory */}
      <SectionCard step={2} title="Pricing & inventory">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="pf-price" required>
              Selling price (৳)
            </Label>
            <input
              id="pf-price"
              type="number"
              min={1}
              value={draft.price}
              onChange={(e) => set('price', e.target.value)}
              placeholder="1890"
              className={`${inputCls} font-mono-num`}
            />
          </div>
          <div>
            <Label htmlFor="pf-old">Regular / old price (৳)</Label>
            <div className="flex items-center gap-2">
              <input
                id="pf-old"
                type="number"
                min={1}
                value={draft.originalPrice}
                onChange={(e) => set('originalPrice', e.target.value)}
                placeholder="2650"
                className={`${inputCls} font-mono-num`}
              />
              {discount > 0 && (
                <span className="shrink-0 px-2 py-1 rounded-md bg-rose-50 border border-rose-200 text-[#E11D48] text-[11px] font-extrabold tabular-nums">
                  −{discount}%
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="pf-stock" required>
              Stock quantity
            </Label>
            <input
              id="pf-stock"
              type="number"
              min={0}
              value={draft.stock}
              onChange={(e) => set('stock', e.target.value)}
              className={`${inputCls} font-mono-num`}
            />
          </div>
          <div>
            <span className="block text-[11px] font-bold text-gray-700 mb-1">Stock status</span>
            <div className="h-9 flex items-center">
              <span
                className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold ${
                  status === 'in'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : status === 'low'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-rose-50 text-[#E11D48] border border-rose-200'
                }`}
              >
                {status === 'in' ? 'In Stock' : status === 'low' ? 'Low Stock' : 'Out of Stock'}
              </span>
              <span className="ml-2 text-[10px] text-gray-400">
                derived from quantity (low = under {LOW_STOCK_THRESHOLD})
              </span>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* 3. Media & gallery */}
      <SectionCard step={3} title="Media & gallery" hint="thumbnail + up to 3 extra angles">
        <div>
          <span className="block text-[11px] font-bold text-gray-700 mb-1.5">Main thumbnail</span>
          <ImageField
            id="pf-image"
            value={draft.imageUrl}
            onChange={(v) => set('imageUrl', v)}
            label="Main thumbnail preview"
          />
        </div>
        <div className="space-y-2">
          <span className="block text-[11px] font-bold text-gray-700">
            Gallery images <span className="text-gray-400 font-normal">({draft.galleryUrls.length}/{MAX_GALLERY})</span>
          </span>
          {draft.galleryUrls.map((url, idx) => (
            <div key={idx} className="flex items-start gap-2.5">
              <div className="flex-1 min-w-0">
                <ImageField
                  id={`pf-gallery-${idx}`}
                  value={url}
                  label={`Gallery image ${idx + 1} preview`}
                  onChange={(v) =>
                    set(
                      'galleryUrls',
                      draft.galleryUrls.map((u, i) => (i === idx ? v : u))
                    )
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => set('galleryUrls', draft.galleryUrls.filter((_, i) => i !== idx))}
                aria-label={`Remove gallery image ${idx + 1}`}
                className="mt-1 w-8 h-8 rounded-lg border border-gray-200 text-gray-500 hover:text-[#E11D48] hover:border-rose-200 flex items-center justify-center cursor-pointer shrink-0"
              >
                <i className="fa-solid fa-trash-can text-xs" aria-hidden="true" />
              </button>
            </div>
          ))}
          {draft.galleryUrls.length < MAX_GALLERY && (
            <button
              type="button"
              onClick={() => set('galleryUrls', [...draft.galleryUrls, ''])}
              className="w-full h-9 rounded-lg border border-dashed border-gray-300 hover:border-[#111827] text-[11px] font-bold text-gray-600 cursor-pointer"
            >
              <i className="fa-solid fa-plus text-[10px] mr-1" aria-hidden="true" />
              Add gallery image
            </button>
          )}
        </div>
      </SectionCard>

      {/* 4. Variants & details */}
      <SectionCard step={4} title="Variants & details">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="pf-sizes">Available sizes</Label>
            <TagInput
              id="pf-sizes"
              values={draft.sizes}
              onChange={(v) => set('sizes', v)}
              placeholder="S, M, L — Enter to add"
              presets={SIZE_PRESETS}
            />
          </div>
          <div>
            <Label htmlFor="pf-colors">Available colors</Label>
            <TagInput
              id="pf-colors"
              values={draft.colors}
              onChange={(v) => set('colors', v)}
              placeholder="Black, Silver — Enter to add"
              presets={COLOR_PRESETS}
            />
          </div>
        </div>
        <div>
          <Label htmlFor="pf-warranty">Warranty / guarantee</Label>
          <input
            id="pf-warranty"
            type="text"
            value={draft.warranty}
            onChange={(e) => set('warranty', e.target.value)}
            placeholder="e.g., 1 Year Official Warranty"
            className={inputCls}
          />
        </div>
        <div>
          <Label htmlFor="pf-highlights">Key highlights / specs</Label>
          <TagInput
            id="pf-highlights"
            values={draft.highlights}
            onChange={(v) => set('highlights', v)}
            placeholder="Each bullet point — Enter to add"
          />
        </div>
        <div>
          <Label htmlFor="pf-desc">Full product description</Label>
          <textarea
            id="pf-desc"
            rows={4}
            value={draft.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Describe materials, fit, care, what's in the box…"
            className="w-full p-3 rounded-lg border border-gray-200 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111827]"
          />
        </div>
      </SectionCard>

      {/* 5. Visibility & badges */}
      <SectionCard step={5} title="Visibility & badges">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(
            [
              { key: 'isActive', label: 'Active on storefront', hint: 'Off = hidden from customers' },
              { key: 'isFeatured', label: 'Featured', hint: 'Highlighted in listings' },
              { key: 'isFlashSale', label: 'Flash sale', hint: 'Shows in the Flash Sale row' },
              { key: 'isNew', label: 'New arrival', hint: 'Shows a New badge' },
            ] as const
          ).map((t) => (
            <label
              key={t.key}
              className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-[#FAFAFB] px-3 py-2.5 cursor-pointer"
            >
              <span>
                <span className="block text-xs font-bold text-[#111111]">{t.label}</span>
                <span className="block text-[10px] text-gray-500">{t.hint}</span>
              </span>
              <span className="relative inline-flex h-5 w-9 shrink-0">
                <input
                  type="checkbox"
                  checked={draft[t.key]}
                  onChange={(e) => set(t.key, e.target.checked)}
                  className="peer sr-only"
                />
                <span className="absolute inset-0 rounded-full bg-gray-300 peer-checked:bg-emerald-500 transition-colors" />
                <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
              </span>
            </label>
          ))}
        </div>
      </SectionCard>

      {error && (
        <p className="text-xs font-semibold text-[#E11D48] bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 hover:border-[#111827] cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-extrabold cursor-pointer"
        >
          {mode === 'create' ? 'Add product' : 'Save product'}
        </button>
      </div>
    </form>
  );
};

/* ------------------------------------------------------------------ */
/* Panel                                                              */
/* ------------------------------------------------------------------ */

/** Returns to the table from an effect, so state is never updated during render. */
const MissingProductRedirect: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  useEffect(() => {
    onBack();
  }, [onBack]);
  return null;
};

/** Lets the dashboard's quick search and overview shortcuts pre-filter this panel. */
export interface ProductFocusRequest {
  search?: string;
  stock?: 'all' | StockStatus;
  /** Change this value to re-apply the focus even if the request is identical. */
  nonce: number;
}

export interface AdminProductsPanelProps {
  products: Product[];
  focus?: ProductFocusRequest | null;
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (productId: string, patch: Partial<Product>) => void;
  onUpdateProductStock: (productId: string, stock: number) => void;
  onDeleteProduct: (productId: string) => void;
  onResetCatalog: () => void;
  isProductsDbEmpty: boolean;
  isSeedingProducts: boolean;
  isSupabaseConnected: boolean;
  onSeedDemo: () => void;
  defaultBrand: string;
}

type ViewMode = { kind: 'table' } | { kind: 'create' } | { kind: 'edit'; id: string };

export const AdminProductsPanel: React.FC<AdminProductsPanelProps> = ({
  products,
  focus,
  onAddProduct,
  onUpdateProduct,
  onUpdateProductStock,
  onDeleteProduct,
  onResetCatalog,
  isProductsDbEmpty,
  isSeedingProducts,
  isSupabaseConnected,
  onSeedDemo,
  defaultBrand,
}) => {
  const [view, setView] = useState<ViewMode>({ kind: 'table' });
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | StockStatus>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [quickEdit, setQuickEdit] = useState<{ id: string; field: 'price' | 'stock'; value: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Apply an external focus request (quick search / overview shortcut) whenever its nonce changes.
  useEffect(() => {
    if (!focus) return;
    setSearch(focus.search ?? '');
    setStockFilter(focus.stock ?? 'all');
    setCategoryFilter('all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.nonce]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const productSlugs = useMemo(
    () => products.map((p) => p.slug).filter((s): s is string => Boolean(s)),
    [products]
  );

  const existingSkus = useMemo(
    () => new Set(products.map((p) => (p.sku ?? '').toUpperCase()).filter(Boolean)),
    [products]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) if (p.subCategory) set.add(p.subCategory);
    return [...set].sort();
  }, [products]);

  const lowStockCount = products.filter((p) => stockStatusOf(p.stock) === 'low').length;
  const outCount = products.filter((p) => stockStatusOf(p.stock) === 'out').length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.subCategory !== categoryFilter) return false;
      if (stockFilter !== 'all' && stockStatusOf(p.stock) !== stockFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku ?? '').toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, stockFilter]);

  const allFilteredSelected = filtered.length > 0 && filtered.every((p) => selected.has(p.id));

  const toggleSelect = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleSelectAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) filtered.forEach((p) => next.delete(p.id));
      else filtered.forEach((p) => next.add(p.id));
      return next;
    });

  const bulkDelete = () => {
    if (selected.size === 0) return;
    if (!window.confirm(`Delete ${selected.size} product(s)? This cannot be undone.`)) return;
    const count = selected.size;
    selected.forEach((id) => onDeleteProduct(id));
    setSelected(new Set());
    flash(`Deleted ${count} product${count === 1 ? '' : 's'}`);
  };

  const duplicate = (product: Product) => {
    const copySku = product.sku ? generateSku(product.name, existingSkus) : undefined;
    const copy: Product = {
      ...product,
      id: newProductId(),
      name: `${product.name} (Copy)`,
      sku: copySku,
      // A copy is its own product: it needs its own URL, not the original's.
      slug: uniqueProductSlug(`${product.name} copy`, productSlugs),
      isNew: true,
    };
    onAddProduct(copy);
    flash(`Duplicated "${product.name}"`);
  };

  const commitQuickEdit = () => {
    if (!quickEdit) return;
    const product = products.find((p) => p.id === quickEdit.id);
    if (!product) return setQuickEdit(null);
    if (quickEdit.field === 'price') {
      const nextPrice = Number(quickEdit.value);
      if (!(nextPrice > 0)) {
        flash('Price must be greater than 0');
        return;
      }
      const original = Math.max(product.originalPrice, nextPrice);
      onUpdateProduct(product.id, {
        price: nextPrice,
        originalPrice: original,
        discountPercent: discountOf(nextPrice, original),
      });
    } else {
      const nextStock = Math.max(0, Number.parseInt(quickEdit.value, 10) || 0);
      onUpdateProductStock(product.id, nextStock);
    }
    setQuickEdit(null);
  };

  const formFor = (p?: Product) =>
    p ? draftFromProduct(p) : { ...emptyDraft(), brand: defaultBrand };

  const handleCreate = (draft: ProductDraft) => {
    const section: SectionCategory = draft.isFlashSale
      ? 'flash-sale'
      : (draft.sectionKey as SectionCategory);
    const price = Number(draft.price);
    const original = Math.max(price, Number(draft.originalPrice) || price);
    const stock = Math.max(0, Number.parseInt(draft.stock, 10) || 0);
    const sku = draft.sku.trim().toUpperCase() || generateSku(draft.name, existingSkus);
    const category = draft.customCategory.trim() || draft.subCategory.trim() || 'General';
    const visual = SECTION_OPTIONS.find((s) => s.value === section)?.defaultVisual ?? 'panjabi';

    const product: Product = {
      id: newProductId(),
      // Set once at creation; renaming later keeps the URL stable so shared links keep working.
      slug: uniqueProductSlug(draft.name, productSlugs),
      name: draft.name.trim(),
      brand: draft.brand.trim() || defaultBrand,
      sku,
      subCategory: category,
      categoryKey: category.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      section,
      price,
      originalPrice: original,
      discountPercent: discountOf(price, original),
      warranty: draft.warranty.trim() || '1 Year Official Warranty',
      badgeText: draft.isFlashSale ? 'FLASH SALE' : draft.isNew ? 'NEW' : undefined,
      stock,
      inStock: stock > 0,
      rating: 4.8,
      reviewCount: 0,
      visualType: visual,
      accentColor: '#111827',
      secondaryColor: '#E11D48',
      imageUrl: draft.imageUrl.trim() || undefined,
      galleryImages: draft.galleryUrls.map((u) => u.trim()).filter(Boolean).slice(0, MAX_GALLERY),
      variants: draft.colors.length > 0 ? draft.colors : ['Standard Edition'],
      sizes: draft.sizes.length > 0 ? draft.sizes : undefined,
      highlights: draft.highlights,
      specs: draft.highlights.length > 0 ? draft.highlights : [draft.warranty || '1 Year Official Warranty'],
      description: draft.description.trim(),
      tags: [category],
      isFeatured: draft.isFeatured,
      isNew: draft.isNew,
      isActive: draft.isActive,
    };
    onAddProduct(product);
    setView({ kind: 'table' });
    flash(`Added "${product.name}" (SKU ${sku})`);
  };

  const handleEdit = (id: string, draft: ProductDraft) => {
    const product = products.find((p) => p.id === id);
    if (!product) return;
    const section: SectionCategory = draft.isFlashSale
      ? 'flash-sale'
      : (draft.sectionKey as SectionCategory);
    const price = Number(draft.price);
    const original = Math.max(price, Number(draft.originalPrice) || price);
    const stock = Math.max(0, Number.parseInt(draft.stock, 10) || 0);
    const category = draft.customCategory.trim() || draft.subCategory.trim() || product.subCategory;

    onUpdateProduct(id, {
      name: draft.name.trim(),
      brand: draft.brand.trim() || defaultBrand,
      sku: draft.sku.trim().toUpperCase() || null,
      subCategory: category,
      section,
      price,
      originalPrice: original,
      discountPercent: discountOf(price, original),
      warranty: draft.warranty.trim(),
      badgeText: draft.isFlashSale ? 'FLASH SALE' : draft.isNew ? 'NEW' : undefined,
      stock,
      inStock: stock > 0,
      imageUrl: draft.imageUrl.trim() || undefined,
      galleryImages: draft.galleryUrls.map((u) => u.trim()).filter(Boolean).slice(0, MAX_GALLERY),
      variants: draft.colors,
      sizes: draft.sizes.length > 0 ? draft.sizes : undefined,
      highlights: draft.highlights,
      specs: draft.highlights.length > 0 ? draft.highlights : product.specs,
      description: draft.description.trim(),
      isFeatured: draft.isFeatured,
      isNew: draft.isNew,
      isActive: draft.isActive,
    });
    setView({ kind: 'table' });
    flash(`Saved "${draft.name.trim()}"`);
  };

  /* ---------------- Form view ---------------- */
  if (view.kind === 'create' || view.kind === 'edit') {
    const editing = view.kind === 'edit' ? products.find((p) => p.id === view.id) : undefined;
    if (view.kind === 'edit' && !editing) {
      // Product was deleted while its editor was open: fall back to the table.
      return <MissingProductRedirect onBack={() => setView({ kind: 'table' })} />;
    }
    return (
      <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <i className="fa-solid fa-boxes-stacked text-sm text-[#E11D48]" aria-hidden="true" />
            <h2 className="text-sm font-extrabold text-[#111111]">
              {view.kind === 'create' ? 'Add new product' : `Edit · ${editing?.name ?? ''}`}
            </h2>
          </div>
          {editing?.sku && (
            <span className="text-[11px] font-mono-num font-bold text-gray-500">SKU {editing.sku}</span>
          )}
        </div>
        <ProductForm
          key={view.kind === 'edit' ? view.id : 'create'}
          mode={view.kind}
          initial={view.kind === 'edit' && editing ? draftFromProduct(editing) : formFor()}
          existingSkus={existingSkus}
          categories={categories}
          onCancel={() => setView({ kind: 'table' })}
          onSubmit={(draft) =>
            view.kind === 'create' ? handleCreate(draft) : handleEdit(view.id, draft)
          }
        />
      </section>
    );
  }

  /* ---------------- Table view ---------------- */
  return (
    <div className="space-y-4">
      {isProductsDbEmpty && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div>
            <p className="text-xs font-extrabold text-[#111111]">Your Supabase products table is empty</p>
            <p className="text-[11px] text-gray-600 mt-0.5">
              The storefront shows local demo items. Seed them once so edits persist.
            </p>
          </div>
          <button
            type="button"
            onClick={onSeedDemo}
            disabled={isSeedingProducts}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer shrink-0"
          >
            <i className={`fa-solid ${isSeedingProducts ? 'fa-spinner fa-spin' : 'fa-cloud-arrow-up'} text-xs`} aria-hidden="true" />
            <span>{isSeedingProducts ? 'Seeding…' : 'Seed demo products'}</span>
          </button>
        </div>
      )}

      {/* Header + create */}
      <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-extrabold text-[#111111]">Product catalog</h2>
          <p className="text-[11px] text-gray-500 mt-0.5">
            {products.length} products · {lowStockCount} low stock · {outCount} out of stock
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setView({ kind: 'create' })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-extrabold cursor-pointer"
          >
            <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
            <span>Add product</span>
          </button>
          <button
            type="button"
            onClick={onResetCatalog}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-gray-200 hover:border-gray-400 text-[11px] font-bold text-gray-600 cursor-pointer"
          >
            <i className="fa-solid fa-rotate-left text-[11px]" aria-hidden="true" />
            <span>Reset catalog</span>
          </button>
        </div>
      </section>

      {notice && (
        <div className="rounded-xl bg-[#111827] text-white text-xs font-bold px-4 py-2.5">{notice}</div>
      )}

      {/* Filters */}
      <section className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-[11px] text-gray-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, SKU, or brand…"
            aria-label="Search products"
            className="w-full h-9 pl-8 pr-3 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="w-full h-9 px-2.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold focus:outline-none focus:border-[#111827]"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-4">
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as 'all' | StockStatus)}
            aria-label="Filter by stock status"
            className="w-full h-9 px-2.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold focus:outline-none focus:border-[#111827]"
          >
            <option value="all">All stock levels</option>
            <option value="in">In stock</option>
            <option value="low">Low stock (under {LOW_STOCK_THRESHOLD})</option>
            <option value="out">Out of stock</option>
          </select>
        </div>
      </section>

      {/* Bulk bar */}
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5">
          <span className="text-xs font-bold text-[#111111]">{selected.size} selected</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="h-8 px-3 rounded-lg border border-gray-200 bg-white text-[11px] font-bold text-gray-700 cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={bulkDelete}
              className="h-8 px-3 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-[11px] font-extrabold cursor-pointer"
            >
              <i className="fa-solid fa-trash-can text-[10px] mr-1" aria-hidden="true" />
              Delete selected
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <section className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="hidden lg:grid grid-cols-[40px_minmax(0,2.4fr)_minmax(0,1fr)_120px_140px_150px_110px] gap-3 items-center px-4 py-2.5 bg-gray-50 border-b border-gray-200 text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
          <span>
            <input
              type="checkbox"
              aria-label="Select all visible products"
              checked={allFilteredSelected}
              onChange={toggleSelectAll}
              className="accent-[#E11D48]"
            />
          </span>
          <span>Product</span>
          <span>SKU</span>
          <span>Price</span>
          <span>Stock</span>
          <span>Status</span>
          <span className="text-right">Actions</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-bold text-[#111111]">No products match these filters</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('all');
                setStockFilter('all');
              }}
              className="text-xs font-bold text-[#E11D48] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {filtered.map((p) => {
              const status = stockStatusOf(p.stock);
              const isEditingPrice = quickEdit?.id === p.id && quickEdit.field === 'price';
              const isEditingStock = quickEdit?.id === p.id && quickEdit.field === 'stock';
              return (
                <li
                  key={p.id}
                  className={`px-4 py-3 grid grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[40px_minmax(0,2.4fr)_minmax(0,1fr)_120px_140px_150px_110px] gap-x-3 gap-y-2 items-center ${
                    p.isActive === false ? 'bg-gray-50/80' : status === 'out' ? 'bg-rose-50/40' : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    aria-label={`Select ${p.name}`}
                    checked={selected.has(p.id)}
                    onChange={() => toggleSelect(p.id)}
                    className="accent-[#E11D48] row-span-2 lg:row-span-1 self-start lg:self-center"
                  />

                  {/* Product */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-lg bg-gray-50 border border-gray-100 p-1 flex items-center justify-center shrink-0 overflow-hidden">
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
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111111] truncate">{p.name}</p>
                      <p className="text-[11px] text-gray-500 truncate">
                        {p.brand} · {p.subCategory}
                      </p>
                    </div>
                  </div>

                  {/* SKU (lg+) */}
                  <span className="hidden lg:block text-[11px] font-mono-num font-bold text-gray-600 truncate">
                    {p.sku ?? <span className="text-gray-300">—</span>}
                  </span>

                  {/* Price: inline quick edit */}
                  <div className="col-start-2 lg:col-start-auto flex items-center gap-2 flex-wrap">
                    {isEditingPrice ? (
                      <input
                        autoFocus
                        type="number"
                        min={1}
                        value={quickEdit.value}
                        onChange={(e) => setQuickEdit({ ...quickEdit, value: e.target.value })}
                        onBlur={commitQuickEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitQuickEdit();
                          if (e.key === 'Escape') setQuickEdit(null);
                        }}
                        aria-label={`Price for ${p.name}`}
                        className="w-24 h-8 px-2 rounded-lg border border-[#111827] text-xs font-mono-num"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setQuickEdit({ id: p.id, field: 'price', value: String(p.price) })}
                        title="Click to edit price"
                        className="text-left cursor-pointer group"
                      >
                        <span className="block text-xs font-extrabold text-[#111111] tabular-nums group-hover:text-[#E11D48]">
                          {formatBDT(p.price)}
                        </span>
                        {p.discountPercent > 0 && (
                          <span className="block text-[10px] text-gray-400 line-through tabular-nums">
                            {formatBDT(p.originalPrice)}
                          </span>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Stock: inline quick edit */}
                  <div className="flex items-center gap-2">
                    {isEditingStock ? (
                      <input
                        autoFocus
                        type="number"
                        min={0}
                        value={quickEdit.value}
                        onChange={(e) => setQuickEdit({ ...quickEdit, value: e.target.value })}
                        onBlur={commitQuickEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitQuickEdit();
                          if (e.key === 'Escape') setQuickEdit(null);
                        }}
                        aria-label={`Stock for ${p.name}`}
                        className="w-20 h-8 px-2 rounded-lg border border-[#111827] text-xs font-mono-num"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setQuickEdit({ id: p.id, field: 'stock', value: String(p.stock) })}
                        title="Click to edit stock"
                        className={`text-xs font-extrabold tabular-nums cursor-pointer hover:underline ${
                          status === 'out' ? 'text-[#E11D48]' : status === 'low' ? 'text-amber-700' : 'text-[#111111]'
                        }`}
                      >
                        {p.stock} units
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onUpdateProductStock(p.id, p.stock + 5)}
                      aria-label={`Add 5 to stock for ${p.name}`}
                      className="h-6 px-1.5 rounded bg-gray-100 hover:bg-gray-200 text-[10px] font-extrabold text-gray-700 cursor-pointer"
                    >
                      +5
                    </button>
                  </div>

                  {/* Status badges */}
                  <div className="flex flex-wrap items-center gap-1">
                    {status === 'out' ? (
                      <span className="px-1.5 py-0.5 rounded bg-[#E11D48] text-white text-[10px] font-extrabold">Out of stock</span>
                    ) : status === 'low' ? (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-extrabold">Low stock</span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">In stock</span>
                    )}
                    {p.section === 'flash-sale' && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-extrabold">Flash</span>
                    )}
                    {p.isFeatured && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-extrabold">Featured</span>
                    )}
                    {p.isNew && (
                      <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 text-[10px] font-extrabold">New</span>
                    )}
                    {p.isActive === false && (
                      <span className="px-1.5 py-0.5 rounded bg-gray-200 text-gray-700 text-[10px] font-extrabold">Hidden</span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="col-span-2 lg:col-span-1 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setView({ kind: 'edit', id: p.id })}
                      aria-label={`Edit ${p.name}`}
                      title="Edit"
                      className="w-8 h-8 rounded-lg text-gray-500 hover:text-[#111111] hover:bg-gray-100 flex items-center justify-center cursor-pointer"
                    >
                      <i className="fa-solid fa-pen-to-square text-xs" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicate(p)}
                      aria-label={`Duplicate ${p.name}`}
                      title="Duplicate"
                      className="w-8 h-8 rounded-lg text-gray-500 hover:text-[#111111] hover:bg-gray-100 flex items-center justify-center cursor-pointer"
                    >
                      <i className="fa-regular fa-copy text-xs" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete "${p.name}"?`)) onDeleteProduct(p.id);
                      }}
                      aria-label={`Delete ${p.name}`}
                      title="Delete"
                      className="w-8 h-8 rounded-lg text-gray-400 hover:text-[#E11D48] hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                    >
                      <i className="fa-solid fa-trash-can text-xs" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="text-[11px] text-gray-500 px-1">
        Tip: click a price or stock value to edit it inline. Press Enter to save, Escape to cancel.
      </p>
    </div>
  );
};
