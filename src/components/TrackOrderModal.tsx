import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../data/catalog';
import { OrderConfirmation, OrderStatus } from '../types/store';

interface TrackOrderModalProps {
  isOpen: boolean;
  orders: OrderConfirmation[];
  onClose: () => void;
}

const STATUS_STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Shipped', 'Delivered'];

const STATUS_BADGE: Record<OrderStatus, { bg: string; text: string; iconClass: string }> = {
  Pending: { bg: 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-900', text: 'text-amber-700 dark:text-amber-400', iconClass: 'fa-solid fa-clock' },
  'Awaiting Payment': { bg: 'bg-orange-50 dark:bg-orange-950/60 border-orange-200 dark:border-orange-900', text: 'text-orange-700 dark:text-orange-400', iconClass: 'fa-solid fa-hourglass-half' },
  Confirmed: { bg: 'bg-sky-50 dark:bg-sky-950/60 border-sky-200 dark:border-sky-900', text: 'text-sky-700 dark:text-sky-400', iconClass: 'fa-solid fa-circle-check' },
  Shipped: { bg: 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-900', text: 'text-indigo-700 dark:text-indigo-400', iconClass: 'fa-solid fa-truck-fast' },
  Delivered: { bg: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900', text: 'text-emerald-700 dark:text-emerald-400', iconClass: 'fa-solid fa-box' },
  Cancelled: { bg: 'bg-[#FCE7F3] dark:bg-[#EC4899]/20 border-[#F9A8D4] dark:border-[#EC4899]/40', text: 'text-[#9D174D] dark:text-[#F9A8D4]', iconClass: 'fa-solid fa-ban' },
};

export const TrackOrderModal: React.FC<TrackOrderModalProps> = ({
  isOpen,
  orders,
  onClose,
}) => {
  const { settings, trackOrdersByQuery } = useStore();
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [remoteOrders, setRemoteOrders] = useState<OrderConfirmation[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const localMatchedOrders = useMemo(() => {
    const clean = submittedQuery.trim().replace(/^#/, '').toLowerCase();
    if (!clean) return [];
    return orders.filter(
      (o) =>
        o.orderId.toLowerCase() === clean ||
        o.orderId.toLowerCase().includes(clean) ||
        o.phone.toLowerCase().includes(clean)
    );
  }, [orders, submittedQuery]);

  const matchedOrders = remoteOrders ?? localMatchedOrders;

  useEffect(() => {
    if (!isOpen) return;
    const clean = submittedQuery.trim();
    if (!clean) {
      setRemoteOrders(null);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = window.setTimeout(() => {
      void trackOrdersByQuery(clean)
        .then((found) => {
          if (!cancelled) {
            setRemoteOrders(found);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setIsSearching(false);
          }
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, submittedQuery, trackOrdersByQuery]);

  if (!isOpen) return null;

  const runSearch = async (value: string) => {
    setQuery(value);
    setSubmittedQuery(value);
    const clean = value.trim();
    if (!clean) {
      setRemoteOrders(null);
      return;
    }
    setIsSearching(true);
    try {
      const found = await trackOrdersByQuery(clean);
      setRemoteOrders(found);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Track Order"
        className="relative z-10 w-full max-w-2xl bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_20px_50px_rgba(0,0,0,0.22)] overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between bg-white dark:bg-[#141417]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#FCE7F3] dark:bg-[#EC4899]/15 text-[#9D174D] dark:text-[#F43F5E] flex items-center justify-center">
              <i className="fa-solid fa-truck-fast text-base" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#111111] dark:text-white">Track Your Order</h2>
              <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                Enter your {settings.storeName} Order ID or Phone Number
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Track Order"
            className="p-1.5 rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#09090B] cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 no-scrollbar">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <i className="fa-solid fa-magnifying-glass text-sm text-[#52525B] dark:text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSubmittedQuery(e.target.value);
                }}
                placeholder="Order ID (e.g. AM-849201) or Phone (01XXXXXXXXX)"
                className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] text-[#111111] dark:text-white placeholder:text-[#52525B]/60 dark:placeholder:text-[#A1A1AA]/60 text-sm font-mono-num focus:outline-none focus:border-[#0D0D0D] dark:focus:border-[#F43F5E]"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="min-h-[44px] px-5 rounded-lg bg-[#0D0D0D] hover:bg-[#9D174D] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#F43F5E] dark:hover:text-white disabled:opacity-60 text-white text-xs font-extrabold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-2"
            >
              {isSearching && (
                <i className="fa-solid fa-spinner fa-spin text-xs" aria-hidden="true" />
              )}
              <span>{isSearching ? 'Searching...' : 'Check Status'}</span>
            </button>
          </form>

          {/* Quick-pick recent orders if placed in session */}
          {orders.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-[#52525B] dark:text-[#A1A1AA] font-semibold">Recent Orders:</span>
              {orders.slice(0, 4).map((ord) => (
                <button
                  key={ord.orderId}
                  type="button"
                  onClick={() => {
                    void runSearch(ord.orderId);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF8F9] dark:bg-[#09090B] hover:bg-[#FCE7F3] dark:hover:bg-[#EC4899]/15 border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#BE185D]/40 font-mono-num font-bold text-[#111111] dark:text-white hover:text-[#9D174D] dark:hover:text-[#F43F5E] transition-colors cursor-pointer"
                >
                  #{ord.orderId}
                </button>
              ))}
            </div>
          )}

          {/* Results */}
          {submittedQuery.trim() === '' ? (
            <div className="rounded-lg bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] p-6 text-center space-y-1.5">
              <p className="text-xs font-bold text-[#111111] dark:text-white">
                Real-time Bangladesh Order Tracking
              </p>
              <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                {orders.length > 0
                  ? 'Enter your Order ID or 11-digit mobile number above, or tap a recent order ID.'
                  : 'Place an order at checkout to generate an Order ID and track live status updates here.'}
              </p>
            </div>
          ) : isSearching && matchedOrders.length === 0 ? (
            <div className="rounded-lg bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] p-6 text-center space-y-2">
              <i className="fa-solid fa-spinner fa-spin text-lg text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
              <p className="text-xs font-bold text-[#111111] dark:text-white">
                Checking order status...
              </p>
            </div>
          ) : matchedOrders.length === 0 ? (
            <div className="rounded-lg border border-[#F9A8D4] dark:border-[#EC4899]/40 bg-[#FCE7F3]/50 dark:bg-[#EC4899]/10 p-6 text-center space-y-1">
              <p className="text-sm font-bold text-[#9D174D] dark:text-[#F43F5E]">No matching order found</p>
              <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                Double-check your Order ID (e.g., AM-123456) or 11-digit phone number.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {matchedOrders.map((order) => {
                const badge = STATUS_BADGE[order.status];
                const currentStepIndex = STATUS_STEPS.indexOf(order.status);

                return (
                  <div
                    key={order.orderId}
                    className="rounded-lg border border-[#E4E4E7] dark:border-[#27272A] p-5 space-y-4 bg-white dark:bg-[#09090B]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E4E7] dark:border-[#27272A]">
                      <div>
                        <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">Order ID</p>
                        <p className="text-base font-extrabold font-mono-num text-[#111111] dark:text-white">
                          #{order.orderId}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded border text-xs font-extrabold uppercase tracking-wider ${badge.bg} ${badge.text}`}
                        >
                          <i className={`${badge.iconClass} text-xs`} aria-hidden="true" />
                          <span>{order.status}</span>
                        </span>
                        <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-1">{order.createdAt}</p>
                      </div>
                    </div>

                    {/* 4-Step Progress Bar or Cancelled Notice */}
                    {order.status === 'Cancelled' ? (
                      <div className="rounded-lg bg-[#FCE7F3] dark:bg-[#EC4899]/15 border border-[#F9A8D4] dark:border-[#EC4899]/40 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#9D174D] dark:text-[#F9A8D4]">
                        <i className="fa-solid fa-circle-xmark text-sm text-[#BE185D] dark:text-[#F43F5E]" aria-hidden="true" />
                        <span>This order has been cancelled. Contact {settings.helplineNumber} for assistance.</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-2 pt-1">
                        {STATUS_STEPS.map((step, idx) => {
                          const reached = idx <= currentStepIndex;
                          return (
                            <div key={step} className="space-y-1.5">
                              <div
                                className={`h-1.5 rounded-full transition-colors ${
                                  reached ? 'bg-[#BE185D] dark:bg-[#F43F5E]' : 'bg-[#E4E4E7] dark:bg-[#27272A]'
                                }`}
                              />
                              <p
                                className={`text-[11px] font-bold text-center ${
                                  reached ? 'text-[#111111] dark:text-white' : 'text-[#52525B] dark:text-[#A1A1AA]'
                                }`}
                              >
                                {step}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Customer & Payment Details */}
                    <div className="rounded-lg bg-[#FAF8F9] dark:bg-[#141417] border border-[#E4E4E7] dark:border-[#27272A] p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-[#52525B] dark:text-[#A1A1AA]">Customer &amp; Phone</p>
                        <p className="font-bold text-[#111111] dark:text-white">
                          {order.customerName} · <span className="font-mono-num">{order.phone}</span>
                        </p>
                      </div>
                      <div>
                        <p className="text-[#52525B] dark:text-[#A1A1AA]">Payment &amp; Total</p>
                        <p className="font-bold text-[#111111] dark:text-white tabular-nums">
                          {order.paymentMethodTitle || 'Cash on Delivery'}
                          {order.bkashTrxId ? ` (TrxID ${order.bkashTrxId})` : ''}
                          {order.paymentEmail ? ` (${order.paymentEmail})` : ''} ·{' '}
                          <span className="text-[#BE185D] dark:text-[#F43F5E]">{formatBDT(order.total)}</span>
                        </p>
                      </div>
                      <div className="sm:col-span-2 flex items-start gap-1.5">
                        <i className="fa-solid fa-location-dot text-xs text-[#BE185D] dark:text-[#F43F5E] shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="text-[#52525B] dark:text-[#A1A1AA] font-medium">
                          {order.address}, {order.district} (
                          {order.deliveryZone === 'inside-dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'} ·{' '}
                          {order.deliveryCharge === 0 ? 'FREE' : formatBDT(order.deliveryCharge)})
                        </span>
                      </div>
                    </div>

                    {/* Items */}
                    <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A] text-xs">
                      {order.items.map((item) => (
                        <div
                          key={`${item.product.id}-${item.selectedVariant || 'def'}`}
                          className="py-1.5 flex items-center justify-between gap-2"
                        >
                          <span className="text-[#52525B] dark:text-[#A1A1AA] font-medium">
                            {item.product.name} × {item.quantity}
                          </span>
                          <span className="font-bold text-[#111111] dark:text-white tabular-nums">
                            {formatBDT(item.product.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
