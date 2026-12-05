import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../data/catalog';
import { fetchCustomerOrders } from '../services/storeService';
import { AccountTab, CustomerAccount, OrderConfirmation, OrderStatus, Product } from '../types/store';
import { handleImageFallbackError, ProductVisual } from './ProductVisual';

interface CustomerAccountPageProps {
  tab: AccountTab;
  onChangeTab: (tab: AccountTab) => void;
  onOpenProductPage: (product: Product) => void;
  onBackToHome: () => void;
  onOpenLogin: () => void;
}

const DISTRICTS = [
  'Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur', 'Mymensingh',
  'Gazipur', 'Narayanganj', 'Comilla', 'Cox\'s Bazar', 'Jessore', 'Bogura', 'Dinajpur', 'Other',
];

const STATUS_STYLE: Record<OrderStatus, string> = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
  'Awaiting Payment': 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900',
  Confirmed: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900',
  Shipped: 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  Cancelled: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900',
};

const fieldLabel = 'block text-xs font-bold text-[#111111] dark:text-white mb-1';
const fieldInput =
  'w-full h-10 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] text-[#111111] dark:text-white text-sm focus:outline-none focus:border-[#111827] dark:focus:border-[#F43F5E]';

const BD_PHONE = /^01[3-9][0-9]{8}$/;

/** Largest profile photo accepted, so the data URL stays small in the account row. */
const MAX_AVATAR_BYTES = 512 * 1024;

/* ------------------------------------------------------------------ */
/* Profile                                                            */
/* ------------------------------------------------------------------ */

const ProfileTab: React.FC<{ customer: CustomerAccount }> = ({ customer }) => {
  const { saveCustomerProfile, changeCustomerAccountPassword } = useStore();
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone);
  const [email, setEmail] = useState(customer.email ?? '');
  const [district, setDistrict] = useState(customer.district || 'Dhaka');
  const [address, setAddress] = useState(customer.address);
  const [avatarUrl, setAvatarUrl] = useState(customer.avatarUrl ?? '');
  const [profileError, setProfileError] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Keep the form in step when the account changes underneath (e.g. after a save).
  useEffect(() => {
    setName(customer.name);
    setPhone(customer.phone);
    setEmail(customer.email ?? '');
    setDistrict(customer.district || 'Dhaka');
    setAddress(customer.address);
    setAvatarUrl(customer.avatarUrl ?? '');
  }, [customer.id, customer.name, customer.phone, customer.email, customer.district, customer.address, customer.avatarUrl]);

  const handleAvatarFile = (file: File | undefined) => {
    setProfileError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileError('Choose an image file for your profile photo.');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setProfileError('Profile photo must be under 512 KB. Try a smaller image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSaved(false);
    if (name.trim().length < 2) return setProfileError('Enter your full name.');
    if (!BD_PHONE.test(phone.replace(/[\s-]/g, ''))) {
      return setProfileError('Enter a valid 11-digit phone number (01xxxxxxxxx).');
    }
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setProfileError('Enter a valid email address, or leave it blank.');
    }
    setSavingProfile(true);
    try {
      await saveCustomerProfile({ name, phone, email, district, address, avatarUrl });
      setProfileSaved(true);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not save your profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSaved(false);
    if (next.length < 6) return setPasswordError('New password must be at least 6 characters.');
    if (next !== confirm) return setPasswordError('The new passwords do not match.');
    setSavingPassword(true);
    try {
      await changeCustomerAccountPassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      setPasswordSaved(true);
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Could not change your password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const initials = customer.name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Profile details */}
      <form onSubmit={saveProfile} className="lg:col-span-7 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#141417] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-[#111827] text-white text-xl font-extrabold flex items-center justify-center overflow-hidden shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile photo preview" referrerPolicy="no-referrer" onError={handleImageFallbackError} className="w-full h-full object-cover" />
            ) : (
              <span aria-hidden="true">{initials || 'AM'}</span>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#111111] dark:text-white">Profile photo</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#111827] dark:hover:border-white text-xs font-bold text-[#111111] dark:text-white cursor-pointer">
                <i className="fa-solid fa-camera text-[11px]" aria-hidden="true" />
                Upload photo
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => { handleAvatarFile(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              {avatarUrl && (
                <button type="button" onClick={() => setAvatarUrl('')} className="h-9 px-3 rounded-lg text-xs font-bold text-[#52525B] dark:text-[#A1A1AA] hover:text-[#E11D48] cursor-pointer">
                  Remove
                </button>
              )}
            </div>
            <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">JPG, PNG, or WebP, under 512 KB.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pf-name" className={fieldLabel}>Full name</label>
            <input id="pf-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className={fieldInput} autoComplete="name" />
          </div>
          <div>
            <label htmlFor="pf-phone" className={fieldLabel}>Phone number</label>
            <input id="pf-phone" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} className={`${fieldInput} font-mono-num`} autoComplete="tel" />
          </div>
          <div>
            <label htmlFor="pf-email" className={fieldLabel}>Email <span className="font-normal text-[#52525B] dark:text-[#A1A1AA]">(optional)</span></label>
            <input id="pf-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldInput} autoComplete="email" />
          </div>
          <div>
            <label htmlFor="pf-district" className={fieldLabel}>Default district</label>
            <select id="pf-district" value={district} onChange={(e) => setDistrict(e.target.value)} className={`${fieldInput} font-semibold`}>
              {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="pf-address" className={fieldLabel}>Default delivery address</label>
          <textarea id="pf-address" rows={3} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House, road, area" className="w-full p-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] text-[#111111] dark:text-white text-sm focus:outline-none focus:border-[#111827] dark:focus:border-[#F43F5E]" autoComplete="street-address" />
          <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-1">Pre-fills checkout. You can still change it for any order.</p>
        </div>

        {profileError && <p role="alert" className="text-xs font-semibold text-[#E11D48]">{profileError}</p>}
        {profileSaved && <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Profile saved.</p>}

        <div className="flex justify-end">
          <button type="submit" disabled={savingProfile} className="h-11 px-6 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-60 text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer">
            {savingProfile ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>

      {/* Password */}
      <form onSubmit={savePassword} className="lg:col-span-5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#141417] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-sm font-extrabold text-[#111111] dark:text-white">Change password</h2>
          <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">Signs you out on other devices.</p>
        </div>
        <div>
          <label htmlFor="pw-current" className={fieldLabel}>Current password</label>
          <input id="pw-current" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} className={fieldInput} autoComplete="current-password" />
        </div>
        <div>
          <label htmlFor="pw-next" className={fieldLabel}>New password</label>
          <input id="pw-next" type="password" value={next} onChange={(e) => setNext(e.target.value)} className={fieldInput} autoComplete="new-password" />
        </div>
        <div>
          <label htmlFor="pw-confirm" className={fieldLabel}>Confirm new password</label>
          <input id="pw-confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={fieldInput} autoComplete="new-password" />
        </div>
        {passwordError && <p role="alert" className="text-xs font-semibold text-[#E11D48]">{passwordError}</p>}
        {passwordSaved && <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Password updated.</p>}
        <button type="submit" disabled={savingPassword || !current || !next} className="w-full h-11 rounded-lg border-2 border-[#E11D48] text-[#E11D48] hover:bg-[#E11D48] hover:text-white disabled:opacity-50 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors">
          {savingPassword ? 'Updating…' : 'Update password'}
        </button>
      </form>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Orders                                                             */
/* ------------------------------------------------------------------ */

const OrdersTab: React.FC<{ customer: CustomerAccount }> = ({ customer }) => {
  const { orders, settings, customerSession } = useStore();
  const [serverOrders, setServerOrders] = useState<OrderConfirmation[] | null>(null);
  const [loading, setLoading] = useState(true);

  // Load this customer's orders through the session-checked function, so only their own rows return.
  // Live status changes arrive through the shared `orders` state in the store.
  useEffect(() => {
    let active = true;
    if (!customerSession) {
      setLoading(false);
      return;
    }
    void fetchCustomerOrders(customerSession).then((list) => {
      if (active) {
        setServerOrders(list);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
    // Re-fetch only when the account changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer.id]);

  // Prefer the live store copy (it reflects status updates) for any order we also have locally.
  const list = useMemo(() => {
    const base = serverOrders ?? [];
    const live = new Map(orders.map((o) => [o.orderId, o]));
    return base
      .map((o) => live.get(o.orderId) ?? o)
      .sort((a, b) => (b.createdAtIso ?? '').localeCompare(a.createdAtIso ?? ''));
  }, [serverOrders, orders]);

  if (loading) {
    return <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] py-10 text-center">Loading your orders…</p>;
  }

  if (list.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#E4E4E7] dark:border-[#27272A] p-10 text-center space-y-3">
        <p className="text-sm font-extrabold text-[#111111] dark:text-white">No orders yet</p>
        <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">Orders you place while logged in will appear here. Helpline: {settings.helplineNumber}</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {list.map((order) => (
        <li key={order.orderId} className="rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#141417] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#111111] dark:text-white">
                Order <span className="font-mono-num">#{order.orderId}</span>
              </p>
              <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">{order.createdAt} · {order.items.reduce((n, i) => n + i.quantity, 0)} items</p>
            </div>
            <span className={`px-2.5 py-1 rounded-md border text-[11px] font-bold ${STATUS_STYLE[order.status]}`}>{order.status}</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E4E7] dark:border-[#27272A] pt-3">
            <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] truncate max-w-[70%]">
              {order.items.map((i) => i.product.name).join(', ')}
            </p>
            <p className="text-sm font-extrabold tabular-nums text-[#111111] dark:text-white">{formatBDT(order.total)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
};

/* ------------------------------------------------------------------ */
/* Wishlist                                                           */
/* ------------------------------------------------------------------ */

const WishlistTab: React.FC<{ onOpenProductPage: (p: Product) => void }> = ({ onOpenProductPage }) => {
  const { wishlistIds, products, toggleWishlist } = useStore();
  const items = useMemo(
    () => wishlistIds.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p)),
    [wishlistIds, products]
  );

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#E4E4E7] dark:border-[#27272A] p-10 text-center space-y-2">
        <p className="text-sm font-extrabold text-[#111111] dark:text-white">Your wishlist is empty</p>
        <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">Tap the heart on any product to save it here.</p>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {items.map((p) => (
        <li key={p.id} className="flex items-center gap-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#141417] p-3">
          <button type="button" onClick={() => onOpenProductPage(p)} className="w-16 h-16 rounded-md border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] p-1 shrink-0 cursor-pointer" aria-label={`View ${p.name}`}>
            <ProductVisual type={p.visualType} accentColor={p.accentColor} secondaryColor={p.secondaryColor} brand={p.brand} imageUrl={p.imageUrl} name={p.name} className="w-full h-full" />
          </button>
          <div className="min-w-0 flex-1">
            <button type="button" onClick={() => onOpenProductPage(p)} className="block text-left text-xs font-bold text-[#111111] dark:text-white hover:underline truncate w-full cursor-pointer">{p.name}</button>
            <p className="text-xs font-extrabold tabular-nums text-[#E11D48] dark:text-[#F43F5E]">{formatBDT(p.price)}</p>
          </div>
          <button type="button" onClick={() => toggleWishlist(p.id)} aria-label={`Remove ${p.name} from wishlist`} className="w-9 h-9 rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:text-[#E11D48] hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer shrink-0">
            <i className="fa-solid fa-trash-can text-xs" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
};

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export const CustomerAccountPage: React.FC<CustomerAccountPageProps> = ({
  tab,
  onChangeTab,
  onOpenProductPage,
  onBackToHome,
  onOpenLogin,
}) => {
  const { customer, logoutCustomerAccount } = useStore();

  // Signed-out visitors get a clear prompt, not a broken page.
  if (!customer) {
    return (
      <main className="flex-1 max-w-[560px] w-full mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[#E11D48]">My account</p>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#111111] dark:text-white">Log in to view your account</h1>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">Track orders, manage your profile, and check out faster. Guest checkout is always available too.</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button type="button" onClick={onOpenLogin} className="px-6 py-3 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold uppercase tracking-wider cursor-pointer">Log in</button>
          <button type="button" onClick={onBackToHome} className="px-6 py-3 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-bold uppercase tracking-wider text-[#111111] dark:text-white cursor-pointer">Continue shopping</button>
        </div>
      </main>
    );
  }

  const tabs: { key: AccountTab; label: string; icon: string }[] = [
    { key: 'profile', label: 'My Profile', icon: 'fa-solid fa-user-pen' },
    { key: 'orders', label: 'My Orders', icon: 'fa-solid fa-box' },
    { key: 'wishlist', label: 'Wishlist', icon: 'fa-solid fa-heart' },
  ];

  return (
    <main className="flex-1 w-full">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <nav aria-label="Breadcrumb" className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
          <ol className="flex items-center gap-1.5">
            <li><button type="button" onClick={onBackToHome} className="font-semibold hover:text-[#E11D48] cursor-pointer">Home</button></li>
            <li aria-hidden="true">/</li>
            <li className="text-[#111111] dark:text-white font-semibold" aria-current="page">My account</li>
          </ol>
        </nav>

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#BE185D] dark:text-[#F43F5E]">Welcome back</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] dark:text-white">{customer.name}</h1>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] font-mono-num">{customer.phone}</p>
          </div>
          <button type="button" onClick={logoutCustomerAccount} className="h-10 px-4 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-bold text-[#111111] dark:text-white hover:border-[#E11D48] hover:text-[#E11D48] cursor-pointer">
            <i className="fa-solid fa-right-from-bracket mr-1.5" aria-hidden="true" />
            Log out
          </button>
        </header>

        <div role="tablist" aria-label="Account sections" className="flex flex-wrap gap-2 border-b border-[#E4E4E7] dark:border-[#27272A]">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => onChangeTab(t.key)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-extrabold uppercase tracking-wider border-b-2 -mb-px cursor-pointer transition-colors ${
                tab === t.key
                  ? 'border-[#E11D48] text-[#111111] dark:text-white'
                  : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              <i className={`${t.icon} text-xs`} aria-hidden="true" />
              {t.label}
            </button>
          ))}
        </div>

        <section role="tabpanel">
          {tab === 'profile' && <ProfileTab customer={customer} />}
          {tab === 'orders' && <OrdersTab customer={customer} />}
          {tab === 'wishlist' && <WishlistTab onOpenProductPage={onOpenProductPage} />}
        </section>
      </div>
    </main>
  );
};
