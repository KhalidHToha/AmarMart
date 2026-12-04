import React, { useState } from 'react';
import {
  createHeroBannerId,
  DEFAULT_HERO_BANNER,
  MAX_HERO_BANNERS,
} from '../services/storeService';
import { HeroBannerSlide } from '../types/store';
import { handleImageFallbackError } from './ProductVisual';

interface AdminHeroBannersManagerProps {
  slides: HeroBannerSlide[];
  onChange: (next: HeroBannerSlide[]) => void;
}

const TARGET_SECTIONS: { value: string; label: string }[] = [
  { value: 'flash-sale', label: 'Flash Sale' },
  { value: 'trending-fashion', label: 'Trending Fashion' },
  { value: 'smart-gadgets', label: 'Smart Gadgets' },
  { value: 'home-lifestyle', label: 'Home & Lifestyle' },
  { value: 'essentials-beauty', label: 'Daily Essentials & Beauty' },
  { value: 'why-choose-us', label: 'Our Services & Impact' },
];

const TARGET_CATEGORIES: { value: string; label: string }[] = [
  { value: 'mens-fashion', label: "Men's Fashion" },
  { value: 'womens-fashion', label: "Women's Fashion" },
  { value: 'smartphones-gadgets', label: 'Smartphones & Gadgets' },
  { value: 'home-kitchen', label: 'Home & Kitchen' },
  { value: 'health-beauty', label: 'Health & Beauty' },
  { value: 'organic-grocery', label: 'Organic Grocery' },
  { value: 'watches-bags', label: 'Watches & Bags' },
  { value: 'kids-toys', label: 'Kids & Toys' },
  { value: 'computer-accessories', label: 'Computer & Laptop' },
  { value: 'furniture-decor', label: 'Furniture & Decor' },
];

const fieldLabel = 'block text-[11px] font-bold text-gray-700 mb-1';
const fieldInput =
  'w-full h-9 px-3 rounded-lg border border-gray-200 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111827]';

const readFile = (file: File | undefined, onLoaded: (url: string) => void) => {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') onLoaded(reader.result);
  };
  reader.readAsDataURL(file);
};

/** One image input: URL field plus a file upload, with a live preview. */
const SlideImageField: React.FC<{
  label: string;
  hint?: string;
  value: string;
  onChange: (next: string) => void;
  id: string;
}> = ({ label, hint, value, onChange, id }) => {
  const isData = value.startsWith('data:');
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className={fieldLabel}>
          {label}
        </label>
        {hint && <span className="text-[10px] text-gray-400">{hint}</span>}
      </div>
      <div className="flex items-start gap-2.5">
        <div className="w-20 h-14 rounded-lg border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
          {value ? (
            <img
              src={value}
              alt={`${label} preview`}
              referrerPolicy="no-referrer"
              onError={handleImageFallbackError}
              className="w-full h-full object-contain"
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
            className={fieldInput}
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
                  readFile(e.target.files?.[0], onChange);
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
    </div>
  );
};

/** Add / edit / delete / reorder hero slides. Changes stay in the draft until the page is published. */
export const AdminHeroBannersManager: React.FC<AdminHeroBannersManagerProps> = ({ slides, onChange }) => {
  // null = list view; 'new' = creating; otherwise the id of the slide being edited.
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<HeroBannerSlide | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startNew = () => {
    setDraft({ id: createHeroBannerId(), ...DEFAULT_HERO_BANNER });
    setEditing('new');
    setError(null);
  };

  const startEdit = (slide: HeroBannerSlide) => {
    setDraft({ ...slide });
    setEditing(slide.id);
    setError(null);
  };

  const cancel = () => {
    setEditing(null);
    setDraft(null);
    setError(null);
  };

  const saveDraft = () => {
    if (!draft) return;
    if (!draft.headline.trim() && !draft.imageUrl.trim()) {
      setError('Add a headline or a banner image so the slide has something to show.');
      return;
    }
    const cleaned: HeroBannerSlide = {
      ...draft,
      badgeText: draft.badgeText.trim(),
      headline: draft.headline.trim(),
      subtitle: draft.subtitle.trim(),
      buttonText: draft.buttonText.trim() || DEFAULT_HERO_BANNER.buttonText,
      targetValue: draft.targetValue.trim() || DEFAULT_HERO_BANNER.targetValue,
    };
    if (editing === 'new') {
      if (slides.length >= MAX_HERO_BANNERS) {
        setError(`You can have up to ${MAX_HERO_BANNERS} slides.`);
        return;
      }
      onChange([...slides, cleaned]);
    } else {
      onChange(slides.map((s) => (s.id === cleaned.id ? cleaned : s)));
    }
    cancel();
  };

  const remove = (id: string) => {
    if (!window.confirm('Delete this slide?')) return;
    onChange(slides.filter((s) => s.id !== id));
    if (editing === id) cancel();
  };

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  };

  const toggleActive = (id: string) =>
    onChange(slides.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));

  const update = <K extends keyof HeroBannerSlide>(key: K, value: HeroBannerSlide[K]) =>
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));

  const activeCount = slides.filter((s) => s.active).length;

  /* ----------------------------- Editor ----------------------------- */
  if (editing && draft) {
    const targets = draft.targetType === 'section' ? TARGET_SECTIONS : TARGET_CATEGORIES;
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-2.5">
          <p className="text-xs font-extrabold text-[#111111]">
            {editing === 'new' ? 'New hero slide' : 'Edit hero slide'}
          </p>
          <button
            type="button"
            onClick={cancel}
            aria-label="Close slide editor"
            className="p-1 rounded text-gray-400 hover:text-[#111111] cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-4">
            <SlideImageField
              id="hb-image"
              label="Banner image (desktop & tablet)"
              hint="Wide, 1200×500 recommended"
              value={draft.imageUrl}
              onChange={(v) => update('imageUrl', v)}
            />
            <SlideImageField
              id="hb-mobile-image"
              label="Mobile banner image (optional)"
              hint="Falls back to the banner image"
              value={draft.mobileImageUrl}
              onChange={(v) => update('mobileImageUrl', v)}
            />
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="hb-badge" className={fieldLabel}>
                Promo badge text
              </label>
              <input
                id="hb-badge"
                type="text"
                value={draft.badgeText}
                onChange={(e) => update('badgeText', e.target.value)}
                placeholder="e.g., MEGA SALE 2026"
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="hb-headline" className={fieldLabel}>
                Headline title
              </label>
              <input
                id="hb-headline"
                type="text"
                value={draft.headline}
                onChange={(e) => update('headline', e.target.value)}
                placeholder="e.g., Up to 50% off smartphones"
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="hb-subtitle" className={fieldLabel}>
                Subtitle
              </label>
              <textarea
                id="hb-subtitle"
                rows={2}
                value={draft.subtitle}
                onChange={(e) => update('subtitle', e.target.value)}
                placeholder="A short supporting line"
                className="w-full p-2.5 rounded-lg border border-gray-200 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111827]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="hb-button" className={fieldLabel}>
                  Button text
                </label>
                <input
                  id="hb-button"
                  type="text"
                  value={draft.buttonText}
                  onChange={(e) => update('buttonText', e.target.value)}
                  placeholder="Shop Now"
                  className={fieldInput}
                />
              </div>
              <div>
                <label htmlFor="hb-target-type" className={fieldLabel}>
                  Link to
                </label>
                <select
                  id="hb-target-type"
                  value={draft.targetType}
                  onChange={(e) => {
                    const type = e.target.value as HeroBannerSlide['targetType'];
                    update('targetType', type);
                    update('targetValue', type === 'section' ? 'flash-sale' : 'mens-fashion');
                  }}
                  className={`${fieldInput} bg-white`}
                >
                  <option value="section">Homepage section</option>
                  <option value="category">Category</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="hb-target" className={fieldLabel}>
                Target {draft.targetType === 'section' ? 'section' : 'category'}
              </label>
              <select
                id="hb-target"
                value={draft.targetValue}
                onChange={(e) => update('targetValue', e.target.value)}
                className={`${fieldInput} bg-white font-semibold`}
              >
                {targets.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-[#FAFAFB] px-3 py-2.5 cursor-pointer">
              <span>
                <span className="block text-xs font-bold text-[#111111]">Active on storefront</span>
                <span className="block text-[10px] text-gray-500">Off = saved but not shown</span>
              </span>
              <span className="relative inline-flex h-5 w-9 shrink-0">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) => update('active', e.target.checked)}
                  className="peer sr-only"
                />
                <span className="absolute inset-0 rounded-full bg-gray-300 peer-checked:bg-emerald-500 transition-colors" />
                <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
              </span>
            </label>
          </div>
        </div>

        {error && (
          <p className="text-xs font-semibold text-[#E11D48] bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={cancel}
            className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-bold text-gray-700 hover:border-[#111827] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={saveDraft}
            className="px-4 py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-extrabold cursor-pointer"
          >
            {editing === 'new' ? 'Add slide' : 'Save slide'}
          </button>
        </div>
      </div>
    );
  }

  /* ----------------------------- List ----------------------------- */
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-gray-500">
          {slides.length === 0
            ? 'No slides yet — the storefront shows its built-in showcase carousel.'
            : `${slides.length} slide${slides.length === 1 ? '' : 's'} · ${activeCount} active. Active slides form the carousel.`}
        </p>
        <button
          type="button"
          onClick={startNew}
          disabled={slides.length >= MAX_HERO_BANNERS}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#111827] hover:bg-[#E11D48] disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
        >
          <i className="fa-solid fa-plus text-[10px]" aria-hidden="true" />
          <span>Add slide</span>
        </button>
      </div>

      {slides.length > 0 && (
        <ul className="space-y-2">
          {slides.map((slide, index) => (
            <li
              key={slide.id}
              className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${
                slide.active ? 'border-gray-200 bg-white' : 'border-gray-200 bg-gray-50 opacity-75'
              }`}
            >
              <div className="flex flex-col shrink-0">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move slide ${index + 1} up`}
                  className="h-5 w-7 rounded-t-md border border-gray-200 bg-white text-gray-600 hover:text-[#E11D48] disabled:opacity-30 cursor-pointer"
                >
                  <i className="fa-solid fa-chevron-up text-[9px]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === slides.length - 1}
                  aria-label={`Move slide ${index + 1} down`}
                  className="h-5 w-7 rounded-b-md border border-t-0 border-gray-200 bg-white text-gray-600 hover:text-[#E11D48] disabled:opacity-30 cursor-pointer"
                >
                  <i className="fa-solid fa-chevron-down text-[9px]" aria-hidden="true" />
                </button>
              </div>

              <div className="w-20 h-14 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
                {slide.imageUrl ? (
                  <img
                    src={slide.imageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={handleImageFallbackError}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <i className="fa-regular fa-image text-gray-300" aria-hidden="true" />
                )}
              </div>

              <div className="flex-1 min-w-[160px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {slide.badgeText && (
                    <span className="px-1.5 py-0.5 rounded bg-[#FCE7F3] text-[#9D174D] text-[10px] font-extrabold uppercase tracking-wider">
                      {slide.badgeText}
                    </span>
                  )}
                  <p className="text-xs font-extrabold text-[#111111] truncate max-w-[260px]">
                    {slide.headline || '(image only)'}
                  </p>
                </div>
                <p className="text-[11px] text-gray-500 truncate">
                  {slide.buttonText} → {slide.targetType === 'section' ? 'Section' : 'Category'}: {slide.targetValue}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={slide.active}
                aria-label={`${slide.active ? 'Deactivate' : 'Activate'} slide ${index + 1}`}
                onClick={() => toggleActive(slide.id)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                  slide.active ? 'bg-emerald-500' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    slide.active ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(slide)}
                  className="h-8 px-3 rounded-lg border border-gray-200 bg-white hover:border-[#111827] text-[11px] font-bold text-gray-700 cursor-pointer"
                >
                  <i className="fa-solid fa-pen text-[10px] mr-1" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => remove(slide.id)}
                  className="h-8 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-[#E11D48] hover:text-white hover:border-[#E11D48] text-[11px] font-bold text-[#E11D48] transition-colors cursor-pointer"
                >
                  <i className="fa-solid fa-trash text-[10px] mr-1" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
