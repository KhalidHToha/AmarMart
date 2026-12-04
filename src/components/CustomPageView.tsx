import React from 'react';
import { useStore } from '../context/StoreContext';
import { CustomPage, PageBlock } from '../types/store';

interface CustomPageViewProps {
  /** Slug from the URL. Null when the path is not a store page. */
  slug: string | null;
  onBackToHome: () => void;
}

const formatUpdated = (iso: string): string => {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

const renderBlock = (block: PageBlock) => {
  if (block.type === 'heading') {
    return (
      <h2
        key={block.id}
        className="pt-4 text-lg sm:text-xl font-extrabold tracking-tight text-[#111111] dark:text-white"
      >
        {block.text}
      </h2>
    );
  }
  if (block.type === 'paragraph') {
    return (
      <p key={block.id} className="text-sm sm:text-[15px] leading-7 text-[#3F3F46] dark:text-[#D4D4D8]">
        {block.text}
      </p>
    );
  }
  return (
    <ul key={block.id} className="space-y-2.5 pl-1">
      {block.items.map((item, i) => (
        <li
          key={`${block.id}-${i}`}
          className="flex items-start gap-3 text-sm sm:text-[15px] leading-7 text-[#3F3F46] dark:text-[#D4D4D8]"
        >
          <span
            className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E11D48]"
            aria-hidden="true"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
};

/**
 * Editorial reading layout for About, Privacy, Returns, Terms, and custom pages.
 * Draft or unknown pages show a not-found state, never the content.
 */
export const CustomPageView: React.FC<CustomPageViewProps> = ({ slug, onBackToHome }) => {
  const { appearance, settings } = useStore();
  const page: CustomPage | undefined = slug
    ? appearance.pages.find((p) => p.slug === slug && p.published)
    : undefined;

  if (!page) {
    return (
      <main className="flex-1 max-w-[820px] w-full mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[#E11D48]">Page not found</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] dark:text-white">
          We could not find that page
        </h1>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
          The link may be out of date, or the page is not published yet.
        </p>
        <button
          type="button"
          onClick={onBackToHome}
          className="mt-2 px-6 py-3 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
        >
          Back to Home
        </button>
      </main>
    );
  }

  const storeName = settings.storeName.trim() || 'AmarMart';

  return (
    <main className="flex-1 w-full">
      <article className="max-w-[760px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <button
                type="button"
                onClick={onBackToHome}
                className="font-semibold hover:text-[#E11D48] cursor-pointer"
              >
                <i className="fa-solid fa-house text-[10px] mr-1" aria-hidden="true" />
                Back to Home
              </button>
            </li>
            <li aria-hidden="true" className="text-[#A1A1AA]">
              /
            </li>
            <li className="text-[#111111] dark:text-white font-semibold truncate max-w-[60vw]" aria-current="page">
              {page.title}
            </li>
          </ol>
        </nav>

        {/* Header */}
        <header className="mt-6 pb-6 border-b border-[#E4E4E7] dark:border-[#27272A] space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#BE185D] dark:text-[#F43F5E]">
            {storeName}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111] dark:text-white leading-tight">
            {page.title}
          </h1>
          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
            Last updated {formatUpdated(page.updatedAt)}
          </p>
        </header>

        {/* Body */}
        <div className="mt-8 space-y-4">
          {page.blocks.map((block) => renderBlock(block))}
        </div>

        {/* Footer note */}
        <div className="mt-12 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#141417] p-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
            Questions? Reach our helpline at{' '}
            <span className="font-bold text-[#111111] dark:text-white">{settings.helplineNumber}</span>.
          </p>
          <button
            type="button"
            onClick={onBackToHome}
            className="px-4 py-2 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-bold text-[#111111] dark:text-white hover:border-[#111111] dark:hover:border-white cursor-pointer"
          >
            Continue shopping
          </button>
        </div>
      </article>
    </main>
  );
};
