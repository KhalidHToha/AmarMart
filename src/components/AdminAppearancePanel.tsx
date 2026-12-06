import React, { useEffect, useState } from 'react';
import { FEATURED_CATEGORIES } from '../data/catalog';
import {
  DEFAULT_APPEARANCE_SETTINGS,
  THEME_PRESETS,
} from '../services/storeService';
import {
  AppearanceSettings,
  FontFamilyOption,
  HomepageSectionKey,
  NavMenuLink,
  StoreSettings,
} from '../types/store';
import { AdminHeroBannersManager } from './AdminHeroBannersManager';
import { handleImageFallbackError } from './ProductVisual';

interface AdminAppearancePanelProps {
  appearance: AppearanceSettings;
  settings: StoreSettings;
  onSaveAppearance: (
    nextAppearance: AppearanceSettings,
    settingsPatch?: Partial<StoreSettings>
  ) => void;
  onResetAppearance: () => void;
  onBackToStore: () => void;
}

const FONT_OPTIONS: { value: FontFamilyOption; label: string; sample: string }[] = [
  { value: 'Outfit', label: 'Outfit', sample: 'Modern Luxury Sans (Default)' },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans', sample: 'Crisp Tech & Editorial' },
  { value: 'Poppins', label: 'Poppins', sample: 'Friendly Geometric Retail' },
];

const SECTION_META: Record<
  HomepageSectionKey,
  { title: string; subtitle: string; iconClass: string; toggleField?: keyof AppearanceSettings }
> = {
  'hero-banner': {
    title: 'Hero Banner & 4 Trust Badges',
    subtitle: 'Main promotional slider and trust bar',
    iconClass: 'fa-solid fa-image',
    toggleField: 'showHeroBanner',
  },
  'flash-sale': {
    title: 'Flash Sale Countdown Section',
    subtitle: 'Live timer & hot-deal cards',
    iconClass: 'fa-solid fa-bolt',
    toggleField: 'showFlashSale',
  },
  'featured-categories': {
    title: 'Featured Categories Grid',
    subtitle: '10 department quick-links grid',
    iconClass: 'fa-solid fa-border-all',
    toggleField: 'showFeaturedCategories',
  },
  'trending-fashion': {
    title: 'Trending Fashion Row',
    subtitle: 'Panjabi, Saree, Sneakers & Bags',
    iconClass: 'fa-solid fa-shirt',
  },
  'smart-gadgets': {
    title: 'Smart Gadgets & Tech Row',
    subtitle: 'Phones, Earbuds, Chargers & Tech',
    iconClass: 'fa-solid fa-mobile-screen',
  },
  'mid-promo': {
    title: 'Mid Promo Banner',
    subtitle: 'Express checkout & COD highlight card',
    iconClass: 'fa-solid fa-rectangle-ad',
    toggleField: 'showMidPromoBanner',
  },
  'home-lifestyle': {
    title: 'Home & Lifestyle Row',
    subtitle: 'Kitchen, Appliances, Furniture & Kids',
    iconClass: 'fa-solid fa-couch',
  },
  'essentials-beauty': {
    title: 'Daily Essentials & Beauty Row',
    subtitle: 'Skincare, Personal Care & Organic',
    iconClass: 'fa-solid fa-spray-can-sparkles',
  },
  'why-choose-us': {
    title: '"Our Services & Our Impact" Section',
    subtitle: '4 service cards, impact stats & FAQs',
    iconClass: 'fa-solid fa-award',
    toggleField: 'showWhyChooseUs',
  },
};

const TARGET_SECTION_OPTIONS = [
  { value: 'flash-sale', label: 'Flash Sale Section' },
  { value: 'trending-fashion', label: 'Trending Fashion Section' },
  { value: 'smart-gadgets', label: 'Smart Gadgets Section' },
  { value: 'home-lifestyle', label: 'Home & Lifestyle Section' },
  { value: 'essentials-beauty', label: 'Daily Essentials & Beauty Section' },
  { value: 'why-choose-us', label: 'Our Services & Impact Section' },
];

export const AdminAppearancePanel: React.FC<AdminAppearancePanelProps> = ({
  appearance,
  settings,
  onSaveAppearance,
  onResetAppearance,
  onBackToStore,
}) => {
  const [draft, setDraft] = useState<AppearanceSettings>(appearance);
  const [heroHeadlineDraft, setHeroHeadlineDraft] = useState(settings.heroHeadline);
  const [heroSubtextDraft, setHeroSubtextDraft] = useState(settings.heroSubtext);
  const [heroBannerImageDraft, setHeroBannerImageDraft] = useState(settings.heroBannerImage);
  const [helplineDraft, setHelplineDraft] = useState(settings.helplineNumber);

  // Add New Navigation Link Draft
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkType, setNewLinkType] = useState<'category' | 'section'>('category');
  const [newLinkTarget, setNewLinkTarget] = useState('mens-fashion');
  const [publishedNotice, setPublishedNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraft(appearance);
  }, [appearance]);

  useEffect(() => {
    setHeroHeadlineDraft(settings.heroHeadline);
    setHeroSubtextDraft(settings.heroSubtext);
    setHeroBannerImageDraft(settings.heroBannerImage);
    setHelplineDraft(settings.helplineNumber);
  }, [
    settings.heroHeadline,
    settings.heroSubtext,
    settings.heroBannerImage,
    settings.helplineNumber,
  ]);

  const readFileAsDataUrl = (file: File | undefined, onLoaded: (url: string) => void) => {
    if (!file) return;

    // Security validation: MIME type, size, and extension checks
    const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
    const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

    // Check MIME type
    if (!ALLOWED_MIME_TYPES.includes(file.type as typeof ALLOWED_MIME_TYPES[number])) {
      console.warn(`[Security] Rejected file upload: invalid MIME type "${file.type}"`);
      return;
    }

    // Check file size (2MB limit)
    if (file.size > MAX_FILE_SIZE) {
      console.warn(`[Security] Rejected file upload: file size ${file.size} bytes exceeds 2MB limit`);
      return;
    }

    // Additional extension check as defense-in-depth
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    const fileName = file.name.toLowerCase();
    const hasValidExtension = allowedExtensions.some(ext => fileName.endsWith(ext));
    if (!hasValidExtension) {
      console.warn(`[Security] Rejected file upload: invalid file extension "${file.name}"`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Favicon upload handler - allows PNG, SVG, ICO (but blocks HTML, script content)
  const readFaviconAsDataUrl = (file: File | undefined, onLoaded: (url: string) => void) => {
    if (!file) return;

    // Favicon-specific allowed MIME types
    const ALLOWED_FAVICON_MIME_TYPES = [
      'image/png',
      'image/svg+xml',
      'image/x-icon',
      'image/vnd.microsoft.icon',
      'image/jpeg',
      'image/webp'
    ] as const;
    const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

    // Check MIME type
    if (!ALLOWED_FAVICON_MIME_TYPES.includes(file.type as typeof ALLOWED_FAVICON_MIME_TYPES[number])) {
      console.warn(`[Security] Rejected favicon upload: invalid MIME type "${file.type}"`);
      return;
    }

    // Check file size (2MB limit)
    if (file.size > MAX_FILE_SIZE) {
      console.warn(`[Security] Rejected favicon upload: file size ${file.size} bytes exceeds 2MB limit`);
      return;
    }

    // Additional extension check
    const allowedExtensions = ['.png', '.svg', '.ico', '.jpg', '.jpeg', '.webp'];
    const fileName = file.name.toLowerCase();
    const hasValidExtension = allowedExtensions.some(ext => fileName.endsWith(ext));
    if (!hasValidExtension) {
      console.warn(`[Security] Rejected favicon upload: invalid file extension "${file.name}"`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const applyThemePreset = (presetId: (typeof THEME_PRESETS)[number]['id']) => {
    const found = THEME_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setDraft((prev) => ({
      ...prev,
      themePreset: found.id,
      primaryColor: found.primaryColor,
      buttonColor: found.buttonColor,
    }));
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= draft.sectionOrder.length) return;
    const nextOrder = [...draft.sectionOrder];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved);
    setDraft((prev) => ({ ...prev, sectionOrder: nextOrder }));
  };

  const toggleSectionVisibility = (key: HomepageSectionKey) => {
    if (key === 'hero-banner') {
      setDraft((prev) => ({ ...prev, showHeroBanner: !prev.showHeroBanner }));
    } else if (key === 'flash-sale') {
      setDraft((prev) => ({ ...prev, showFlashSale: !prev.showFlashSale }));
    } else if (key === 'featured-categories') {
      setDraft((prev) => ({
        ...prev,
        showFeaturedCategories: !prev.showFeaturedCategories,
      }));
    } else if (key === 'mid-promo') {
      setDraft((prev) => ({ ...prev, showMidPromoBanner: !prev.showMidPromoBanner }));
    } else if (key === 'why-choose-us') {
      setDraft((prev) => ({ ...prev, showWhyChooseUs: !prev.showWhyChooseUs }));
    }
  };

  const isSectionVisible = (key: HomepageSectionKey): boolean => {
    if (key === 'hero-banner') return draft.showHeroBanner;
    if (key === 'flash-sale') return draft.showFlashSale;
    if (key === 'featured-categories') return draft.showFeaturedCategories;
    if (key === 'mid-promo') return draft.showMidPromoBanner;
    if (key === 'why-choose-us') return draft.showWhyChooseUs;
    return true;
  };

  const handleAddNavLink = () => {
    const cleanLabel = newLinkLabel.trim();
    if (!cleanLabel) return;
    const newItem: NavMenuLink = {
      id: `nav-${Date.now()}`,
      label: cleanLabel,
      targetType: newLinkType,
      targetValue: newLinkTarget,
    };
    setDraft((prev) => ({ ...prev, navLinks: [...prev.navLinks, newItem] }));
    setNewLinkLabel('');
  };

  const handleRenameNavLink = (id: string, label: string) => {
    setDraft((prev) => ({
      ...prev,
      navLinks: prev.navLinks.map((link) => (link.id === id ? { ...link, label } : link)),
    }));
  };

  const handleRemoveNavLink = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      navLinks: prev.navLinks.filter((link) => link.id !== id),
    }));
  };

  const handleMoveNavLink = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= draft.navLinks.length) return;
    const nextLinks = [...draft.navLinks];
    const [moved] = nextLinks.splice(index, 1);
    nextLinks.splice(targetIdx, 0, moved);
    setDraft((prev) => ({ ...prev, navLinks: nextLinks }));
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedLinks = draft.navLinks
      .map((l) => ({ ...l, label: l.label.trim() }))
      .filter((l) => l.label.length > 0);

    const payload: AppearanceSettings = {
      ...draft,
      announcementText:
        draft.announcementText.trim() || DEFAULT_APPEARANCE_SETTINGS.announcementText,
      heroButtonText:
        draft.heroButtonText.trim() || DEFAULT_APPEARANCE_SETTINGS.heroButtonText,
      navLinks:
        cleanedLinks.length > 0 ? cleanedLinks : DEFAULT_APPEARANCE_SETTINGS.navLinks,
      footerAbout: draft.footerAbout.trim() || DEFAULT_APPEARANCE_SETTINGS.footerAbout,
      footerCopyright:
        draft.footerCopyright.trim() || DEFAULT_APPEARANCE_SETTINGS.footerCopyright,
    };

    onSaveAppearance(payload, {
      heroHeadline: heroHeadlineDraft.trim() || settings.heroHeadline,
      heroSubtext: heroSubtextDraft.trim() || settings.heroSubtext,
      heroBannerImage: heroBannerImageDraft.trim(),
      helplineNumber: helplineDraft.trim() || settings.helplineNumber,
    });

    setPublishedNotice('Theme, sections, menus & footer published live to storefront!');
    window.setTimeout(() => setPublishedNotice(null), 3500);
  };

  const handleReset = () => {
    setDraft(DEFAULT_APPEARANCE_SETTINGS);
    onResetAppearance();
    setPublishedNotice('Appearance restored to default Sephora Velvet Berry theme.');
    window.setTimeout(() => setPublishedNotice(null), 3500);
  };

  return (
    <form onSubmit={handlePublish} className="space-y-6">
      {/* Top Sticky Action Bar */}
      <div className="bg-white rounded-2xl border border-gray-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs"
            style={{ backgroundColor: draft.primaryColor }}
          >
            <i className="fa-solid fa-paintbrush text-sm" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#111111]">
              Storefront Theme Customizer
            </h2>
            <p className="text-[11px] text-gray-500">
              Customize brand colors, typography, homepage sections, header links &amp; footer without code
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 hover:border-[#111827] text-xs font-bold text-gray-700 cursor-pointer transition-colors"
          >
            <i className="fa-solid fa-rotate-left text-xs" aria-hidden="true" />
            <span>Reset to Default</span>
          </button>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 hover:border-[#111827] text-xs font-bold text-[#111111] cursor-pointer transition-colors"
          >
            <i className="fa-solid fa-arrow-up-right-from-square text-xs" aria-hidden="true" />
            <span>Preview Live Store</span>
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-extrabold shadow-xs cursor-pointer transition-colors"
          >
            <i className="fa-solid fa-check text-xs" aria-hidden="true" />
            <span>Save &amp; Publish Changes</span>
          </button>
        </div>
      </div>

      {publishedNotice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2 text-xs font-bold text-emerald-700">
          <i className="fa-solid fa-circle-check text-sm shrink-0" aria-hidden="true" />
          <span>{publishedNotice}</span>
        </div>
      )}

      {/* ==================== 1. THEME & BRAND COLORS + LOGO & TYPOGRAPHY ==================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Presets + Custom Color Pickers */}
        <section className="xl:col-span-7 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#111111]">
                1. Theme &amp; Brand Colors
              </h3>
              <p className="text-[11px] text-gray-500">
                Choose a curated retail preset or fine-tune CSS variables with custom color pickers
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-gray-100 text-[10px] font-extrabold uppercase tracking-wider text-gray-600">
              {draft.themePreset === 'custom' ? 'Custom Palette' : 'Preset Active'}
            </span>
          </div>

          {/* 4 One-Click Theme Presets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {THEME_PRESETS.map((preset) => {
              const isSelected =
                draft.themePreset === preset.id &&
                draft.primaryColor.toUpperCase() === preset.primaryColor.toUpperCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyThemePreset(preset.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'border-[#111827] bg-gray-50 ring-2 ring-[#111827]/10'
                      : 'border-gray-200 hover:border-gray-400 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex items-center -space-x-1.5 shrink-0">
                      <span
                        className="w-7 h-7 rounded-lg border-2 border-white shadow-xs"
                        style={{ backgroundColor: preset.primaryColor }}
                      />
                      <span
                        className="w-7 h-7 rounded-lg border-2 border-white shadow-xs"
                        style={{ backgroundColor: preset.buttonColor }}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#111111] truncate">
                        {preset.name}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">{preset.tagline}</p>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-6 h-6 rounded-full bg-[#111827] text-white flex items-center justify-center shrink-0">
                      <i className="fa-solid fa-check text-[10px]" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Custom Color Pickers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="rounded-xl border border-gray-200 bg-[#FAFAFB] p-3.5 space-y-2">
              <label className="block text-xs font-bold text-gray-700">
                Primary Brand Color
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  aria-label="Primary Brand Color Picker"
                  value={draft.primaryColor}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      themePreset: 'custom',
                      primaryColor: e.target.value.toUpperCase(),
                    }))
                  }
                  className="w-10 h-10 rounded-lg border border-gray-300 bg-white cursor-pointer p-0.5"
                />
                <input
                  type="text"
                  value={draft.primaryColor}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      themePreset: 'custom',
                      primaryColor: e.target.value,
                    }))
                  }
                  placeholder="#BE185D"
                  className="flex-1 h-10 px-3 rounded-lg border border-gray-200 bg-white text-xs font-mono-num font-bold focus:outline-none focus:border-[#111827]"
                />
              </div>
              <p className="text-[10px] text-gray-500">
                Updates badges, sale accents, active category highlights &amp; links
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-[#FAFAFB] p-3.5 space-y-2">
              <label className="block text-xs font-bold text-gray-700">
                Button Color
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  aria-label="Button Color Picker"
                  value={draft.buttonColor}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      themePreset: 'custom',
                      buttonColor: e.target.value.toUpperCase(),
                    }))
                  }
                  className="w-10 h-10 rounded-lg border border-gray-300 bg-white cursor-pointer p-0.5"
                />
                <input
                  type="text"
                  value={draft.buttonColor}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      themePreset: 'custom',
                      buttonColor: e.target.value,
                    }))
                  }
                  placeholder="#0D0D0D"
                  className="flex-1 h-10 px-3 rounded-lg border border-gray-200 bg-white text-xs font-mono-num font-bold focus:outline-none focus:border-[#111827]"
                />
              </div>
              <p className="text-[10px] text-gray-500">
                Updates Add to Cart, Login, Checkout &amp; primary CTA buttons
              </p>
            </div>
          </div>
        </section>

        {/* Right: Logo & Typography */}
        <section className="xl:col-span-5 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-5 shadow-2xs">
          <div className="border-b border-gray-100 pb-3">
            <h3 className="text-sm font-extrabold text-[#111111]">
              Logo &amp; Typography
            </h3>
            <p className="text-[11px] text-gray-500">
              Switch between text wordmark or custom logo image &amp; select storefront font
            </p>
          </div>

          {/* Logo Text vs Logo Image Toggle */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-gray-700">
              Header &amp; Footer Brand Display
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-gray-100">
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, logoMode: 'text' }))}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  draft.logoMode === 'text'
                    ? 'bg-white text-[#111111] shadow-2xs'
                    : 'text-gray-600 hover:text-[#111111]'
                }`}
              >
                <i className="fa-solid fa-font mr-1.5 text-xs" aria-hidden="true" />
                Logo Text
              </button>
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, logoMode: 'image' }))}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  draft.logoMode === 'image'
                    ? 'bg-white text-[#111111] shadow-2xs'
                    : 'text-gray-600 hover:text-[#111111]'
                }`}
              >
                <i className="fa-regular fa-image mr-1.5 text-xs" aria-hidden="true" />
                Logo Image
              </button>
            </div>

            <div className="space-y-2">
              <input
                type="url"
                value={draft.logoUrl.startsWith('data:') ? '' : draft.logoUrl}
                onChange={(e) => setDraft((prev) => ({ ...prev, logoUrl: e.target.value }))}
                placeholder="https://example.com/logo.png"
                className="w-full h-9 px-3 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
              />
              <div className="flex items-center gap-2">
                <label className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-dashed border-gray-300 hover:border-[#E11D48] bg-[#FAFAFB] text-xs font-bold text-gray-700 hover:text-[#E11D48] cursor-pointer transition-colors">
                  <i className="fa-solid fa-cloud-arrow-up text-xs" aria-hidden="true" />
                  <span>Upload Logo File</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) =>
                      readFileAsDataUrl(e.target.files?.[0], (url) =>
                        setDraft((prev) => ({ ...prev, logoUrl: url, logoMode: 'image' }))
                      )
                    }
                  />
                </label>
                {draft.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, logoUrl: '', logoMode: 'text' }))}
                    className="h-9 px-3 rounded-lg border border-gray-200 text-xs font-bold text-gray-500 hover:text-[#E11D48] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              {draft.logoUrl && (
                <div className="p-2.5 rounded-xl border border-gray-200 bg-gray-50 flex items-center gap-3">
                  <img
                    src={draft.logoUrl}
                    alt="Store logo preview"
                    referrerPolicy="no-referrer"
                    onError={handleImageFallbackError}
                    className="h-9 max-w-[140px] object-contain bg-white rounded px-2 py-1 border border-gray-100"
                  />
                  <span className="text-[11px] font-semibold text-gray-600">
                    {draft.logoMode === 'image' ? 'Active on storefront' : 'Switch to Logo Image above to activate'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Favicon: browser tab icon, applied live as the admin edits */}
          <div className="space-y-2.5 pt-4 border-t border-gray-100">
            <div>
              <label className="block text-xs font-bold text-gray-700">Favicon (browser tab icon)</label>
              <p className="text-[11px] text-gray-500">
                Square PNG, SVG, or ICO, at least 64×64. Updates the browser tab immediately after publishing.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
                {draft.faviconUrl ? (
                  <img
                    src={draft.faviconUrl}
                    alt="Favicon preview"
                    referrerPolicy="no-referrer"
                    onError={handleImageFallbackError}
                    className="w-8 h-8 object-contain"
                  />
                ) : (
                  <i className="fa-regular fa-image text-gray-300" aria-hidden="true" />
                )}
              </div>
              <div className="flex-1 min-w-0 flex flex-wrap items-center gap-2">
                <input
                  type="url"
                  value={draft.faviconUrl.startsWith('data:') ? '' : draft.faviconUrl}
                  onChange={(e) => setDraft((prev) => ({ ...prev, faviconUrl: e.target.value }))}
                  placeholder="https://example.com/favicon.png"
                  aria-label="Favicon image URL"
                  className="flex-1 min-w-[160px] h-9 px-3 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
                />
                <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-dashed border-gray-300 hover:border-[#E11D48] bg-[#FAFAFB] text-xs font-bold text-gray-700 hover:text-[#E11D48] cursor-pointer shrink-0">
                  <i className="fa-solid fa-cloud-arrow-up text-xs" aria-hidden="true" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/png,image/svg+xml,image/x-icon,image/vnd.microsoft.icon,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      readFaviconAsDataUrl(e.target.files?.[0], (url) =>
                        setDraft((prev) => ({ ...prev, faviconUrl: url }))
                      );
                      e.target.value = '';
                    }}
                  />
                </label>
                {draft.faviconUrl && (
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, faviconUrl: '' }))}
                    className="h-9 px-3 rounded-lg border border-gray-200 text-xs font-bold text-gray-500 hover:text-[#E11D48] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Font Family Switcher */}
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-bold text-gray-700">
              Storefront Typography
            </label>
            <div className="space-y-2">
              {FONT_OPTIONS.map((font) => {
                const active = draft.fontFamily === font.value;
                return (
                  <button
                    key={font.value}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, fontFamily: font.value }))}
                    style={{ fontFamily: `'${font.value}', 'Hind Siliguri', sans-serif` }}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      active
                        ? 'border-[#111827] bg-gray-50 ring-2 ring-[#111827]/10'
                        : 'border-gray-200 hover:border-gray-400 bg-white'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-extrabold text-[#111111]">{font.label}</p>
                      <p className="text-[11px] text-gray-500">{font.sample}</p>
                    </div>
                    {active && (
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#E11D48]">
                        Active
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* ==================== 2. HOMEPAGE SECTION BUILDER (SHOW / HIDE / REORDER) ==================== */}
      <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-5 shadow-2xs">
        <div className="border-b border-gray-100 pb-3">
          <h3 className="text-sm font-extrabold text-[#111111]">
            2. Homepage Section Builder (Show / Hide / Reorder)
          </h3>
          <p className="text-[11px] text-gray-500">
            Toggle individual homepage blocks ON or OFF, reorder sections, and edit banner, announcement &amp; countdown content
          </p>
        </div>

        {/* Announcement Bar & Trust Badges Quick Toggles */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 bg-[#FAFAFB] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-[#111111]">
                  Top Announcement Bar
                </p>
                <p className="text-[11px] text-gray-500">
                  Slim top promo strip above the header
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <span className="text-[11px] font-bold text-gray-600">
                  {draft.showAnnouncementBar ? 'ON' : 'OFF'}
                </span>
                <input
                  type="checkbox"
                  checked={draft.showAnnouncementBar}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      showAnnouncementBar: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#E11D48] cursor-pointer"
                />
              </label>
            </div>
            <input
              type="text"
              value={draft.announcementText}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, announcementText: e.target.value }))
              }
              placeholder="FREE DELIVERY ON ORDERS OVER ৳2,500 | 100% AUTHENTIC PRODUCTS"
              className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-white text-xs font-semibold focus:outline-none focus:border-[#111827]"
            />
          </div>

          <div className="rounded-xl border border-gray-200 bg-[#FAFAFB] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-[#111111]">
                  4 Trust Badges Strip &amp; Flash Countdown
                </p>
                <p className="text-[11px] text-gray-500">
                  Control Trust Strip visibility and Flash Sale end time
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <span className="text-[11px] font-bold text-gray-600">
                  Trust Strip: {draft.showTrustBadges ? 'ON' : 'OFF'}
                </span>
                <input
                  type="checkbox"
                  checked={draft.showTrustBadges}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      showTrustBadges: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#E11D48] cursor-pointer"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[10px] font-bold text-gray-500 mb-1">
                  Flash Sale Countdown End Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={draft.flashSaleEndAt}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, flashSaleEndAt: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-white text-xs font-mono-num focus:outline-none focus:border-[#111827]"
                />
              </div>
              {draft.flashSaleEndAt && (
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, flashSaleEndAt: '' }))}
                  className="mt-4 h-9 px-3 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-600 hover:text-[#E11D48] cursor-pointer"
                >
                  Rolling 24h
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Hero Banner Content Editor */}
        <div className="rounded-xl border border-gray-200 bg-[#FAFAFB] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold text-[#111111]">
              Hero Banner Content (Slide 1)
            </h4>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <span className="text-[11px] font-bold text-gray-600">
                Hero Banner: {draft.showHeroBanner ? 'ON' : 'OFF'}
              </span>
              <input
                type="checkbox"
                checked={draft.showHeroBanner}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, showHeroBanner: e.target.checked }))
                }
                className="w-4 h-4 accent-[#E11D48] cursor-pointer"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 mb-1">
                Hero Title
              </label>
              <input
                type="text"
                value={heroHeadlineDraft}
                onChange={(e) => setHeroHeadlineDraft(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-white text-xs font-bold focus:outline-none focus:border-[#111827]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-500 mb-1">
                Button Text
              </label>
              <input
                type="text"
                value={draft.heroButtonText}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, heroButtonText: e.target.value }))
                }
                placeholder="Shop Offers Now"
                className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-white text-xs font-bold focus:outline-none focus:border-[#111827]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-500 mb-1">
                Hero Subtitle
              </label>
              <input
                type="text"
                value={heroSubtextDraft}
                onChange={(e) => setHeroSubtextDraft(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-white text-xs focus:outline-none focus:border-[#111827]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-500 mb-1">
                Banner Image URL (Optional)
              </label>
              <input
                type="url"
                value={heroBannerImageDraft.startsWith('data:') ? '' : heroBannerImageDraft}
                onChange={(e) => setHeroBannerImageDraft(e.target.value)}
                placeholder="https://example.com/hero-banner.png"
                className="w-full h-9 px-3 rounded-lg border border-gray-200 bg-white text-xs focus:outline-none focus:border-[#111827]"
              />
            </div>
          </div>

          {/* Hero Banners carousel manager. When any slides exist they replace the single-banner fields above. */}
          <div className="space-y-3 pt-4 border-t border-gray-100">
            <div>
              <p className="text-xs font-extrabold text-[#111111]">Hero Banners (carousel)</p>
              <p className="text-[11px] text-gray-500">
                Add slides with their own image, badge, headline, and button. Two or more active slides
                turn into an auto-playing carousel.
              </p>
            </div>
            <AdminHeroBannersManager
              slides={draft.heroBanners}
              onChange={(next) => setDraft((prev) => ({ ...prev, heroBanners: next }))}
            />
          </div>
        </div>

        {/* Ordered Homepage Sections List */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-gray-700">
            Homepage Section Order &amp; Visibility
          </p>
          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 overflow-hidden">
            {draft.sectionOrder.map((key, idx) => {
              const meta = SECTION_META[key];
              const visible = isSectionVisible(key);
              const canToggle = Boolean(meta.toggleField);

              return (
                <div
                  key={key}
                  className={`px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
                    visible ? 'bg-white' : 'bg-gray-50/80 opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-md bg-gray-100 text-[11px] font-extrabold text-gray-600 flex items-center justify-center tabular-nums shrink-0">
                      {idx + 1}
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-rose-50 text-[#E11D48] flex items-center justify-center shrink-0">
                      <i className={`${meta.iconClass} text-xs`} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#111111] truncate">
                        {meta.title}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">{meta.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canToggle && (
                      <button
                        type="button"
                        onClick={() => toggleSectionVisibility(key)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                          visible
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-gray-100 text-gray-500 border-gray-200'
                        }`}
                      >
                        <i
                          className={`fa-solid ${visible ? 'fa-eye' : 'fa-eye-slash'} mr-1 text-[10px]`}
                          aria-hidden="true"
                        />
                        {visible ? 'Visible' : 'Hidden'}
                      </button>
                    )}

                    <div className="inline-flex items-center border border-gray-200 rounded-lg bg-white">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        aria-label={`Move ${meta.title} up`}
                        className="w-7 h-7 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-30 rounded-l-lg cursor-pointer"
                      >
                        <i className="fa-solid fa-arrow-up text-[11px]" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === draft.sectionOrder.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        aria-label={`Move ${meta.title} down`}
                        className="w-7 h-7 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-30 rounded-r-lg cursor-pointer"
                      >
                        <i className="fa-solid fa-arrow-down text-[11px]" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== 3. NAVIGATION MENUS & FOOTER EDITOR ==================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Header Menu Manager */}
        <section className="xl:col-span-6 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-4 shadow-2xs">
          <div className="border-b border-gray-100 pb-3">
            <h3 className="text-sm font-extrabold text-[#111111]">
              3. Header Menu Manager
            </h3>
            <p className="text-[11px] text-gray-500">
              Add, rename, reorder, or remove links in the storefront navigation bar
            </p>
          </div>

          <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
            {draft.navLinks.map((link, idx) => (
              <div
                key={link.id}
                className="p-2.5 rounded-xl border border-gray-200 bg-[#FAFAFB] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={link.label}
                  onChange={(e) => handleRenameNavLink(link.id, e.target.value)}
                  aria-label={`Navigation label for ${link.label}`}
                  className="flex-1 h-8 px-2.5 rounded-lg border border-gray-200 bg-white text-xs font-bold focus:outline-none focus:border-[#111827]"
                />
                <span className="hidden sm:inline px-2 py-1 rounded bg-gray-100 text-[10px] font-semibold text-gray-600 max-w-[110px] truncate">
                  {link.targetValue}
                </span>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMoveNavLink(idx, -1)}
                  aria-label="Move link left"
                  className="w-7 h-8 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                >
                  <i className="fa-solid fa-arrow-up text-[10px]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === draft.navLinks.length - 1}
                  onClick={() => handleMoveNavLink(idx, 1)}
                  aria-label="Move link right"
                  className="w-7 h-8 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                >
                  <i className="fa-solid fa-arrow-down text-[10px]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={draft.navLinks.length <= 1}
                  onClick={() => handleRemoveNavLink(link.id)}
                  aria-label={`Remove ${link.label}`}
                  className="w-8 h-8 rounded-lg border border-gray-200 bg-white text-gray-400 hover:text-[#E11D48] hover:border-rose-200 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                >
                  <i className="fa-solid fa-trash-can text-xs" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          {/* Add New Nav Link */}
          <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-3.5 space-y-2.5">
            <p className="text-[11px] font-extrabold text-[#111111]">+ Add New Menu Link</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={newLinkLabel}
                onChange={(e) => setNewLinkLabel(e.target.value)}
                placeholder="Link Label (e.g. Eid Offer)"
                className="h-9 px-2.5 rounded-lg border border-gray-200 bg-white text-xs focus:outline-none focus:border-[#111827]"
              />
              <select
                value={newLinkType}
                onChange={(e) => {
                  const nextType = e.target.value as 'category' | 'section';
                  setNewLinkType(nextType);
                  setNewLinkTarget(
                    nextType === 'category'
                      ? FEATURED_CATEGORIES[0].categoryKey
                      : TARGET_SECTION_OPTIONS[0].value
                  );
                }}
                className="h-9 px-2.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold focus:outline-none focus:border-[#111827]"
              >
                <option value="category">Department Category</option>
                <option value="section">Homepage Section</option>
              </select>
              <select
                value={newLinkTarget}
                onChange={(e) => setNewLinkTarget(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold focus:outline-none focus:border-[#111827]"
              >
                {newLinkType === 'category'
                  ? FEATURED_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.categoryKey}>
                        {cat.label}
                      </option>
                    ))
                  : TARGET_SECTION_OPTIONS.map((sec) => (
                      <option key={sec.value} value={sec.value}>
                        {sec.label}
                      </option>
                    ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleAddNavLink}
              disabled={!newLinkLabel.trim()}
              className="w-full h-9 rounded-lg bg-[#111827] hover:bg-[#E11D48] disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Add Link to Navigation Bar
            </button>
          </div>
        </section>

        {/* Footer Customizer */}
        <section className="xl:col-span-6 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-4 shadow-2xs">
          <div className="border-b border-gray-100 pb-3">
            <h3 className="text-sm font-extrabold text-[#111111]">
              Footer Customizer
            </h3>
            <p className="text-[11px] text-gray-500">
              Edit Footer About Us copy, Helpline, Facebook / WhatsApp / Instagram URLs &amp; Copyright
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Footer &ldquo;About Us&rdquo; Description
              </label>
              <textarea
                rows={3}
                value={draft.footerAbout}
                onChange={(e) => setDraft((prev) => ({ ...prev, footerAbout: e.target.value }))}
                className="w-full p-3 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Helpline Phone Number
                </label>
                <input
                  type="text"
                  value={helplineDraft}
                  onChange={(e) => setHelplineDraft(e.target.value)}
                  placeholder="+880 1812-345678"
                  className="w-full h-9 px-3 rounded-lg border border-gray-200 text-xs font-mono-num focus:outline-none focus:border-[#111827]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Facebook Page URL
                </label>
                <input
                  type="url"
                  value={draft.footerFacebookUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, footerFacebookUrl: e.target.value }))
                  }
                  placeholder="https://facebook.com/yourpage"
                  className="w-full h-9 px-3 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  WhatsApp Chat Link
                </label>
                <input
                  type="url"
                  value={draft.footerWhatsappUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, footerWhatsappUrl: e.target.value }))
                  }
                  placeholder="https://wa.me/8801812345678"
                  className="w-full h-9 px-3 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Instagram Profile URL
                </label>
                <input
                  type="url"
                  value={draft.footerInstagramUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, footerInstagramUrl: e.target.value }))
                  }
                  placeholder="https://instagram.com/yourbrand"
                  className="w-full h-9 px-3 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Copyright Text
              </label>
              <input
                type="text"
                value={draft.footerCopyright}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, footerCopyright: e.target.value }))
                }
                placeholder="© 2021–2026 AmarMart Bangladesh. All rights reserved."
                className="w-full h-9 px-3 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Save & Publish Footer Bar */}
      <div className="bg-white rounded-2xl border border-gray-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 hover:border-[#111827] text-xs font-bold text-gray-700 cursor-pointer"
        >
          <i className="fa-solid fa-rotate-left text-xs" aria-hidden="true" />
          <span>Reset to Default</span>
        </button>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-extrabold shadow-xs cursor-pointer"
        >
          <i className="fa-solid fa-check text-xs" aria-hidden="true" />
          <span>Save &amp; Publish Changes</span>
        </button>
      </div>
    </form>
  );
};
