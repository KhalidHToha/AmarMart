import React, { useState } from 'react';
import { formatBDT } from '../data/catalog';

interface EmiCalculatorModalProps {
  isOpen: boolean;
  productName: string;
  variantLabel: string;
  price: number;
  onClose: () => void;
}

const TENURES = [3, 6, 9, 12] as const;

const BD_BANKS = [
  {
    id: 'city',
    name: 'City Bank',
    cards: 'AMEX & Visa Credit Cards',
    badgeBg: 'bg-[#FCE7F3] dark:bg-[#EC4899]/20 text-[#9D174D] dark:text-[#F9A8D4]',
    minAmount: 5000,
    rate: 0,
  },
  {
    id: 'brac',
    name: 'BRAC Bank',
    cards: 'Visa & Mastercard Credit',
    badgeBg: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400',
    minAmount: 5000,
    rate: 0,
  },
  {
    id: 'ebl',
    name: 'Eastern Bank (EBL)',
    cards: 'Visa, Mastercard & Diners',
    badgeBg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400',
    minAmount: 5000,
    rate: 0,
  },
  {
    id: 'dbbl',
    name: 'Dutch-Bangla Bank (DBBL)',
    cards: 'NexusPay, Visa & Mastercard',
    badgeBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400',
    minAmount: 5000,
    rate: 0,
  },
];

export const EmiCalculatorModal: React.FC<EmiCalculatorModalProps> = ({
  isOpen,
  productName,
  variantLabel,
  price,
  onClose,
}) => {
  const [selectedTenure, setSelectedTenure] = useState<number>(6);

  if (!isOpen) return null;

  const isEligible = price >= 5000;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="0% EMI Calculator"
        className="relative z-10 w-full max-w-2xl bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_20px_50px_rgba(0,0,0,0.22)] overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between bg-white dark:bg-[#141417]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#FCE7F3] dark:bg-[#EC4899]/15 text-[#9D174D] dark:text-[#F43F5E] flex items-center justify-center">
              <i className="fa-solid fa-calculator text-base" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#111111] dark:text-white">
                0% EMI Plans &amp; Bank Calculator
              </h3>
              <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] truncate max-w-[340px]">
                {productName} · {variantLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close EMI Plans"
            className="p-1.5 rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#09090B] cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 no-scrollbar">
          {/* Amount & Tenure Selector */}
          <div className="rounded-lg bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                Product Price
              </p>
              <p className="text-2xl font-extrabold text-[#111111] dark:text-[#F43F5E] tabular-nums">
                {formatBDT(price)}
              </p>
              <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                0% Interest · Instant Credit Card Approval
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[#52525B] dark:text-[#A1A1AA]">Highlight Tenure:</p>
              <div className="flex items-center gap-1.5">
                {TENURES.map((months) => (
                  <button
                    key={months}
                    type="button"
                    onClick={() => setSelectedTenure(months)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer tabular-nums ${
                      selectedTenure === months
                        ? 'bg-[#0D0D0D] dark:bg-[#F43F5E] text-white'
                        : 'bg-white dark:bg-[#141417] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#A1A1AA] hover:border-[#0D0D0D] dark:hover:border-white'
                    }`}
                  >
                    {months}M
                  </button>
                ))}
              </div>
            </div>
          </div>

          {!isEligible && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-800 dark:text-amber-300 font-medium">
              Note: Standard 0% bank EMI applies on total cart orders of <strong>৳5,000+</strong>. Below shows estimated monthly breakdown if combined in cart.
            </div>
          )}

          {/* Installments Table */}
          <div className="rounded-lg border border-[#E4E4E7] dark:border-[#27272A] overflow-hidden">
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0D0D0D] dark:bg-[#09090B] text-white text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Bank</th>
                    {TENURES.map((m) => (
                      <th
                        key={m}
                        className={`py-3 px-3 text-right tabular-nums ${
                          selectedTenure === m ? 'bg-[#BE185D] dark:bg-[#F43F5E]' : ''
                        }`}
                      >
                        {m} Months
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7] dark:divide-[#27272A] text-xs">
                  {BD_BANKS.map((bank) => (
                    <tr key={bank.id} className="hover:bg-[#FAF8F9] dark:hover:bg-[#09090B]/60">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${bank.badgeBg}`}
                          >
                            <i className="fa-solid fa-building-columns text-sm" aria-hidden="true" />
                          </div>
                          <div>
                            <p className="font-extrabold text-[#111111] dark:text-white">{bank.name}</p>
                            <p className="text-[10px] text-[#52525B] dark:text-[#A1A1AA]">{bank.cards}</p>
                          </div>
                        </div>
                      </td>
                      {TENURES.map((months) => {
                        const monthly = Math.ceil(price / months);
                        const isHighlighted = selectedTenure === months;
                        return (
                          <td
                            key={months}
                            className={`py-3.5 px-3 text-right tabular-nums ${
                              isHighlighted
                                ? 'bg-[#FCE7F3]/60 dark:bg-[#EC4899]/10 font-extrabold text-[#9D174D] dark:text-[#F43F5E]'
                                : 'font-bold text-[#111111] dark:text-white'
                            }`}
                          >
                            <div>{formatBDT(monthly)}/mo</div>
                            <div className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">0% fee</div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary Footer Note */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <i className="fa-solid fa-circle-check text-sm text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>
                Selected {selectedTenure}-month plan:{' '}
                <strong className="text-[#111111] dark:text-white tabular-nums">
                  {formatBDT(Math.ceil(price / selectedTenure))}/month
                </strong>{' '}
                (Total {formatBDT(price)})
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-5 py-2 rounded-lg bg-[#0D0D0D] hover:bg-[#9D174D] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#F43F5E] dark:hover:text-white text-white text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer"
            >
              <i className="fa-solid fa-credit-card text-xs" aria-hidden="true" />
              <span>Done</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
