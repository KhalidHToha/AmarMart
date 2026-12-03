import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { PaymentGateway, PaymentGatewayType } from '../types/store';
import { handleImageFallbackError } from './ProductVisual';

type GatewayDraft = Omit<PaymentGateway, 'id'>;

const EMPTY_DRAFT: GatewayDraft = {
  title: '',
  logoUrl: '',
  type: 'local',
  accountNumber: '',
  instructions: '',
  requireTrxId: true,
  redirectUrl: '',
  enabled: true,
};

const readFileAsDataUrl = (file: File | undefined, onLoaded: (dataUrl: string) => void) => {
  if (!file) return;
  if (!file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') onLoaded(reader.result);
  };
  reader.readAsDataURL(file);
};

const isValidHttpUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

const fieldLabel = 'block text-xs font-bold text-gray-700 mb-1.5';
const fieldInput =
  'w-full h-10 px-3 rounded-xl border border-gray-200 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111827]';

interface GatewayFormProps {
  initial: GatewayDraft;
  heading: string;
  submitLabel: string;
  onSubmit: (value: GatewayDraft) => void;
  onCancel: () => void;
}

const GatewayForm: React.FC<GatewayFormProps> = ({ initial, heading, submitLabel, onSubmit, onCancel }) => {
  const [draft, setDraft] = useState<GatewayDraft>(initial);
  const [error, setError] = useState<string | null>(null);
  const isLocal = draft.type === 'local';

  const update = <K extends keyof GatewayDraft>(key: K, value: GatewayDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const handleTypeChange = (type: PaymentGatewayType) => {
    setDraft((prev) => ({
      ...prev,
      type,
      // Local methods use TrxID by default; international methods never do.
      requireTrxId: type === 'local',
    }));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = draft.title.trim();
    if (!title) {
      setError('Enter a payment title, for example Cash on Delivery or PayPal.');
      return;
    }
    if (isLocal && !draft.accountNumber.trim()) {
      setError('Local methods need a wallet or account number the customer sends money to.');
      return;
    }
    if (!isLocal && !isValidHttpUrl(draft.redirectUrl.trim())) {
      setError('International methods need a valid redirect link starting with https://.');
      return;
    }
    setError(null);
    onSubmit({
      ...draft,
      title,
      accountNumber: draft.accountNumber.trim(),
      instructions: draft.instructions.trim(),
      logoUrl: draft.logoUrl.trim(),
      redirectUrl: isLocal ? '' : draft.redirectUrl.trim(),
      requireTrxId: isLocal ? draft.requireTrxId : false,
    });
  };

  const logoIsDataUrl = draft.logoUrl.startsWith('data:');

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 space-y-5 shadow-2xs"
    >
      <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
        <h3 className="text-sm font-extrabold text-[#111111]">{heading}</h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close form"
          className="p-1.5 rounded-lg text-gray-400 hover:text-[#111111] hover:bg-gray-100 cursor-pointer"
        >
          <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Title */}
        <div>
          <label className={fieldLabel} htmlFor="gw-title">
            Payment Title <span className="text-[#E11D48]">*</span>
          </label>
          <input
            id="gw-title"
            type="text"
            value={draft.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="e.g., Cash on Delivery, bKash, PayPal"
            className={fieldInput}
          />
        </div>

        {/* Type */}
        <div>
          <span className={fieldLabel}>Payment Type</span>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment type">
            {(
              [
                { value: 'local', label: 'Local / Manual', hint: 'COD or TrxID' },
                { value: 'international', label: 'International', hint: 'PayPal, Wise, Card' },
              ] as const
            ).map((opt) => {
              const selected = draft.type === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleTypeChange(opt.value)}
                  className={`rounded-xl border px-3 py-2.5 text-left cursor-pointer transition-colors ${
                    selected
                      ? 'border-[#111827] bg-[#111827] text-white'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-[#111827]'
                  }`}
                >
                  <span className="block text-xs font-extrabold">{opt.label}</span>
                  <span className={`block text-[10px] ${selected ? 'text-gray-300' : 'text-gray-500'}`}>
                    {opt.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Logo: upload with live preview, or image URL */}
        <div className="md:col-span-2 space-y-2">
          <span className={fieldLabel}>Payment Logo</span>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="min-w-[160px] max-w-[240px] h-28 rounded-xl border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0 px-2">
              {draft.logoUrl ? (
                <img
                  src={draft.logoUrl}
                  alt="Logo preview"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                  className="h-20 max-w-[220px] w-auto object-contain"
                />
              ) : (
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">No logo</span>
              )}
            </div>
            <div className="flex-1 flex flex-col sm:flex-row gap-2 min-w-0">
              <input
                type="url"
                value={logoIsDataUrl ? '' : draft.logoUrl}
                onChange={(e) => update('logoUrl', e.target.value)}
                placeholder={logoIsDataUrl ? 'Uploaded image in use (paste a URL to replace)' : 'https://example.com/logo.png'}
                aria-label="Logo image URL"
                className={`${fieldInput} flex-1 min-w-0`}
              />
              <label className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-dashed border-gray-300 hover:border-[#E11D48] bg-white text-xs font-bold text-gray-700 hover:text-[#E11D48] cursor-pointer shrink-0">
                <i className="fa-solid fa-cloud-arrow-up text-xs" aria-hidden="true" />
                <span>Upload Image</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    readFileAsDataUrl(e.target.files?.[0], (url) => update('logoUrl', url));
                    e.target.value = '';
                  }}
                />
              </label>
              {draft.logoUrl && (
                <button
                  type="button"
                  onClick={() => update('logoUrl', '')}
                  className="h-10 px-3 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-600 hover:text-[#E11D48] cursor-pointer shrink-0"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
          <p className="text-[11px] text-gray-500">
            Shown on the right of the checkout row. Upload a PNG, SVG, or JPG, or paste a direct image link.
          </p>
        </div>

        {isLocal ? (
          <>
            <div>
              <label className={fieldLabel} htmlFor="gw-account">
                Wallet / Account Number <span className="text-[#E11D48]">*</span>
              </label>
              <input
                id="gw-account"
                type="text"
                value={draft.accountNumber}
                onChange={(e) => update('accountNumber', e.target.value)}
                placeholder="01711-000000"
                className={`${fieldInput} font-mono-num`}
              />
            </div>
            <div className="flex flex-col justify-end">
              <label className="inline-flex items-center gap-2.5 text-xs font-bold text-gray-700 cursor-pointer h-10">
                <input
                  type="checkbox"
                  checked={draft.requireTrxId}
                  onChange={(e) => update('requireTrxId', e.target.checked)}
                  className="w-4 h-4 accent-[#E11D48]"
                />
                Require Sender Number &amp; Transaction ID (TrxID)
              </label>
            </div>
            <div className="md:col-span-2">
              <label className={fieldLabel} htmlFor="gw-instructions">
                Instructions for Customer
              </label>
              <textarea
                id="gw-instructions"
                rows={3}
                value={draft.instructions}
                onChange={(e) => update('instructions', e.target.value)}
                placeholder="e.g., Open the app, choose Send Money, enter the number above, and send the exact amount."
                className="w-full p-3 rounded-xl border border-gray-200 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111827]"
              />
            </div>
          </>
        ) : (
          <>
            <div className="md:col-span-2">
              <label className={fieldLabel} htmlFor="gw-redirect">
                Redirect Link URL <span className="text-[#E11D48]">*</span>
              </label>
              <input
                id="gw-redirect"
                type="url"
                value={draft.redirectUrl}
                onChange={(e) => update('redirectUrl', e.target.value)}
                placeholder="https://paypal.me/yourstore"
                className={`${fieldInput} font-mono-num`}
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Customers are sent here after the order is saved as Awaiting Payment.
              </p>
            </div>
            <div className="md:col-span-2">
              <label className={fieldLabel} htmlFor="gw-intl-account">
                Account Email / Contact (optional)
              </label>
              <input
                id="gw-intl-account"
                type="text"
                value={draft.accountNumber}
                onChange={(e) => update('accountNumber', e.target.value)}
                placeholder="payments@yourstore.com"
                className={`${fieldInput} font-mono-num`}
              />
            </div>
            <div className="md:col-span-2">
              <label className={fieldLabel} htmlFor="gw-intl-instructions">
                Instructions for Customer
              </label>
              <textarea
                id="gw-intl-instructions"
                rows={3}
                value={draft.instructions}
                onChange={(e) => update('instructions', e.target.value)}
                placeholder="e.g., Enter the PayPal email and phone you use, then complete payment on PayPal."
                className="w-full p-3 rounded-xl border border-gray-200 bg-white text-xs text-[#111111] focus:outline-none focus:border-[#111827]"
              />
            </div>
          </>
        )}
      </div>

      {error && <p className="text-xs font-semibold text-[#E11D48]">{error}</p>}

      <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-gray-100">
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
          {submitLabel}
        </button>
      </div>
    </form>
  );
};

export const AdminPaymentGatewaysPanel: React.FC = () => {
  const {
    settings,
    addPaymentGateway,
    updatePaymentGateway,
    deletePaymentGateway,
    togglePaymentGateway,
    movePaymentGateway,
  } = useStore();
  const gateways = settings.paymentGateways;
  const enabledCount = gateways.filter((g) => g.enabled).length;

  // 'closed' | 'add' | <gateway id> for editing
  const [mode, setMode] = useState<'closed' | 'add' | string>('closed');
  const editing = mode !== 'closed' && mode !== 'add' ? gateways.find((g) => g.id === mode) : undefined;
  const formOpen = mode === 'add' || editing !== undefined;

  const openAdd = () => setMode('add');
  const closeForm = () => setMode('closed');

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold text-[#111111] tracking-tight">
              Payment Gateways &amp; Checkout Methods
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              {gateways.length} method{gateways.length === 1 ? '' : 's'} configured · {enabledCount} active at checkout.
              Changes save to your database and appear on the checkout page immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            disabled={mode === 'add'}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer shrink-0"
          >
            <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
            <span>Add New Payment Method</span>
          </button>
        </div>
      </section>

      {mode === 'add' && (
        <GatewayForm
          initial={EMPTY_DRAFT}
          heading="New payment method"
          submitLabel="Add Payment Method"
          onCancel={closeForm}
          onSubmit={(value) => {
            addPaymentGateway(value);
            closeForm();
          }}
        />
      )}

      {editing && (
        <GatewayForm
          key={editing.id}
          initial={{
            title: editing.title,
            logoUrl: editing.logoUrl,
            type: editing.type,
            accountNumber: editing.accountNumber,
            instructions: editing.instructions,
            requireTrxId: editing.requireTrxId,
            redirectUrl: editing.redirectUrl,
            enabled: editing.enabled,
          }}
          heading={`Edit "${editing.title}"`}
          submitLabel="Save Changes"
          onCancel={closeForm}
          onSubmit={(value) => {
            updatePaymentGateway({ ...value, id: editing.id });
            closeForm();
          }}
        />
      )}

      {/* Method list */}
      <section className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
        {gateways.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <p className="text-sm font-extrabold text-[#111111]">No payment methods yet</p>
            <p className="text-xs text-gray-500">
              Checkout shows no payment options until you add at least one method.
            </p>
            {!formOpen && (
              <button
                type="button"
                onClick={openAdd}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-extrabold cursor-pointer"
              >
                <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
                <span>Add New Payment Method</span>
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {gateways.map((g, index) => (
              <li
                key={g.id}
                className={`px-4 sm:px-5 py-4 flex flex-wrap items-center gap-3 sm:gap-4 ${
                  g.enabled ? '' : 'bg-gray-50/70'
                }`}
              >
                {/* Reorder */}
                <div className="flex flex-col shrink-0">
                  <button
                    type="button"
                    onClick={() => movePaymentGateway(g.id, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${g.title} up`}
                    className="h-6 w-8 rounded-t-md border border-gray-200 bg-white text-gray-600 hover:text-[#E11D48] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <i className="fa-solid fa-chevron-up text-[10px]" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => movePaymentGateway(g.id, 1)}
                    disabled={index === gateways.length - 1}
                    aria-label={`Move ${g.title} down`}
                    className="h-6 w-8 rounded-b-md border border-t-0 border-gray-200 bg-white text-gray-600 hover:text-[#E11D48] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <i className="fa-solid fa-chevron-down text-[10px]" aria-hidden="true" />
                  </button>
                </div>

                <span className="text-[11px] font-extrabold tabular-nums text-gray-400 w-5 shrink-0">
                  {index + 1}
                </span>

                {/* Logo */}
                <div className="min-w-[120px] max-w-[240px] h-24 rounded-xl border border-gray-200 bg-white flex items-center justify-center overflow-hidden shrink-0 px-2">
                  {g.logoUrl ? (
                    <img
                      src={g.logoUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={handleImageFallbackError}
                      className="h-20 max-w-[220px] w-auto object-contain"
                    />
                  ) : (
                    <i
                      className={`fa-solid ${g.type === 'international' ? 'fa-globe' : 'fa-money-bill-wave'} text-gray-400`}
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-[200px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-extrabold text-[#111111]">{g.title}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                        g.type === 'international' ? 'bg-sky-50 text-sky-700' : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {g.type === 'international' ? 'International' : 'Local'}
                    </span>
                    {!g.enabled && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-gray-200 text-gray-600">
                        Inactive
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-0.5 break-all">
                    {g.type === 'international'
                      ? `Redirects to: ${g.redirectUrl || '(no link set)'}`
                      : `${g.accountNumber || '(no number set)'}${g.requireTrxId ? ' · asks sender no. + TrxID' : ' · pay on delivery'}`}
                  </p>
                </div>

                {/* Active toggle */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-bold text-gray-500 hidden sm:inline">
                    {g.enabled ? 'Active' : 'Inactive'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={g.enabled}
                    aria-label={`${g.enabled ? 'Deactivate' : 'Activate'} ${g.title}`}
                    onClick={() => togglePaymentGateway(g.id)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                      g.enabled ? 'bg-emerald-500' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        g.enabled ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {/* Edit / Delete */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMode(g.id)}
                    className="h-8 px-3 rounded-lg border border-gray-200 bg-white hover:border-[#111827] text-[11px] font-bold text-gray-700 cursor-pointer"
                  >
                    <i className="fa-solid fa-pen text-[10px] mr-1" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete "${g.title}"? Past orders keep their saved details.`)) {
                        deletePaymentGateway(g.id);
                        if (mode === g.id) setMode('closed');
                      }
                    }}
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
      </section>
    </div>
  );
};
