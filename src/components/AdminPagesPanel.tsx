import React, { useMemo, useState } from 'react';
import { createPageId, slugify } from '../services/storeService';
import { CustomPage, PageBlock } from '../types/store';

interface AdminPagesPanelProps {
  pages: CustomPage[];
  /** Replaces the full pages list; the context persists it with the appearance settings. */
  onChangePages: (next: CustomPage[]) => void;
}

const CORE_SLUGS = ['about-us', 'privacy-policy', 'return-policy', 'terms'];

const todayIso = (): string => new Date().toISOString().slice(0, 10);

const blockId = (): string => `block-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const newBlock = (type: PageBlock['type']): PageBlock => {
  if (type === 'bullets') return { id: blockId(), type, items: [''] };
  return { id: blockId(), type, text: '' };
};

const fieldLabel = 'block text-[11px] font-bold text-gray-700 mb-1';
const fieldInput =
  'w-full h-9 px-3 rounded-lg border border-gray-200 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111827]';
const textareaCls =
  'w-full p-2.5 rounded-lg border border-gray-200 bg-white text-xs leading-relaxed text-[#111111] focus:outline-none focus:border-[#111827]';

/** One content block: heading, paragraph, or bullet list. Edited in place. */
const BlockEditor: React.FC<{
  block: PageBlock;
  index: number;
  total: number;
  onChange: (next: PageBlock) => void;
  onMove: (delta: number) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}> = ({ block, index, total, onChange, onMove, onDuplicate, onRemove }) => {
  const typeLabel = block.type === 'heading' ? 'Heading' : block.type === 'paragraph' ? 'Paragraph' : 'Bullet list';

  return (
    <div className="rounded-xl border border-gray-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-gray-100 bg-gray-50 rounded-t-xl">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
          {index + 1}. {typeLabel}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label="Move block up"
            className="w-7 h-7 rounded-md border border-gray-200 bg-white text-gray-600 hover:text-[#E11D48] disabled:opacity-30 cursor-pointer"
          >
            <i className="fa-solid fa-arrow-up text-[10px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label="Move block down"
            className="w-7 h-7 rounded-md border border-gray-200 bg-white text-gray-600 hover:text-[#E11D48] disabled:opacity-30 cursor-pointer"
          >
            <i className="fa-solid fa-arrow-down text-[10px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            aria-label="Duplicate block"
            className="w-7 h-7 rounded-md border border-gray-200 bg-white text-gray-600 hover:text-[#111111] cursor-pointer"
          >
            <i className="fa-regular fa-copy text-[10px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove block"
            className="w-7 h-7 rounded-md border border-rose-200 bg-rose-50 text-[#E11D48] hover:bg-[#E11D48] hover:text-white cursor-pointer"
          >
            <i className="fa-solid fa-trash-can text-[10px]" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="p-3">
        {block.type === 'heading' && (
          <input
            type="text"
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            placeholder="Section heading"
            aria-label="Heading text"
            className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm font-extrabold text-[#111111] focus:outline-none focus:border-[#111827]"
          />
        )}

        {block.type === 'paragraph' && (
          <textarea
            rows={3}
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            placeholder="Write a paragraph…"
            aria-label="Paragraph text"
            className={textareaCls}
          />
        )}

        {block.type === 'bullets' && (
          <div className="space-y-1.5">
            {block.items.map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-gray-400 text-xs" aria-hidden="true">•</span>
                <input
                  type="text"
                  value={item}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      items: block.items.map((x, j) => (j === i ? e.target.value : x)),
                    })
                  }
                  placeholder="Bullet point"
                  aria-label={`Bullet ${i + 1}`}
                  className={fieldInput}
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...block,
                      items: block.items.length > 1 ? block.items.filter((_, j) => j !== i) : block.items,
                    })
                  }
                  aria-label={`Remove bullet ${i + 1}`}
                  className="w-8 h-8 shrink-0 rounded-lg text-gray-400 hover:text-[#E11D48] hover:bg-rose-50 cursor-pointer"
                >
                  <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => onChange({ ...block, items: [...block.items, ''] })}
              className="mt-1 h-8 px-3 rounded-lg border border-dashed border-gray-300 hover:border-[#111827] text-[11px] font-bold text-gray-600 cursor-pointer"
            >
              <i className="fa-solid fa-plus text-[10px] mr-1" aria-hidden="true" />
              Add bullet
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const AdminPagesPanel: React.FC<AdminPagesPanelProps> = ({ pages, onChangePages }) => {
  const [selectedId, setSelectedId] = useState<string | null>(pages[0]?.id ?? null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selected = useMemo(
    () => pages.find((p) => p.id === selectedId) ?? pages[0] ?? null,
    [pages, selectedId]
  );

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  /** Replace one page and stamp its updated date. */
  const patchPage = (id: string, patch: Partial<CustomPage>) => {
    onChangePages(
      pages.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: todayIso() } : p))
    );
  };

  const patchBlocks = (id: string, updater: (blocks: PageBlock[]) => PageBlock[]) => {
    const page = pages.find((p) => p.id === id);
    if (!page) return;
    patchPage(id, { blocks: updater(page.blocks) });
  };

  const addPage = () => {
    const page: CustomPage = {
      id: createPageId(),
      title: 'New page',
      slug: `new-page-${pages.length + 1}`,
      published: false,
      blocks: [newBlock('heading'), newBlock('paragraph')],
      updatedAt: todayIso(),
    };
    onChangePages([...pages, page]);
    setSelectedId(page.id);
    setSlugTouched(false);
    flash('Page created as a draft. Publish it when ready.');
  };

  const deletePage = (page: CustomPage) => {
    const isCore = CORE_SLUGS.includes(page.slug);
    const message = isCore
      ? `Delete the core page "${page.title}"? Its footer link will stop working until you recreate it.`
      : `Delete "${page.title}"? This cannot be undone.`;
    if (!window.confirm(message)) return;
    const remaining = pages.filter((p) => p.id !== page.id);
    onChangePages(remaining);
    setSelectedId(remaining[0]?.id ?? null);
    flash(`Deleted "${page.title}"`);
  };

  const validateSlug = (slug: string, pageId: string): string | null => {
    if (!slug) return 'Slug is required.';
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return 'Use lowercase letters, numbers, and hyphens only.';
    if (pages.some((p) => p.id !== pageId && p.slug === slug)) return 'Another page already uses this slug.';
    return null;
  };

  if (!selected) {
    return (
      <section className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3 shadow-2xs">
        <p className="text-sm font-extrabold text-[#111111]">No pages yet</p>
        <button
          type="button"
          onClick={addPage}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-extrabold cursor-pointer"
        >
          <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
          Add page
        </button>
      </section>
    );
  }

  const isCore = CORE_SLUGS.includes(selected.slug);
  const publicPath = `/page/${selected.slug}`;

  return (
    <div className="space-y-5">
      <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-[#111111] tracking-tight">Store pages</h2>
          <p className="text-xs text-gray-500 mt-1">
            Edit About, policies, and custom pages. Published pages are linked from the footer and open at their URL.
          </p>
        </div>
        <button
          type="button"
          onClick={addPage}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-extrabold cursor-pointer shrink-0"
        >
          <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
          Add custom page
        </button>
      </section>

      {notice && (
        <div className="rounded-xl bg-[#111827] text-white text-xs font-bold px-4 py-2.5">{notice}</div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Page list */}
        <aside className="xl:col-span-4 bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
          <ul className="divide-y divide-gray-100">
            {pages.map((page) => {
              const active = page.id === selected.id;
              return (
                <li key={page.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(page.id);
                      setSlugTouched(false);
                      setError(null);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full text-left px-4 py-3 flex items-start justify-between gap-2 cursor-pointer transition-colors ${
                      active ? 'bg-[#FAFAFB] border-l-2 border-[#E11D48]' : 'hover:bg-gray-50 border-l-2 border-transparent'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block text-xs font-extrabold text-[#111111] truncate">{page.title}</span>
                      <span className="block text-[11px] font-mono-num text-gray-500 truncate">/page/{page.slug}</span>
                    </span>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                        page.published ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {page.published ? 'Live' : 'Draft'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Editor */}
        <section className="xl:col-span-8 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                {isCore ? 'Core page' : 'Custom page'} · Last updated {selected.updatedAt}
              </p>
              <a
                href={publicPath}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-[#E11D48] hover:underline break-all"
              >
                View {publicPath} <i className="fa-solid fa-arrow-up-right-from-square text-[10px] ml-0.5" aria-hidden="true" />
              </a>
            </div>

            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <span className="text-xs font-bold text-gray-700">{selected.published ? 'Published' : 'Draft (hidden)'}</span>
              <span className="relative inline-flex h-6 w-11 shrink-0">
                <input
                  type="checkbox"
                  role="switch"
                  aria-label="Published"
                  checked={selected.published}
                  onChange={(e) => patchPage(selected.id, { published: e.target.checked })}
                  className="peer sr-only"
                />
                <span className="absolute inset-0 rounded-full bg-gray-300 peer-checked:bg-emerald-500 transition-colors" />
                <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pg-title" className={fieldLabel}>
                Page title <span className="text-[#E11D48]">*</span>
              </label>
              <input
                id="pg-title"
                type="text"
                value={selected.title}
                onChange={(e) => {
                  const title = e.target.value;
                  // Keep the slug in step with the title until the admin edits the slug directly.
                  patchPage(selected.id, {
                    title,
                    ...(slugTouched || isCore ? {} : { slug: slugify(title) }),
                  });
                }}
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="pg-slug" className={fieldLabel}>
                URL slug <span className="text-[#E11D48]">*</span>
              </label>
              <input
                id="pg-slug"
                type="text"
                value={selected.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  const slug = e.target.value.toLowerCase();
                  const problem = validateSlug(slug, selected.id);
                  setError(problem);
                  // Only store valid slugs, so the public URL can never break.
                  if (!problem) patchPage(selected.id, { slug });
                }}
                aria-invalid={error ? true : undefined}
                className={`${fieldInput} font-mono-num ${error ? 'border-[#E11D48]' : ''}`}
              />
              {error ? (
                <p className="text-[11px] font-semibold text-[#E11D48] mt-1">{error}</p>
              ) : (
                <p className="text-[10px] text-gray-400 mt-1">Public URL: {publicPath}</p>
              )}
            </div>
          </div>

          {/* Content blocks */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#111111]">Content</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['heading', 'paragraph', 'bullets'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => patchBlocks(selected.id, (blocks) => [...blocks, newBlock(type)])}
                    className="h-8 px-2.5 rounded-lg border border-gray-200 hover:border-[#111827] bg-white text-[11px] font-bold text-gray-700 cursor-pointer"
                  >
                    <i className="fa-solid fa-plus text-[9px] mr-1" aria-hidden="true" />
                    {type === 'heading' ? 'Heading' : type === 'paragraph' ? 'Paragraph' : 'Bullets'}
                  </button>
                ))}
              </div>
            </div>

            {selected.blocks.length === 0 && (
              <p className="text-xs text-gray-500 text-center py-6 border border-dashed border-gray-300 rounded-xl">
                No content yet. Add a heading, paragraph, or bullet list above.
              </p>
            )}

            {selected.blocks.map((block, index) => (
              <BlockEditor
                key={block.id}
                block={block}
                index={index}
                total={selected.blocks.length}
                onChange={(next) =>
                  patchBlocks(selected.id, (blocks) => blocks.map((b) => (b.id === block.id ? next : b)))
                }
                onMove={(delta) =>
                  patchBlocks(selected.id, (blocks) => {
                    const target = index + delta;
                    if (target < 0 || target >= blocks.length) return blocks;
                    const next = [...blocks];
                    const [item] = next.splice(index, 1);
                    next.splice(target, 0, item);
                    return next;
                  })
                }
                onDuplicate={() =>
                  patchBlocks(selected.id, (blocks) => {
                    const copy = { ...block, id: blockId() };
                    const next = [...blocks];
                    next.splice(index + 1, 0, copy);
                    return next;
                  })
                }
                onRemove={() =>
                  patchBlocks(selected.id, (blocks) => blocks.filter((b) => b.id !== block.id))
                }
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-gray-100">
            <p className="text-[11px] text-gray-500">
              Changes save automatically and appear on the storefront right away.
            </p>
            <button
              type="button"
              onClick={() => deletePage(selected)}
              className="h-9 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-[#E11D48] hover:text-white hover:border-[#E11D48] text-[11px] font-bold text-[#E11D48] transition-colors cursor-pointer"
            >
              <i className="fa-solid fa-trash text-[10px] mr-1" aria-hidden="true" />
              Delete page
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
