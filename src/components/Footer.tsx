import React from 'react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../data/catalog';

interface FooterProps {
  onNavigateSection: (sectionId: string) => void;
  onGoToCheckout: () => void;
  onOpenTrackOrder: () => void;
  onOpenAdmin: () => void;
  /** Opens a published store page by its slug, e.g. "about-us". */
  onOpenPage: (slug: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateSection,
  onGoToCheckout,
  onOpenTrackOrder,
  onOpenAdmin,
  onOpenPage,
}) => {
  const { settings, appearance } = useStore();

  /** Footer links point at the page slug, and only render when the page is published. */
  const pageIsLive = (slug: string) =>
    appearance.pages.some((p) => p.slug === slug && p.published);
  const brandTrimmed = settings.storeName.trim() || 'AmarMart';
  const hasMartSuffix = /mart$/i.test(brandTrimmed) && brandTrimmed.length > 4;

  const sanitizeHref = (rawUrl: string): string => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return '';
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? trimmed : '';
    } catch {
      return '';
    }
  };

  const safeLogoUrl = (() => {
    const raw = appearance.logoUrl.trim();
    if (!raw) return '';
    if (raw.startsWith('data:image/')) return raw;
    return sanitizeHref(raw);
  })();

  const facebookHref = sanitizeHref(appearance.footerFacebookUrl);
  const instagramHref = sanitizeHref(appearance.footerInstagramUrl);
  const whatsappDigits = settings.helplineNumber.replace(/\D/g, '');
  const defaultWhatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits.startsWith('88') ? whatsappDigits : `88${whatsappDigits}`}`
    : '';
  const whatsappHref = sanitizeHref(appearance.footerWhatsappUrl) || defaultWhatsappHref;

  return (
    <footer className="bg-[#0D0D0D] border-t border-[#27272A] text-[#A1A1AA] mt-8 transition-colors">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-12 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-8 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center gap-2">
              {appearance.logoMode === 'image' && safeLogoUrl ? (
                <img
                  src={safeLogoUrl}
                  alt={brandTrimmed}
                  referrerPolicy="no-referrer"
                  className="h-9 max-w-[160px] object-contain"
                />
              ) : (
                <>
                  <div className="w-8 h-8 rounded-lg bg-[#BE185D] flex items-center justify-center text-white">
                    <i className="fa-solid fa-bag-shopping text-base" aria-hidden="true" />
                  </div>
                  <span className="text-xl font-extrabold text-white tracking-tight">
                    {hasMartSuffix ? (
                      <>
                        {brandTrimmed.slice(0, -4)}
                        <span className="text-[#F43F5E]">{brandTrimmed.slice(-4)}</span>
                      </>
                    ) : (
                      brandTrimmed
                    )}
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-[#A1A1AA] leading-relaxed max-w-sm">
              {appearance.footerAbout.trim() ||
                `Trusted since 2021 — Bangladesh's curated luxury & lifestyle shopping mall for fashion, official gadgets, home & kitchen, beauty, and organic groceries.`}
            </p>
            <div className="space-y-1.5 text-xs text-[#A1A1AA] pt-1">
              <p className="flex items-start gap-2">
                <i className="fa-solid fa-location-dot text-xs text-[#F43F5E] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Motijheel Flagship: Diganta Tower, 12/1 R.K. Mission Road, Dhaka-1203</span>
              </p>
              <p className="flex items-start gap-2">
                <i className="fa-solid fa-location-dot text-xs text-[#F43F5E] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Mirpur Branch: House #43/1, Road #3, Mirpur-2, Dhaka-1216</span>
              </p>
              <p className="flex items-center gap-2">
                <i className="fa-solid fa-phone text-xs text-[#F43F5E] shrink-0" aria-hidden="true" />
                <span>{settings.helplineNumber} (10 AM – 9:30 PM)</span>
              </p>
              <p className="flex items-center gap-2">
                <i className="fa-brands fa-whatsapp text-sm text-emerald-400 shrink-0" aria-hidden="true" />
                <span>WhatsApp Support: {settings.helplineNumber}</span>
              </p>
              <p className="flex items-center gap-2">
                <i className="fa-solid fa-envelope text-xs text-[#F43F5E] shrink-0" aria-hidden="true" />
                <span>support@amarmart.com.bd</span>
              </p>
            </div>
            {(facebookHref || whatsappHref || instagramHref) && (
              <div className="flex items-center gap-2 pt-1.5">
                {facebookHref && (
                  <a
                    href={facebookHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="w-8 h-8 rounded-lg bg-[#141417] border border-[#27272A] hover:border-[#BE185D] text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
                  >
                    <i className="fa-brands fa-facebook-f text-xs" aria-hidden="true" />
                  </a>
                )}
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="w-8 h-8 rounded-lg bg-[#141417] border border-[#27272A] hover:border-emerald-500 text-emerald-400 hover:text-white flex items-center justify-center transition-colors"
                  >
                    <i className="fa-brands fa-whatsapp text-sm" aria-hidden="true" />
                  </a>
                )}
                {instagramHref && (
                  <a
                    href={instagramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="w-8 h-8 rounded-lg bg-[#141417] border border-[#27272A] hover:border-[#BE185D] text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
                  >
                    <i className="fa-brands fa-instagram text-sm" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Categories Links */}
          <div className="lg:col-span-2 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Shop Categories</h4>
            <ul className="space-y-1.5 text-xs text-[#A1A1AA]">
              <li>
                <button type="button" onClick={() => onNavigateSection('flash-sale')} className="hover:text-white cursor-pointer">
                  Flash Sale
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('trending-fashion')} className="hover:text-white cursor-pointer">
                  Trending Fashion
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('smart-gadgets')} className="hover:text-white cursor-pointer">
                  Smart Gadgets &amp; Tech
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('home-lifestyle')} className="hover:text-white cursor-pointer">
                  Home &amp; Lifestyle
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('essentials-beauty')} className="hover:text-white cursor-pointer">
                  Daily Essentials &amp; Beauty
                </button>
              </li>
            </ul>
          </div>

          {/* Useful Links */}
          <div className="lg:col-span-3 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Customer Care &amp; Policy</h4>
            <ul className="space-y-1.5 text-xs text-[#A1A1AA]">
              <li>
                <button type="button" onClick={onOpenTrackOrder} className="hover:text-white cursor-pointer">
                  Track Order Status
                </button>
              </li>
              <li>
                <button type="button" onClick={onGoToCheckout} className="hover:text-white cursor-pointer">
                  Express Checkout
                </button>
              </li>
              {pageIsLive('about-us') && (
                <li>
                  <button type="button" onClick={() => onOpenPage('about-us')} className="hover:text-white cursor-pointer">
                    About Us
                  </button>
                </li>
              )}
              {pageIsLive('return-policy') && (
                <li>
                  <button type="button" onClick={() => onOpenPage('return-policy')} className="hover:text-white cursor-pointer">
                    Return &amp; Refund Policy
                  </button>
                </li>
              )}
              {pageIsLive('privacy-policy') && (
                <li>
                  <button type="button" onClick={() => onOpenPage('privacy-policy')} className="hover:text-white cursor-pointer">
                    Privacy Policy
                  </button>
                </li>
              )}
              {pageIsLive('terms') && (
                <li>
                  <button type="button" onClick={() => onOpenPage('terms')} className="hover:text-white cursor-pointer">
                    Terms &amp; Conditions
                  </button>
                </li>
              )}
              <li>
                <button type="button" onClick={() => onNavigateSection('why-choose-us')} className="hover:text-white cursor-pointer">
                  Official Warranty Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenAdmin} className="text-[#F43F5E] hover:text-[#F9A8D4] font-semibold cursor-pointer">
                  Admin Panel
                </button>
              </li>
            </ul>
          </div>

          {/* App & Delivery Highlight */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Delivery Coverage</h4>
            <div className="rounded-lg bg-[#141417] border border-[#27272A] p-4 space-y-2">
              <div className="flex items-center gap-2 text-white text-xs font-bold">
                <i className="fa-solid fa-mobile-screen-button text-sm text-[#F43F5E]" aria-hidden="true" />
                <span>Nationwide Courier Network</span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] leading-relaxed tabular-nums">
                Inside Dhaka: <strong className="text-white">{formatBDT(settings.insideDhakaFee)}</strong> (24h Express)
                <br />
                Outside Dhaka: <strong className="text-white">{formatBDT(settings.outsideDhakaFee)}</strong> (64 Districts)
              </p>
              <div className="pt-1 flex items-center gap-1.5 text-[11px] text-emerald-400 font-semibold">
                <i className="fa-solid fa-shield-halved text-xs" aria-hidden="true" />
                <span>DBID Verified Business</span>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Methods Bar */}
        <div className="py-5 border-b border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA] mr-2">
              Payment Methods:
            </span>
            {/* bKash */}
            <span className="px-2.5 py-1 rounded bg-[#E2136E] text-white text-[11px] font-extrabold tracking-tight">
              bKash
            </span>
            {/* Nagad */}
            <span className="px-2.5 py-1 rounded bg-[#F6921E] text-white text-[11px] font-extrabold tracking-tight">
              Nagad
            </span>
            {/* Rocket */}
            <span className="px-2.5 py-1 rounded bg-[#8C3494] text-white text-[11px] font-extrabold tracking-tight">
              Rocket
            </span>
            {/* Visa */}
            <span className="px-2.5 py-1 rounded bg-[#1A1F71] text-white text-[11px] font-extrabold italic tracking-wide border border-white/15">
              VISA
            </span>
            {/* Mastercard */}
            <span className="px-2.5 py-1 rounded bg-[#27272A] text-white text-[11px] font-bold border border-white/15 inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EB001B] inline-block" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#F79E1B] -ml-1.5 inline-block opacity-90" />
              <span>Mastercard</span>
            </span>
            {/* COD */}
            <span className="px-2.5 py-1 rounded bg-emerald-700 text-white text-[11px] font-extrabold tracking-tight">
              Cash on Delivery (COD)
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-gray-500">
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-white underline underline-offset-2 cursor-pointer"
            >
              Admin
            </button>
            <span>
              {appearance.footerCopyright.trim() ||
                `© 2021–2026 ${brandTrimmed} Bangladesh. All rights reserved.`}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
