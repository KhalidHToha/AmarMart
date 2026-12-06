import React, { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../data/catalog';
import {
  CartItem,
  DeliveryZone,
  OrderConfirmation,
  PaymentGateway,
} from '../types/store';
import { handleImageFallbackError, ProductVisual } from './ProductVisual';

interface CheckoutPageProps {
  items: CartItem[];
  onUpdateQty: (productId: string, variant: string | undefined, delta: number) => void;
  onRemoveItem: (productId: string, variant: string | undefined) => void;
  onBackToStore: () => void;
  onOrderComplete: (confirmation: OrderConfirmation) => void;
}

const BD_DISTRICTS = [
  'Dhaka',
  'Chattogram',
  'Gazipur',
  'Narayanganj',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Cumilla',
  'Bogura',
  'Rangpur',
  'Barishal',
  'Mymensingh',
  "Cox's Bazar",
];

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  items,
  onUpdateQty,
  onRemoveItem,
  onBackToStore,
  onOrderComplete,
}) => {
  const { settings, customer } = useStore();
  const enabledGateways = useMemo(() => settings.paymentGateways.filter((g) => g.enabled), [settings.paymentGateways]);

  // Logged-in customers start with their saved details. The fields stay editable, and the
  // values are read once at mount, so a profile edit elsewhere never overwrites this checkout.
  const [customerName, setCustomerName] = useState(() => customer?.name ?? '');
  const [phone, setPhone] = useState(() => customer?.phone ?? '');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>('inside-dhaka');
  const [district, setDistrict] = useState(() => customer?.district || 'Dhaka');
  const [address, setAddress] = useState(() => customer?.address ?? '');
  // Accordion: id of the open payment method (null = all collapsed).
  const [openGatewayId, setOpenGatewayId] = useState<string | null>(
    () => enabledGateways[0]?.id ?? null
  );
  const [selectedGatewayId, setSelectedGatewayId] = useState<string | null>(
    () => enabledGateways[0]?.id ?? null
  );
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [paymentEmail, setPaymentEmail] = useState('');
  const [paymentPhone, setPaymentPhone] = useState('');
  const [copiedGatewayId, setCopiedGatewayId] = useState<string | null>(null);
  const selectedGateway: PaymentGateway | undefined = enabledGateways.find(
    (g) => g.id === selectedGatewayId
  );
  // Set after the payment link has been opened in a new tab. Gates the Confirm Order step.
  const [paymentWindowOpened, setPaymentWindowOpened] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<'AMAR10' | 'WELCOME100' | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmedOrder, setConfirmedOrder] = useState<OrderConfirmation | null>(null);

  const subtotal = items.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const isFreeDelivery = subtotal >= 2500;
  const baseDeliveryFee =
    deliveryZone === 'inside-dhaka' ? settings.insideDhakaFee : settings.outsideDhakaFee;
  const deliveryCharge = items.length > 0 ? (isFreeDelivery ? 0 : baseDeliveryFee) : 0;

  const promoDiscount =
    appliedCoupon === 'AMAR10'
      ? Math.round(subtotal * 0.1)
      : appliedCoupon === 'WELCOME100'
      ? Math.min(100, subtotal)
      : 0;

  const grandTotal = Math.max(0, subtotal + deliveryCharge - promoDiscount);

  const handleZoneChange = (zone: DeliveryZone) => {
    setDeliveryZone(zone);
    if (zone === 'inside-dhaka') {
      setDistrict('Dhaka');
    } else if (district === 'Dhaka') {
      setDistrict('Chattogram');
    }
  };

  const applyCouponCode = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (code === 'AMAR10') {
      setPromoCode('AMAR10');
      setAppliedCoupon('AMAR10');
      setPromoFeedback(`AMAR10 applied — 10% discount (${formatBDT(Math.round(subtotal * 0.1))} off)!`);
    } else if (code === 'WELCOME100') {
      setPromoCode('WELCOME100');
      setAppliedCoupon('WELCOME100');
      setPromoFeedback('WELCOME100 applied — flat ৳100 discount added!');
    } else {
      setAppliedCoupon(null);
      setPromoFeedback('Invalid code. Use AMAR10 (10% off) or WELCOME100 (৳100 off).');
    }
  };

  const handleApplyPromo = () => {
    applyCouponCode(promoCode);
  };

  const handleClearPromo = () => {
    setPromoCode('');
    setAppliedCoupon(null);
    setPromoFeedback(null);
  };

  /** Normalize admin-entered redirect links: add https:// when no protocol is present. */
  const normalizeRedirectUrl = (raw: string): string => {
    const cleaned = raw.trim();
    if (!cleaned) return '';
    return /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  };

  /**
   * Validates the shipping form and the selected payment method's fields.
   * Returns the error map; an empty object means the inputs are valid.
   * Shared by both steps of the international flow and the local flow.
   */
  const validateCheckout = (): Record<string, string> => {
    const nextErrors: Record<string, string> = {};

    // Blocked accounts are refused before any payment step, so no one pays for an order that
    // the store will not accept.
    if (customer?.isBlocked) {
      nextErrors.payment =
        'This account is suspended, so orders cannot be placed. Please contact the helpline.';
      return nextErrors;
    }

    if (!customerName.trim() || customerName.trim().length < 2) {
      nextErrors.customerName = 'Please enter your full name.';
    }

    const cleanedPhone = phone.replace(/[\s-]/g, '');
    if (!BD_PHONE_REGEX.test(cleanedPhone)) {
      nextErrors.phone = 'Enter a valid 11-digit Bangladeshi number (01xxxxxxxxx).';
    }

    if (!address.trim() || address.trim().length < 6) {
      nextErrors.address = 'Please enter your house, road, and area address.';
    }

    if (!selectedGateway) {
      nextErrors.payment = 'Choose a payment method.';
    } else if (selectedGateway.type === 'local' && selectedGateway.requireTrxId) {
      const cleanedSender = senderNumber.replace(/[\s-]/g, '');
      if (!BD_PHONE_REGEX.test(cleanedSender)) {
        nextErrors.senderNumber = `Enter the 11-digit ${selectedGateway.title} sender number (01xxxxxxxxx).`;
      }
      if (!trxId.trim() || trxId.trim().length < 6) {
        nextErrors.trxId = `Enter the valid ${selectedGateway.title} Transaction ID (TrxID).`;
      }
    } else if (selectedGateway.type === 'international') {
      if (!/^\S+@\S+\.\S+$/.test(paymentEmail.trim())) {
        nextErrors.paymentEmail = 'Enter the email linked to your PayPal account.';
      }
      const cleanedPaymentPhone = paymentPhone.replace(/[\s-]/g, '');
      if (cleanedPaymentPhone.length < 7) {
        nextErrors.paymentPhone = 'Enter a valid phone number with country code.';
      }
    }

    return nextErrors;
  };

  /** Builds and persists the order, clears the cart, and shows the receipt. */
  const saveOrder = () => {
    if (!selectedGateway) return;
    const isInternational = selectedGateway.type === 'international';
    const cleanedPhone = phone.replace(/[\s-]/g, '');
    const confirmation: OrderConfirmation = {
      orderId: `AM-${Math.floor(100000 + Math.random() * 900000)}`,
      customerName: customerName.trim(),
      phone: cleanedPhone,
      address: address.trim(),
      district,
      deliveryZone,
      deliveryCharge,
      paymentMethod: selectedGateway.id,
      paymentMethodTitle: selectedGateway.title,
      paymentGatewayType: selectedGateway.type,
      bkashNumber:
        selectedGateway.type === 'local' && selectedGateway.requireTrxId
          ? senderNumber.replace(/[\s-]/g, '')
          : undefined,
      bkashTrxId:
        selectedGateway.type === 'local' && selectedGateway.requireTrxId
          ? trxId.trim().toUpperCase()
          : undefined,
      paymentEmail: isInternational ? paymentEmail.trim() : undefined,
      paymentPhone: isInternational ? paymentPhone.trim() : undefined,
      items: [...items],
      subtotal,
      promoDiscount,
      total: grandTotal,
      status: isInternational ? 'Awaiting Payment' : 'Pending',
      createdAt: new Date().toLocaleString('en-BD', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      createdAtIso: new Date().toISOString(),
    };

    setConfirmedOrder(confirmation);
    onOrderComplete(confirmation);
  };

  /**
   * Step 1 (international only): validate, then open the provider in a NEW tab.
   * The order is NOT saved here; the checkout stays open so the customer can
   * return and press Confirm Order.
   */
  const handleOpenPaymentLink = () => {
    if (!selectedGateway || selectedGateway.type !== 'international') return;
    const nextErrors = validateCheckout();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const target = normalizeRedirectUrl(selectedGateway.redirectUrl);
    if (!target) return;
    window.open(target, '_blank', 'noopener,noreferrer');
    setPaymentWindowOpened(true);
  };

  /**
   * Step 2: validate again and save the order. For international methods this
   * is only reachable after the payment window was opened. Local methods save
   * directly.
   */
  const handleConfirmOrder = () => {
    const nextErrors = validateCheckout();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || items.length === 0 || !selectedGateway) return;
    saveOrder();
  };

  // Enter-key submits from any field route through the same flow as the buttons.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedGateway?.type === 'international') {
      if (paymentWindowOpened) handleConfirmOrder();
      else handleOpenPaymentLink();
      return;
    }
    handleConfirmOrder();
  };

  // Order Confirmation Screen
  if (confirmedOrder) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 md:py-12">
        <div className="bg-white dark:bg-[#141417] rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 p-6 sm:p-8 shadow-[0_16px_40px_rgba(0,0,0,0.08)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.3)] space-y-6">
          <div className="text-center space-y-2.5">
            <div className="w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <i className="fa-solid fa-circle-check text-2xl" aria-hidden="true" />
            </div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Order Confirmed
            </span>
            <h1 className="text-2xl font-extrabold text-[#111111] dark:text-white">
              Thank you, {confirmedOrder.customerName}!
            </h1>
            <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA]">
              Your order <strong className="text-[#111111] dark:text-white font-mono-num">#{confirmedOrder.orderId}</strong> has been received. We will call{' '}
              <strong className="font-mono-num text-[#111111] dark:text-white">{confirmedOrder.phone}</strong> shortly for verification.
            </p>
          </div>

          <div className="rounded-xl bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7]/70 dark:border-[#27272A]/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[#52525B] dark:text-[#A1A1AA]">Delivery Address</p>
              <p className="font-semibold text-[#111111] dark:text-white mt-0.5">
                {confirmedOrder.address}, {confirmedOrder.district}
              </p>
            </div>
            <div>
              <p className="text-[#52525B] dark:text-[#A1A1AA]">Delivery Zone</p>
              <p className="font-semibold text-[#111111] dark:text-white mt-0.5">
                {confirmedOrder.deliveryZone === 'inside-dhaka'
                  ? `Inside Dhaka (${formatBDT(confirmedOrder.deliveryCharge)} · 24h Express)`
                  : `Outside Dhaka (${formatBDT(confirmedOrder.deliveryCharge)} · 2–3 Days)`}
              </p>
            </div>
            <div>
              <p className="text-[#52525B] dark:text-[#A1A1AA]">Payment Method</p>
              <p className="font-semibold text-[#111111] dark:text-white mt-0.5">
                {confirmedOrder.paymentMethodTitle || 'Cash on Delivery (COD)'}
                {confirmedOrder.bkashTrxId ? ` (TrxID: ${confirmedOrder.bkashTrxId})` : ''}
              </p>
              {confirmedOrder.status === 'Awaiting Payment' && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1">
                  Awaiting payment. If you were not redirected, contact us on{' '}
                  {settings.helplineNumber}.
                </p>
              )}
            </div>
            <div>
              <p className="text-[#52525B] dark:text-[#A1A1AA]">Total Payable</p>
              <p className="text-base font-extrabold text-[#111111] dark:text-[#F43F5E] tabular-nums mt-0.5">
                {formatBDT(confirmedOrder.total)}
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A] border-t border-b border-[#E4E4E7] dark:border-[#27272A] py-2">
            {confirmedOrder.items.map((item) => (
              <div
                key={`${item.product.id}-${item.selectedVariant || 'def'}`}
                className="py-2 flex items-center justify-between text-xs"
              >
                <span className="font-semibold text-[#111111] dark:text-white">
                  {item.product.name} × {item.quantity}
                </span>
                <span className="font-bold text-[#111111] dark:text-white tabular-nums">
                  {formatBDT(item.product.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onBackToStore}
              className="px-6 py-3 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Continue Shopping on {settings.storeName}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 md:py-12">
      {/* Top Back Link */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-1.5 min-h-[42px] py-2 text-xs font-bold text-[#52525B] dark:text-[#A1A1AA] hover:text-[#BE185D] dark:hover:text-[#F43F5E] transition-colors cursor-pointer"
        >
          <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
          <span>Back to {settings.storeName} Store</span>
        </button>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <i className="fa-solid fa-shield-halved text-xs" aria-hidden="true" />
          <span>100% Secure Bangladeshi Checkout</span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white dark:bg-[#141417] rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 shadow-[0_16px_40px_rgba(0,0,0,0.08)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.3)] p-10 text-center space-y-4">
          <h1 className="text-xl font-extrabold tracking-tight text-[#111111] dark:text-white">Your checkout bag is empty</h1>
          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            Add at least one item to your bag before placing an order.
          </p>
          <button
            type="button"
            onClick={onBackToStore}
            className="min-h-[42px] px-5 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Customer Info, Delivery & Payment */}
          <div className="lg:col-span-7 space-y-5">
            {/* Step 1: Customer Information */}
            <div className="bg-white dark:bg-[#141417] rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 p-5 sm:p-6 space-y-4 shadow-[0_16px_40px_rgba(0,0,0,0.08)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.3)]">
              <div className="flex items-center gap-2 border-b border-[#E4E4E7] dark:border-[#27272A] pb-3">
                <span className="w-6 h-6 rounded-full bg-[#0D0D0D] dark:bg-[#F43F5E] text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h1 className="text-base font-extrabold tracking-tight text-[#111111] dark:text-white">
                  Shipping &amp; Contact Information
                </h1>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#111111] dark:text-white mb-1.5">
                    Full Name <span className="text-[#BE185D] dark:text-[#F43F5E]">*</span>
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g., Tanvir Ahmed"
                    className={`w-full h-12 sm:h-10 px-3.5 rounded-xl border text-base sm:text-sm text-[#111111] dark:text-white placeholder:text-[#52525B]/60 dark:placeholder:text-[#A1A1AA]/60 focus:outline-none ${
                      errors.customerName
                        ? 'border-[#BE185D] dark:border-[#F43F5E] bg-[#FCE7F3]/30 dark:bg-[#EC4899]/10'
                        : 'border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] focus:border-[#0D0D0D] dark:focus:border-[#F43F5E]'
                    }`}
                  />
                  {errors.customerName && (
                    <p className="text-[11px] font-semibold text-[#BE185D] dark:text-[#F43F5E] mt-1">
                      {errors.customerName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#111111] dark:text-white mb-1.5">
                    Bangladeshi Phone Number <span className="text-[#BE185D] dark:text-[#F43F5E]">*</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={11}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className={`w-full h-12 sm:h-10 px-3.5 rounded-xl border text-base sm:text-sm font-mono-num text-[#111111] dark:text-white placeholder:text-[#52525B]/60 dark:placeholder:text-[#A1A1AA]/60 focus:outline-none ${
                      errors.phone
                        ? 'border-[#BE185D] dark:border-[#F43F5E] bg-[#FCE7F3]/30 dark:bg-[#EC4899]/10'
                        : 'border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] focus:border-[#0D0D0D] dark:focus:border-[#F43F5E]'
                    }`}
                  />
                  {errors.phone ? (
                    <p className="text-[11px] font-semibold text-[#BE185D] dark:text-[#F43F5E] mt-1">{errors.phone}</p>
                  ) : (
                    <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-1">11 digits starting with 01</p>
                  )}
                </div>
              </div>

              {/* Delivery Charge Selector */}
              <div className="pt-1">
                <label className="block text-xs font-bold text-[#111111] dark:text-white mb-2">
                  Delivery Area &amp; Charge <span className="text-[#BE185D] dark:text-[#F43F5E]">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleZoneChange('inside-dhaka')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)] ${
                      deliveryZone === 'inside-dhaka'
                        ? 'border-[#BE185D] dark:border-[#F43F5E] bg-[#FCE7F3]/40 dark:bg-[#EC4899]/10 ring-1 ring-[#BE185D] dark:ring-[#F43F5E]'
                        : 'border-[#E4E4E7] dark:border-[#27272A] hover:border-[#0D0D0D] dark:hover:border-white'
                    }`}
                  >
                    <i
                      className={`fa-solid fa-truck-fast text-sm shrink-0 mt-0.5 ${
                        deliveryZone === 'inside-dhaka' ? 'text-[#BE185D] dark:text-[#F43F5E]' : 'text-[#52525B] dark:text-[#A1A1AA]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#111111] dark:text-white">Inside Dhaka</span>
                        <span className="text-xs font-extrabold text-[#BE185D] dark:text-[#F43F5E] tabular-nums">
                          {formatBDT(settings.insideDhakaFee)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                        24 hours express home delivery
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleZoneChange('outside-dhaka')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)] ${
                      deliveryZone === 'outside-dhaka'
                        ? 'border-[#BE185D] dark:border-[#F43F5E] bg-[#FCE7F3]/40 dark:bg-[#EC4899]/10 ring-1 ring-[#BE185D] dark:ring-[#F43F5E]'
                        : 'border-[#E4E4E7] dark:border-[#27272A] hover:border-[#0D0D0D] dark:hover:border-white'
                    }`}
                  >
                    <i
                      className={`fa-solid fa-location-dot text-sm shrink-0 mt-0.5 ${
                        deliveryZone === 'outside-dhaka' ? 'text-[#BE185D] dark:text-[#F43F5E]' : 'text-[#52525B] dark:text-[#A1A1AA]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#111111] dark:text-white">Outside Dhaka</span>
                        <span className="text-xs font-extrabold text-[#BE185D] dark:text-[#F43F5E] tabular-nums">
                          {formatBDT(settings.outsideDhakaFee)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                        2–3 days nationwide courier
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* District & Full Address */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#111111] dark:text-white mb-1.5">District</label>
                  <select
                    value={district}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDistrict(val);
                      setDeliveryZone(val === 'Dhaka' ? 'inside-dhaka' : 'outside-dhaka');
                    }}
                    className="w-full h-12 sm:h-10 px-3 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] text-base sm:text-sm bg-[#FAF8F9] dark:bg-[#09090B] text-[#111111] dark:text-white focus:outline-none focus:border-[#0D0D0D] dark:focus:border-[#F43F5E]"
                  >
                    {BD_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#111111] dark:text-white mb-1.5">
                    Full Delivery Address <span className="text-[#BE185D] dark:text-[#F43F5E]">*</span>
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House #12, Road #4, Dhanmondi / Area & Thana"
                    className={`w-full h-12 sm:h-10 px-3.5 rounded-xl border text-base sm:text-sm text-[#111111] dark:text-white placeholder:text-[#52525B]/60 dark:placeholder:text-[#A1A1AA]/60 focus:outline-none ${
                      errors.address
                        ? 'border-[#BE185D] dark:border-[#F43F5E] bg-[#FCE7F3]/30 dark:bg-[#EC4899]/10'
                        : 'border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] focus:border-[#0D0D0D] dark:focus:border-[#F43F5E]'
                    }`}
                  />
                  {errors.address && (
                    <p className="text-[11px] font-semibold text-[#BE185D] dark:text-[#F43F5E] mt-1">
                      {errors.address}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Step 2: Payment Method */}
            <div className="bg-white dark:bg-[#141417] rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 p-5 sm:p-6 space-y-4 shadow-[0_16px_40px_rgba(0,0,0,0.08)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.3)]">
              <div className="flex items-center gap-2 border-b border-[#E4E4E7] dark:border-[#27272A] pb-3">
                <span className="w-6 h-6 rounded-full bg-[#0D0D0D] dark:bg-[#F43F5E] text-white text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h2 className="text-base font-extrabold tracking-tight text-[#111111] dark:text-white">Payment Method</h2>
              </div>

              {enabledGateways.length === 0 && (
                <p className="text-xs text-[#BE185D] dark:text-[#F43F5E] font-semibold">
                  No payment methods are available right now. Please contact {settings.helplineNumber}.
                </p>
              )}

              {/* Macy's-style accordion: one bordered container; only the selected row
                  expands. Logo sits on the right of each header for a clean, high-trust look. */}
              <div className="border border-[#E4E4E7]/70 dark:border-[#27272A]/80 rounded-xl divide-y divide-[#E4E4E7]/70 dark:divide-[#27272A]/80 overflow-hidden bg-white dark:bg-[#09090B]" role="radiogroup" aria-label="Payment methods">
                {enabledGateways.map((gw) => {
                  const isSelected = selectedGatewayId === gw.id;
                  const isOpen = openGatewayId === gw.id;
                  const panelId = `payment-panel-${gw.id}`;
                  const isIntl = gw.type === 'international';
                  const redirectTarget = normalizeRedirectUrl(gw.redirectUrl);
                  return (
                    <div key={gw.id}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => {
                          setSelectedGatewayId(gw.id);
                          setPaymentWindowOpened(false);
                          setOpenGatewayId(isOpen ? null : gw.id);
                          setErrors((prev) => ({ ...prev, payment: '' }));
                        }}
                        className="w-full flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-4 text-left cursor-pointer bg-white dark:bg-[#09090B] hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        {/* Left: custom radio + title */}
                        <span
                          className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center transition-colors ${
                            isSelected ? 'border-[#18181B] dark:border-white' : 'border-zinc-400 dark:border-zinc-500'
                          }`}
                          aria-hidden="true"
                        >
                          {isSelected && <span className="w-2 h-2 rounded-full bg-[#18181B] dark:bg-white" />}
                        </span>
                        <span className="flex-1 min-w-0 text-sm font-semibold text-[#18181B] dark:text-zinc-100">
                          {gw.title}
                        </span>
                        {/* Right: payment logo, neatly contained */}
                        <span className="shrink-0 flex items-center justify-center ml-auto sm:ml-0 max-w-[240px]" aria-hidden="true">
                          {gw.logoUrl ? (
                            <img
                              src={gw.logoUrl}
                              alt=""
                              referrerPolicy="no-referrer"
                              onError={handleImageFallbackError}
                              className="h-20 sm:h-24 max-w-[240px] w-auto object-contain shrink-0"
                            />
                          ) : (
                            <i className={`fa-solid ${isIntl ? 'fa-globe' : 'fa-money-bill-wave'} text-base text-zinc-400 dark:text-zinc-500`} />
                          )}
                        </span>
                      </button>

                      {isOpen && (
                        <div
                          id={panelId}
                          className="bg-zinc-50 dark:bg-zinc-900/50 p-4 space-y-3"
                        >
                          {gw.instructions && (
                            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed whitespace-pre-line">
                              {gw.instructions}
                            </p>
                          )}

                          {/* Copyable account / wallet number for local methods */}
                          {!isIntl && gw.accountNumber && (
                            <div className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#141417] border border-[#E4E4E7]/70 dark:border-[#27272A]/80 px-3 py-2.5">
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                                  {isIntl ? 'Account' : 'Send to'}
                                </p>
                                <p className="text-sm font-extrabold font-mono-num text-[#18181B] dark:text-white truncate">
                                  {gw.accountNumber}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  void navigator.clipboard?.writeText(gw.accountNumber);
                                  setCopiedGatewayId(gw.id);
                                  window.setTimeout(() => setCopiedGatewayId(null), 1800);
                                }}
                                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
                              >
                                <i className={`fa-solid ${copiedGatewayId === gw.id ? 'fa-check' : 'fa-copy'} text-[10px]`} aria-hidden="true" />
                                {copiedGatewayId === gw.id ? 'Copied' : 'Copy'}
                              </button>
                            </div>
                          )}

                          {/* Local methods that require sender number + TrxID */}
                          {!isIntl && gw.requireTrxId && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] font-bold text-[#18181B] dark:text-zinc-100 mb-1">
                                  Sender Number <span className="text-[#E11D48]">*</span>
                                </label>
                                <input
                                  type="tel"
                                  inputMode="numeric"
                                  maxLength={11}
                                  value={senderNumber}
                                  onChange={(e) => setSenderNumber(e.target.value)}
                                  placeholder="01XXXXXXXXX"
                                  className={`w-full h-12 sm:h-10 px-3 rounded-xl border bg-white dark:bg-zinc-800/60 text-[#18181B] dark:text-white text-base sm:text-sm font-mono-num focus:outline-none ${
                                    errors.senderNumber
                                      ? 'border-[#E11D48]'
                                      : 'border-zinc-300 dark:border-zinc-600 focus:border-[#18181B] dark:focus:border-white'
                                  }`}
                                />
                                {errors.senderNumber && (
                                  <p className="text-[11px] font-semibold text-[#E11D48] mt-1">{errors.senderNumber}</p>
                                )}
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-[#18181B] dark:text-zinc-100 mb-1">
                                  Transaction ID (TrxID) <span className="text-[#E11D48]">*</span>
                                </label>
                                <input
                                  type="text"
                                  value={trxId}
                                  onChange={(e) => setTrxId(e.target.value)}
                                  placeholder="e.g., BKA8X92LMN"
                                  className={`w-full h-12 sm:h-10 px-3 rounded-xl border bg-white dark:bg-zinc-800/60 text-[#18181B] dark:text-white text-base sm:text-sm font-mono-num uppercase focus:outline-none ${
                                    errors.trxId
                                      ? 'border-[#E11D48]'
                                      : 'border-zinc-300 dark:border-zinc-600 focus:border-[#18181B] dark:focus:border-white'
                                  }`}
                                />
                                {errors.trxId && (
                                  <p className="text-[11px] font-semibold text-[#E11D48] mt-1">{errors.trxId}</p>
                                )}
                              </div>
                            </div>
                          )}

                          {/* International methods: provider email + phone, then redirect on submit */}
                          {isIntl && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] font-bold text-[#18181B] dark:text-zinc-100 mb-1">
                                  {gw.title.includes('PayPal') ? 'PayPal Email' : 'Account Email'} <span className="text-[#E11D48]">*</span>
                                </label>
                                <input
                                  type="email"
                                  value={paymentEmail}
                                  onChange={(e) => {
                                    setPaymentEmail(e.target.value);
                                    setPaymentWindowOpened(false);
                                  }}
                                  placeholder="you@example.com"
                                  className={`w-full h-12 sm:h-10 px-3 rounded-xl border bg-white dark:bg-zinc-800/60 text-[#18181B] dark:text-white text-base sm:text-sm focus:outline-none ${
                                    errors.paymentEmail
                                      ? 'border-[#E11D48]'
                                      : 'border-zinc-300 dark:border-zinc-600 focus:border-[#18181B] dark:focus:border-white'
                                  }`}
                                />
                                {errors.paymentEmail && (
                                  <p className="text-[11px] font-semibold text-[#E11D48] mt-1">{errors.paymentEmail}</p>
                                )}
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-[#18181B] dark:text-zinc-100 mb-1">
                                  Phone / WhatsApp Number <span className="text-[#E11D48]">*</span>
                                </label>
                                <input
                                  type="tel"
                                  value={paymentPhone}
                                  onChange={(e) => {
                                    setPaymentPhone(e.target.value);
                                    setPaymentWindowOpened(false);
                                  }}
                                  placeholder="+1 555 123 4567"
                                  className={`w-full h-12 sm:h-10 px-3 rounded-xl border bg-white dark:bg-zinc-800/60 text-[#18181B] dark:text-white text-base sm:text-sm font-mono-num focus:outline-none ${
                                    errors.paymentPhone
                                      ? 'border-[#E11D48]'
                                      : 'border-zinc-300 dark:border-zinc-600 focus:border-[#18181B] dark:focus:border-white'
                                  }`}
                                />
                                {errors.paymentPhone && (
                                  <p className="text-[11px] font-semibold text-[#E11D48] mt-1">{errors.paymentPhone}</p>
                                )}
                              </div>
                            </div>
                          )}

                          {/* International step 1: validates the fields and opens the payment link
                              in a new tab. The order is not saved until Confirm Order. */}
                          {isIntl && (
                            <button
                              type="button"
                              onClick={handleOpenPaymentLink}
                              disabled={!redirectTarget}
                              className="w-full min-h-[52px] px-4 py-3.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-extrabold uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] cursor-pointer"
                            >
                              <i className="fa-solid fa-arrow-up-right-from-square text-sm" aria-hidden="true" />
                              <span>Pay via {gw.title}</span>
                            </button>
                          )}
                          {isIntl && !redirectTarget && (
                            <p className="text-[11px] font-semibold text-[#E11D48] text-center">
                              This method has no redirect link configured. Contact the store to pay.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {errors.payment && (
                <p className="text-[11px] font-semibold text-[#E11D48]">{errors.payment}</p>
              )}
            </div>
          </div>

          {/* Right Column: Sticky Order Summary */}
          <div className="lg:col-span-5 bg-white dark:bg-[#141417] rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 p-5 sm:p-6 space-y-4 lg:sticky lg:top-28 shadow-[0_16px_40px_rgba(0,0,0,0.08)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.3)]">
            <h2 className="text-base font-extrabold tracking-tight text-[#111111] dark:text-white border-b border-[#E4E4E7] dark:border-[#27272A] pb-3">
              Order Summary ({items.reduce((a, b) => a + b.quantity, 0)} items)
            </h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1 no-scrollbar">
              {items.map((item) => (
                <div
                  key={`${item.product.id}-${item.selectedVariant || 'def'}`}
                  className="flex items-center gap-3 pb-3 border-b border-[#E4E4E7] dark:border-[#27272A] last:border-0 last:pb-0"
                >
                  <div className="w-14 h-14 aspect-square rounded-xl bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7]/70 dark:border-[#27272A]/80 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                    <ProductVisual
                      type={item.product.visualType}
                      accentColor={item.product.accentColor}
                      secondaryColor={item.product.secondaryColor}
                      brand={item.product.brand}
                      imageUrl={item.product.imageUrl}
                      name={item.product.name}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#111111] dark:text-white line-clamp-1">
                      {item.product.name}
                    </p>
                    <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                      {formatBDT(item.product.price)} each
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="inline-flex items-center border border-[#E4E4E7]/70 dark:border-[#27272A]/80 rounded-xl bg-white dark:bg-[#09090B]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.product.id, item.selectedVariant, -1)}
                          aria-label="Decrease quantity"
                          className="w-9 h-9 sm:w-7 sm:h-7 flex items-center justify-center text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#FAF8F9] dark:hover:bg-[#141417] rounded-l-lg cursor-pointer"
                        >
                          <i className="fa-solid fa-minus text-[11px]" aria-hidden="true" />
                        </button>
                        <span className="px-2.5 sm:px-2 text-xs font-bold text-[#111111] dark:text-white tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.product.id, item.selectedVariant, 1)}
                          aria-label="Increase quantity"
                          className="w-9 h-9 sm:w-7 sm:h-7 flex items-center justify-center text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#FAF8F9] dark:hover:bg-[#141417] rounded-r-lg cursor-pointer"
                        >
                          <i className="fa-solid fa-plus text-[11px]" aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.product.id, item.selectedVariant)}
                        className="p-2 text-[#52525B] dark:text-[#A1A1AA] hover:text-[#BE185D] dark:hover:text-[#F43F5E] cursor-pointer"
                        aria-label="Remove item"
                      >
                        <i className="fa-solid fa-trash-can text-xs" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-[#111111] dark:text-white tabular-nums">
                    {formatBDT(item.product.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo Code / Coupon Box */}
            <div className="pt-2 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-2.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <i className="fa-solid fa-tag text-xs text-[#52525B] dark:text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Coupon (AMAR10 / WELCOME100)"
                    className="w-full h-12 sm:h-10 pl-8 pr-3 rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 bg-[#FAF8F9] dark:bg-[#09090B] text-[#111111] dark:text-white placeholder:text-[#52525B]/60 dark:placeholder:text-[#A1A1AA]/60 text-base sm:text-xs uppercase focus:outline-none focus:border-[#0D0D0D] dark:focus:border-[#F43F5E]"
                  />
                </div>
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={handleClearPromo}
                    className="px-4 h-12 sm:h-10 rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 hover:border-[#BE185D] dark:hover:border-[#F43F5E] text-[#111111] dark:text-white hover:text-[#BE185D] dark:hover:text-[#F43F5E] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="px-4 h-12 sm:h-10 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    Apply
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                <span>Try:</span>
                <button
                  type="button"
                  onClick={() => applyCouponCode('AMAR10')}
                  className="px-2.5 py-1 sm:px-2 sm:py-0.5 rounded bg-[#FAF8F9] dark:bg-[#09090B] hover:bg-[#FCE7F3] dark:hover:bg-[#EC4899]/20 border border-[#E4E4E7] dark:border-[#27272A] font-mono-num font-bold text-[#111111] dark:text-white hover:text-[#9D174D] dark:hover:text-[#F43F5E] cursor-pointer"
                >
                  AMAR10
                </button>
                <span>(10% off)</span>
                <button
                  type="button"
                  onClick={() => applyCouponCode('WELCOME100')}
                  className="px-2.5 py-1 sm:px-2 sm:py-0.5 rounded bg-[#FAF8F9] dark:bg-[#09090B] hover:bg-[#FCE7F3] dark:hover:bg-[#EC4899]/20 border border-[#E4E4E7] dark:border-[#27272A] font-mono-num font-bold text-[#111111] dark:text-white hover:text-[#9D174D] dark:hover:text-[#F43F5E] cursor-pointer"
                >
                  WELCOME100
                </button>
                <span>(৳100 off)</span>
              </div>

              {promoFeedback && (
                <p
                  className={`text-[11px] font-semibold ${
                    appliedCoupon ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#BE185D] dark:text-[#F43F5E]'
                  }`}
                >
                  {promoFeedback}
                </p>
              )}
            </div>

            {/* Price Breakdown */}
            <div className="space-y-2 pt-3 border-t border-[#E4E4E7] dark:border-[#27272A] text-xs">
              <div className="flex items-center justify-between text-[#52525B] dark:text-[#A1A1AA]">
                <span>Subtotal</span>
                <span className="font-bold text-[#111111] dark:text-white tabular-nums">{formatBDT(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-[#52525B] dark:text-[#A1A1AA]">
                <span>
                  Delivery Charge ({deliveryZone === 'inside-dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})
                </span>
                {isFreeDelivery ? (
                  <span className="font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    <span className="text-[#52525B] dark:text-[#A1A1AA] line-through font-normal mr-1.5">
                      {formatBDT(baseDeliveryFee)}
                    </span>
                    FREE
                  </span>
                ) : (
                  <span className="font-bold text-[#111111] dark:text-white tabular-nums">
                    {formatBDT(deliveryCharge)}
                  </span>
                )}
              </div>
              {promoDiscount > 0 && (
                <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                  <span>
                    Coupon Discount ({appliedCoupon === 'AMAR10' ? 'AMAR10 · 10%' : 'WELCOME100'})
                  </span>
                  <span className="font-bold tabular-nums">-{formatBDT(promoDiscount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-3 border-t border-[#E4E4E7] dark:border-[#27272A] text-base">
                <span className="font-extrabold text-[#111111] dark:text-white">Grand Total</span>
                <span className="text-xl font-extrabold text-[#111111] dark:text-[#F43F5E] tabular-nums">
                  {formatBDT(grandTotal)}
                </span>
              </div>
            </div>

                {/* Bottom action. Local methods save directly. International methods:
                    step 1 is the "Pay via ..." button in the accordion; this Confirm Order
                    button only appears once the payment window has been opened. */}
                {selectedGateway?.type === 'international' ? (
                  paymentWindowOpened ? (
                    <div className="space-y-2.5">
                      <p className="text-[11px] text-center text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        After completing your payment in the new tab, click Confirm Order below.
                      </p>
                      <button
                        type="button"
                        onClick={handleConfirmOrder}
                        className="w-full min-h-[52px] py-4 sm:py-3.5 px-4 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-extrabold uppercase tracking-wider tabular-nums transition-all active:scale-[0.98] cursor-pointer"
                      >
                        Confirm Order · {formatBDT(grandTotal)}
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-center text-zinc-500 dark:text-zinc-400">
                      Fill in your {selectedGateway.title} details above and click{' '}
                      <span className="font-bold">Pay via {selectedGateway.title}</span> to continue.
                    </p>
                  )
                ) : (
                  <button
                    type="submit"
                    className="w-full min-h-[52px] py-4 sm:py-3.5 px-4 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-extrabold uppercase tracking-wider tabular-nums transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Place Order · Confirm {formatBDT(grandTotal)}
                  </button>
                )}
          </div>
        </form>
      )}
    </main>
  );
};
