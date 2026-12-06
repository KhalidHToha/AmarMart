import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { FEATURED_CATEGORIES, formatBDT } from '../data/catalog';
import {
  OrderConfirmation,
  OrderStatus,
  Product,
  SectionCategory,
  StoreSettings,
  VisualType,
} from '../types/store';
import { AdminCustomerRow } from '../types/store';
import { fetchAdminCustomers, setCustomerBlocked, deleteCustomer, readLocalCustomers } from '../services/storeService';
import { AdminAppearancePanel } from './AdminAppearancePanel';
import { AdminPaymentGatewaysPanel } from './AdminPaymentGatewaysPanel';
import { AdminPagesPanel } from './AdminPagesPanel';
import { AdminProductsPanel, ProductFocusRequest } from './AdminProductsPanel';
import { handleImageFallbackError, ProductVisual } from './ProductVisual';

interface AdminDashboardProps {
  orders: OrderConfirmation[];
  products: Product[];
  settings: StoreSettings;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (productId: string, patch: Partial<Product>) => void;
  onUpdateProductStock: (productId: string, stock: number) => void;
  onDeleteProduct: (productId: string) => void;
  onResetCatalog: () => void;
  onUpdateSettings: (settings: StoreSettings) => void;
  onResetSettings: () => void;
  onBackToStore: () => void;
  adminSecret?: string;
  adminFetchCustomers?: (secret: string) => Promise<AdminCustomerRow[]>;
  adminSetCustomerBlocked?: (secret: string, id: string, blocked: boolean) => Promise<void>;
  adminDeleteCustomer?: (secret: string, id: string) => Promise<void>;
  refreshOrders?: () => Promise<void>;
}

type AdminTab = 'overview' | 'orders' | 'products' | 'customers' | 'payment' | 'pages' | 'appearance' | 'settings';

const TAB_META: Record<AdminTab, { title: string; subtitle: string; iconClass: string }> = {
  overview: {
    title: 'Dashboard Overview',
    subtitle: 'Live revenue, order metrics, and inventory alerts',
    iconClass: 'fa-solid fa-chart-line',
  },
  orders: {
    title: 'Orders Management',
    subtitle: 'Process orders, print Cash Memos, and send WhatsApp confirmations',
    iconClass: 'fa-solid fa-truck-fast',
  },
  products: {
    title: 'Products Manager',
    subtitle: 'Add products, edit prices & stock, and manage Flash Sale items',
    iconClass: 'fa-solid fa-boxes-stacked',
  },
  payment: {
    title: 'Payment Gateways & Checkout Methods',
    subtitle: 'Add, reorder, and toggle the checkout accordion payment options',
    iconClass: 'fa-solid fa-credit-card',
  },
  customers: {
    title: 'Customers Management',
    subtitle: 'View customer accounts, order history, and block/delete users',
    iconClass: 'fa-solid fa-users',
  },
  pages: {
    title: 'Store Pages',
    subtitle: 'Edit About Us, Privacy, Returns, Terms, and custom pages',
    iconClass: 'fa-solid fa-file-lines',
  },
  appearance: {
    title: 'Appearance',
    subtitle: 'Customize colors, typography, homepage sections, header links & footer',
    iconClass: 'fa-solid fa-paintbrush',
  },
    settings: {
      title: 'Store Settings',
      subtitle: 'Configure store identity, helpline, fees, and hero banner',
      iconClass: 'fa-solid fa-sliders',
    },
};

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Awaiting Payment',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const CATEGORY_OPTIONS: {
  value: SectionCategory;
  label: string;
  defaultVisual: VisualType;
  defaultSub: string;
  defaultCatKey: string;
}[] = [
  {
    value: 'trending-fashion',
    label: 'Trending Fashion',
    defaultVisual: 'panjabi',
    defaultSub: "Men's Panjabi",
    defaultCatKey: 'mens-fashion',
  },
  {
    value: 'smart-gadgets',
    label: 'Smart Gadgets & Tech',
    defaultVisual: 'phone-pro',
    defaultSub: 'Smartphones',
    defaultCatKey: 'smartphones-gadgets',
  },
  {
    value: 'home-lifestyle',
    label: 'Home & Lifestyle',
    defaultVisual: 'air-fryer',
    defaultSub: 'Kitchen',
    defaultCatKey: 'home-kitchen',
  },
  {
    value: 'essentials-beauty',
    label: 'Daily Essentials & Beauty',
    defaultVisual: 'skincare',
    defaultSub: 'Health & Beauty',
    defaultCatKey: 'health-beauty',
  },
  {
    value: 'flash-sale',
    label: 'Flash Sale',
    defaultVisual: 'panjabi',
    defaultSub: 'Flash Deal',
    defaultCatKey: 'mens-fashion',
  },
];

const DEPARTMENT_DEFAULTS: Record<
  string,
  { section: SectionCategory; visual: VisualType; subCategory: string }
> = {
  'mens-fashion': { section: 'trending-fashion', visual: 'panjabi', subCategory: "Men's Panjabi" },
  'womens-fashion': { section: 'trending-fashion', visual: 'saree', subCategory: 'Jamdani & Saree' },
  'smartphones-gadgets': { section: 'smart-gadgets', visual: 'phone-pro', subCategory: 'Smartphones' },
  'home-kitchen': { section: 'home-lifestyle', visual: 'air-fryer', subCategory: 'Kitchen' },
  'health-beauty': { section: 'essentials-beauty', visual: 'skincare', subCategory: 'Health & Beauty' },
  'watches-bags': { section: 'trending-fashion', visual: 'handbag', subCategory: 'Bags' },
  'kids-toys': { section: 'home-lifestyle', visual: 'kids-toy', subCategory: 'Kids & Toys' },
  'organic-grocery': { section: 'essentials-beauty', visual: 'honey-jar', subCategory: 'Organic Grocery' },
  'computer-accessories': { section: 'smart-gadgets', visual: 'laptop-gear', subCategory: 'Computer & Laptop' },
  'furniture-decor': { section: 'home-lifestyle', visual: 'study-table', subCategory: 'Furniture & Decor' },
};

const QUICK_SIZE_CHIPS = ['S', 'M', 'L', 'XL', 'Free Size'];

const STATUS_STYLE: Record<OrderStatus, string> = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'Awaiting Payment': 'bg-orange-50 text-orange-800 border-orange-200',
  Confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  Shipped: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-50 text-[#E11D48] border-rose-200',
};

const formatWhatsAppLink = (order: OrderConfirmation, storeName: string): string => {
  const digits = order.phone.replace(/\D/g, '');
  const intlPhone = digits.startsWith('88')
    ? digits
    : digits.startsWith('0')
    ? `88${digits}`
    : `880${digits}`;
  const itemsSummary = order.items
    .map((item) => `${item.product.name} (x${item.quantity})`)
    .join(', ');
  const message = `Assalamu Alaikum ${order.customerName}, your order #${order.orderId} at ${storeName} (${itemsSummary}) totaling ${formatBDT(
    order.total
  )} is currently ${order.status}. Delivery address: ${order.address}, ${order.district}. Thank you for shopping with ${storeName}!`;
  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  orders,
  products,
  settings,
  onUpdateOrderStatus,
  onAddProduct,
  onUpdateProduct,
  onUpdateProductStock,
  onDeleteProduct,
  onResetCatalog,
  onUpdateSettings,
  onResetSettings,
  onBackToStore,
  adminSecret = import.meta.env.VITE_ADMIN_SECRET || 'admin123',
  adminFetchCustomers,
  adminSetCustomerBlocked,
  adminDeleteCustomer,
  refreshOrders,
}) => {
  const {
    appearance,
    updateAppearance,
    resetAppearance,
    updatePages,
    toastMessage,
    dismissToast,
    isSupabaseConnected,
    isProductsDbEmpty,
    isSeedingProducts,
    isRefreshingOrders,
    seedDemoProducts,
    refreshOrders: refreshOrdersFromStore,
  } = useStore();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [quickSearchFocused, setQuickSearchFocused] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Customers Tab State
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [isFetchingCustomers, setIsFetchingCustomers] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'All' | 'Active' | 'Blocked'>('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteTargetName, setDeleteTargetName] = useState<string>('');

  // Orders Tab Filters & Cash Memo Modal
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [invoiceOrder, setInvoiceOrder] = useState<OrderConfirmation | null>(null);

  // Products panel focus requests (quick search / overview shortcuts)
  const [productFocus, setProductFocus] = useState<ProductFocusRequest | null>(null);

  // Storefront & Banner Settings Draft State
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);
  const [settingsSavedNotice, setSettingsSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  useEffect(() => {
    if (isAuthenticated && isSupabaseConnected && (activeTab === 'overview' || activeTab === 'orders')) {
      if (refreshOrders) void refreshOrders();
    }
  }, [isAuthenticated, isSupabaseConnected, activeTab, refreshOrders]);

  useEffect(() => {
    if (isAuthenticated && activeTab === 'customers') {
      void fetchCustomers();
    }
  }, [isAuthenticated, activeTab]);

  // Analytics KPIs
  const totalRevenue = useMemo(
    () => orders.filter((o) => o.status !== 'Cancelled').reduce((acc, o) => acc + o.total, 0),
    [orders]
  );

  const todaysOrders = useMemo(() => {
    const now = new Date();
    const todayDatePrefix = now.toDateString();
    const todayLocaleDate = now.toLocaleDateString('en-BD', { dateStyle: 'medium' });

    return orders.filter((o) => {
      if (o.createdAtIso) {
        const d = new Date(o.createdAtIso);
        if (!Number.isNaN(d.getTime())) {
          return d.toDateString() === todayDatePrefix;
        }
      }
      const parsed = new Date(o.createdAt);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toDateString() === todayDatePrefix;
      }
      return o.createdAt.includes(todayLocaleDate);
    });
  }, [orders]);

  const todaysRevenue = useMemo(
    () =>
      todaysOrders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((acc, o) => acc + o.total, 0),
    [todaysOrders]
  );

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'Pending'),
    [orders]
  );

  const deliveredOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'Delivered').length,
    [orders]
  );

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock < 5).sort((a, b) => a.stock - b.stock),
    [products]
  );

  const outOfStockCount = useMemo(
    () => products.filter((p) => p.stock <= 0).length,
    [products]
  );

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().replace(/^#/, '').toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.district.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);


  const quickSearchMatches = useMemo(() => {
    const q = quickSearch.trim().replace(/^#/, '').toLowerCase();
    if (!q) return { orders: [] as OrderConfirmation[], products: [] as Product[] };
    return {
      orders: orders
        .filter(
          (o) =>
            o.orderId.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.phone.toLowerCase().includes(q)
        )
        .slice(0, 4),
      products: products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [quickSearch, orders, products]);

  const handleQuickSearchChange = (val: string) => {
    setQuickSearch(val);
    if (activeTab === 'orders') setOrderSearch(val);
    if (activeTab === 'products') requestProductFocus({ search: val });
  };

  /** Pre-filter the products panel from the quick search or an overview shortcut. */
  const requestProductFocus = (request: { search?: string; stock?: 'all' | 'in' | 'low' | 'out' }) => {
    setProductFocus((prev) => ({ ...request, nonce: (prev?.nonce ?? 0) + 1 }));
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === adminSecret) {
      setIsAuthenticated(true);
      setAuthError('');
      setPasswordInput('');
    } else {
      setAuthError('Incorrect administrator password.');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setNotificationsOpen(false);
    setMobileSidebarOpen(false);
    setQuickSearch('');
  };

  // Show delete confirmation dialog
  const openDeleteDialog = (id: string, name: string) => {
    setDeleteTargetId(id);
    setDeleteTargetName(name);
    setShowDeleteConfirmation(true);
  };

  // Handle delete confirmation
  const handleDeleteConfirm = async () => {
    if (deleteTargetId && adminDeleteCustomer && adminSecret) {
      await adminDeleteCustomer(adminSecret, deleteTargetId);
      await fetchCustomers();
      setShowDeleteConfirmation(false);
      setDeleteTargetId(null);
      setDeleteTargetName('');
    }
  };

  // Handle delete cancellation
  const handleDeleteCancel = () => {
    setShowDeleteConfirmation(false);
    setDeleteTargetId(null);
    setDeleteTargetName('');
  };

  // Fetch customers from Supabase or local fallback
  const fetchCustomers = async () => {
    setIsFetchingCustomers(true);
    try {
      if (adminFetchCustomers && adminSecret) {
        const result = await adminFetchCustomers(adminSecret);
        setCustomers(result);
        setTotalPages(Math.max(1, Math.ceil(result.length / 10)));
        setCurrentPage(1);
      } else {
        setCustomers([]);
        setTotalPages(1);
        setCurrentPage(1);
      }
    } catch (error) {
      // Supabase RPC failed (e.g. secret mismatch / RLS). Fall back to local
      // customers so newly registered accounts remain visible in the admin.
      try {
        const local = readLocalCustomers().map((r) => {
          const { salt: _s, passwordDigest: _p, ...account } = r;
          return { ...account, orderCount: 0, totalSpent: 0 };
        });
        setCustomers(local as any);
        setTotalPages(Math.max(1, Math.ceil(local.length / 10)));
        setCurrentPage(1);
      } catch {
        setCustomers([]);
        setTotalPages(1);
        setCurrentPage(1);
      }
    } finally {
      setIsFetchingCustomers(false);
    }
  };

  const readImageFileAsDataUrl = (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: StoreSettings = {
      storeName: settingsDraft.storeName.trim() || 'AmarMart',
      helplineNumber: settingsDraft.helplineNumber.trim() || '+880 1812-345678',
      bkashNumber: settingsDraft.bkashNumber.trim() || '01711-000000',
      insideDhakaFee: Math.max(0, Number(settingsDraft.insideDhakaFee) || 0),
      outsideDhakaFee: Math.max(0, Number(settingsDraft.outsideDhakaFee) || 0),
      heroHeadline:
        settingsDraft.heroHeadline.trim() ||
        'সব কেনাকাটা এক ঠিকানায় — ফ্যাশন, গ্যাজেট ও হোম অ্যাপ্লায়েন্সে সর্বোচ্চ ৫০% ছাড়!',
      heroSubtext:
        settingsDraft.heroSubtext.trim() ||
        "Men's & Women's Fashion · Official Smartphones & Gadgets · Home, Kitchen & Organic Grocery · 64 Districts COD",
      heroBannerImage: settingsDraft.heroBannerImage.trim(),
      // Managed by AdminPaymentGatewaysPanel; the context also preserves the live list on save.
      paymentGateways: settings.paymentGateways,
    };
    onUpdateSettings(cleaned);
    setSettingsSavedNotice('Storefront branding, fees & hero banner updated live!');
    window.setTimeout(() => setSettingsSavedNotice(null), 3200);
  };

  // =========================================================================
  // 1. STANDALONE ADMIN LOGIN GATE (ZERO STOREFRONT CHROME)
  // =========================================================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#111827] flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute -top-32 -right-32 w-80 h-80 rounded-full bg-[#E11D48]/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-gray-200 shadow-2xl p-7 sm:p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#111827] text-white flex items-center justify-center shadow-md">
              <i className="fa-solid fa-shield-halved text-xl text-[#FB7185]" aria-hidden="true" />
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-50 text-[#E11D48] text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
                Restricted Portal
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#111111]">
                {settings.storeName} Admin Login
              </h1>
              <p className="text-xs text-gray-500 mt-1">
                Sign in to manage orders, inventory stock, and live store settings.
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Administrator Password
              </label>
              <div className="relative">
                <i
                  className="fa-solid fa-lock text-xs text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full h-11 pl-9 pr-10 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-[#111827]"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                >
                  <i
                    className={`fa-regular ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {authError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-[#E11D48]">
                <i className="fa-solid fa-circle-exclamation shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer shadow-sm"
            >
              Sign In to Admin Panel
            </button>
          </form>

          <div className="pt-2 border-t border-gray-100 text-center">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center justify-center gap-2 text-xs font-bold text-gray-600 hover:text-[#E11D48] transition-colors cursor-pointer"
            >
              <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
              <span>Back to Storefront</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: {
    id: AdminTab;
    label: string;
    iconClass: string;
    badge?: number;
    badgeTone?: 'amber' | 'rose';
  }[] = [
    { id: 'overview', label: 'Dashboard Overview', iconClass: 'fa-solid fa-chart-line' },
    {
      id: 'orders',
      label: 'Orders Management',
      iconClass: 'fa-solid fa-truck-fast',
      badge: pendingOrders.length > 0 ? pendingOrders.length : undefined,
      badgeTone: 'amber',
    },
    {
      id: 'products',
      label: 'Products Manager',
      iconClass: 'fa-solid fa-boxes-stacked',
      badge: lowStockProducts.length > 0 ? lowStockProducts.length : undefined,
      badgeTone: 'rose',
    },
    {
      id: 'customers',
      label: 'Customers',
      iconClass: 'fa-solid fa-users',
    },
    {
      id: 'payment',
      label: 'Payment',
      iconClass: 'fa-solid fa-credit-card',
      badge: settings.paymentGateways.filter((g) => !g.enabled).length,
      badgeTone: 'rose',
    },
    { id: 'pages', label: 'Pages', iconClass: 'fa-solid fa-file-lines' },
    { id: 'appearance', label: 'Appearance', iconClass: 'fa-solid fa-paintbrush' },
    { id: 'settings', label: 'Store Settings', iconClass: 'fa-solid fa-sliders' },
  ];

  const renderSidebarBody = (isMobileDrawer = false) => (
    <div className="flex flex-col h-full bg-[#111827] text-gray-300">
      {/* Sidebar Brand Header */}
      <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#E11D48] text-white flex items-center justify-center shadow-xs shrink-0">
            <i className="fa-solid fa-bag-shopping text-base" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-white tracking-tight truncate">
              {settings.storeName}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Admin Workspace
            </p>
          </div>
        </div>
        {isMobileDrawer && (
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar"
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-base" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Sidebar Nav Links */}
      <nav aria-label="Admin sidebar navigation" className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-1">
        <p className="px-3 pt-1 pb-2 text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
          Management
        </p>
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (isMobileDrawer) setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#E11D48] text-white shadow-sm'
                  : 'text-gray-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <i
                  className={`${item.iconClass} text-sm w-4 text-center ${
                    isActive ? 'text-white' : 'text-gray-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${
                    isActive
                      ? 'bg-white text-[#E11D48]'
                      : item.badgeTone === 'amber'
                      ? 'bg-amber-500 text-white'
                      : 'bg-[#E11D48] text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Quick Live Snapshot inside Dark Sidebar */}
        <div className="pt-5 px-2">
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-2 text-[11px]">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
              Live Store Snapshot
            </p>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Catalog</span>
              <strong className="text-white tabular-nums">{products.length} items</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Dhaka / Outside</span>
              <strong className="text-white tabular-nums">
                {formatBDT(settings.insideDhakaFee)} / {formatBDT(settings.outsideDhakaFee)}
              </strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">bKash/Nagad</span>
              <strong className="text-rose-300 font-mono-num">{settings.bkashNumber}</strong>
            </div>
          </div>
        </div>
      </nav>

      {/* Bottom View Live Store CTA */}
      <div className="p-3 border-t border-white/10 shrink-0">
        <button
          type="button"
          onClick={onBackToStore}
          className="w-full py-2.5 px-3.5 rounded-xl bg-white/10 hover:bg-white text-white hover:text-[#111827] text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <i className="fa-solid fa-arrow-up-right-from-square text-xs" aria-hidden="true" />
          <span>View Live Store</span>
        </button>
      </div>
    </div>
  );

  const currentMeta = TAB_META[activeTab];

  // =========================================================================
  // 2. STANDALONE FULL-SCREEN ADMIN DASHBOARD SHELL
  // =========================================================================
  return (
    <div className="min-h-screen flex bg-[#F3F4F6] text-[#111111]">
      {/* Desktop Fixed Dark Left Sidebar (#111827) */}
      <aside className="hidden lg:block w-64 fixed inset-y-0 left-0 z-30 shadow-xl no-print">
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Slide-out Dark Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex no-print">
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85%] h-full shadow-2xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 min-h-screen">
        {/* Top Admin Header Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-gray-200 px-3 sm:px-6 flex items-center justify-between gap-3 no-print">
          {/* Left: Hamburger + Page Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden w-9 h-9 rounded-lg border border-gray-200 text-[#111827] hover:bg-gray-100 flex items-center justify-center cursor-pointer shrink-0"
            >
              <i className="fa-solid fa-bars text-base" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <i
                  className={`${currentMeta.iconClass} text-sm text-[#E11D48] hidden sm:inline`}
                  aria-hidden="true"
                />
                <h1 className="text-sm sm:text-base font-extrabold text-[#111827] truncate">
                  {currentMeta.title}
                </h1>
              </div>
              <p className="text-[11px] text-gray-500 truncate hidden md:block">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Right: Quick Search + Notification Bell + Logout */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Quick Search */}
            <div className="relative hidden sm:block w-52 md:w-64">
              <i
                className="fa-solid fa-magnifying-glass text-xs text-gray-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={quickSearch}
                onFocus={() => setQuickSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setQuickSearchFocused(false), 180)}
                onChange={(e) => handleQuickSearchChange(e.target.value)}
                placeholder="Quick search orders or items..."
                className="w-full h-9 pl-8 pr-7 rounded-xl bg-[#F3F4F6] border border-gray-200 text-xs focus:outline-none focus:bg-white focus:border-[#111827]"
              />
              {quickSearch && (
                <button
                  type="button"
                  onClick={() => handleQuickSearchChange('')}
                  aria-label="Clear quick search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                >
                  <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
                </button>
              )}

              {/* Quick Search Dropdown */}
              {quickSearchFocused && quickSearch.trim().length > 0 && (
                <div className="absolute right-0 top-10 w-80 bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden z-40">
                  {quickSearchMatches.orders.length === 0 &&
                  quickSearchMatches.products.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-gray-500 text-center">
                      No matching orders or products
                    </p>
                  ) : (
                    <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto">
                      {quickSearchMatches.orders.map((ord) => (
                        <button
                          key={ord.orderId}
                          type="button"
                          onMouseDown={() => {
                            setActiveTab('orders');
                            setOrderSearch(ord.orderId);
                            setOrderStatusFilter('All');
                            setQuickSearchFocused(false);
                          }}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-[#F3F4F6] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold font-mono-num text-[#111827]">
                              Order #{ord.orderId}
                            </p>
                            <p className="text-[11px] text-gray-500 truncate">
                              {ord.customerName} · {ord.phone}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${STATUS_STYLE[ord.status]}`}
                          >
                            {ord.status}
                          </span>
                        </button>
                      ))}
                      {quickSearchMatches.products.map((prod) => (
                        <button
                          key={prod.id}
                          type="button"
                          onMouseDown={() => {
                            setActiveTab('products');
                            requestProductFocus({ search: prod.name });
                            setQuickSearchFocused(false);
                          }}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-[#F3F4F6] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#111827] truncate">
                              {prod.name}
                            </p>
                            <p className="text-[11px] text-gray-500">
                              {prod.brand} · Stock: {prod.stock}
                            </p>
                          </div>
                          <span className="text-xs font-extrabold text-[#E11D48] tabular-nums shrink-0">
                            {formatBDT(prod.price)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notification Bell for Pending Orders */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((prev) => !prev)}
                aria-label="Pending order notifications"
                className="relative w-9 h-9 rounded-xl border border-gray-200 bg-white hover:border-[#111827] text-gray-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <i className="fa-regular fa-bell text-base" aria-hidden="true" />
                {pendingOrders.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E11D48] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums ring-2 ring-white">
                    {pendingOrders.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 top-11 w-72 sm:w-80 bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#111827]">
                      Pending Orders ({pendingOrders.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-gray-400 hover:text-gray-700 cursor-pointer"
                      aria-label="Close notifications"
                    >
                      <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
                    </button>
                  </div>

                  {pendingOrders.length === 0 ? (
                    <div className="p-5 text-center text-xs text-gray-500">
                      <i
                        className="fa-solid fa-circle-check text-emerald-500 text-lg block mb-1.5"
                        aria-hidden="true"
                      />
                      All customer orders have been reviewed.
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-gray-100 max-h-60 overflow-y-auto">
                        {pendingOrders.slice(0, 5).map((ord) => (
                          <button
                            key={ord.orderId}
                            type="button"
                            onClick={() => {
                              setNotificationsOpen(false);
                              setActiveTab('orders');
                              setOrderStatusFilter('Pending');
                            }}
                            className="w-full px-4 py-2.5 text-left hover:bg-[#F3F4F6] flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold font-mono-num text-[#111827]">
                                #{ord.orderId} · {ord.customerName}
                              </p>
                              <p className="text-[11px] text-gray-500 truncate">
                                {ord.district} · {ord.createdAt}
                              </p>
                            </div>
                            <span className="text-xs font-extrabold text-[#E11D48] tabular-nums shrink-0">
                              {formatBDT(ord.total)}
                            </span>
                          </button>
                        ))}
                      </div>
                      <div className="p-2.5 border-t border-gray-100 bg-[#FAFAFB]">
                        <button
                          type="button"
                          onClick={() => {
                            setNotificationsOpen(false);
                            setActiveTab('orders');
                            setOrderStatusFilter('Pending');
                          }}
                          className="w-full py-2 rounded-lg bg-[#111827] hover:bg-[#E11D48] text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          Review All Pending Orders
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-xl bg-[#111827] hover:bg-[#E11D48] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <i className="fa-solid fa-right-from-bracket text-xs" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto space-y-5">
          {/* ==================== TAB 1: OVERVIEW ==================== */}
          {activeTab === 'overview' && (
            <>
              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
                <div className="col-span-2 md:col-span-1 bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between gap-2 shadow-2xs">
                  <div>
                    <p className="text-xs text-gray-500 font-semibold">Total Revenue</p>
                    <p className="text-xl font-extrabold text-[#E11D48] tabular-nums mt-1">
                      {formatBDT(totalRevenue)}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1 tabular-nums">
                      {formatBDT(todaysRevenue)} today
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-rose-50 text-[#E11D48] flex items-center justify-center shrink-0">
                    <i className="fa-solid fa-money-bill-wave text-base" aria-hidden="true" />
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between gap-2 shadow-2xs">
                  <div>
                    <p className="text-xs text-gray-500 font-semibold">Total Orders</p>
                    <p className="text-xl font-extrabold text-[#111111] tabular-nums mt-1">
                      {orders.length}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1 tabular-nums">
                      {todaysOrders.length} placed today
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-gray-100 text-[#111111] flex items-center justify-center shrink-0">
                    <i className="fa-solid fa-bag-shopping text-base" aria-hidden="true" />
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between gap-2 shadow-2xs">
                  <div>
                    <p className="text-xs text-gray-500 font-semibold">Pending Orders</p>
                    <p className="text-xl font-extrabold text-amber-600 tabular-nums mt-1">
                      {pendingOrders.length}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">Awaiting confirm</p>
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <i className="fa-solid fa-clock text-base" aria-hidden="true" />
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between gap-2 shadow-2xs">
                  <div>
                    <p className="text-xs text-gray-500 font-semibold">Delivered</p>
                    <p className="text-xl font-extrabold text-emerald-600 tabular-nums mt-1">
                      {deliveredOrdersCount}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">Completed</p>
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <i className="fa-solid fa-box-open text-base" aria-hidden="true" />
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between gap-2 shadow-2xs">
                  <div>
                    <p className="text-xs text-gray-500 font-semibold">Low Stock Alerts</p>
                    <p className="text-xl font-extrabold text-[#E11D48] tabular-nums mt-1">
                      {lowStockProducts.length}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1 tabular-nums">
                      {outOfStockCount} out of stock
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-rose-50 text-[#E11D48] flex items-center justify-center shrink-0">
                    <i className="fa-solid fa-triangle-exclamation text-base" aria-hidden="true" />
                  </div>
                </div>
              </div>

              {/* Low-Stock Action Alert Card */}
              <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs">
                <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <i
                      className="fa-solid fa-triangle-exclamation text-sm text-[#E11D48]"
                      aria-hidden="true"
                    />
                    <h2 className="text-sm font-extrabold text-[#111111]">
                      Low Stock Alerts ({lowStockProducts.length})
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('products');
                      requestProductFocus({ stock: 'low' });
                    }}
                    className="text-xs font-extrabold text-[#E11D48] hover:underline cursor-pointer"
                  >
                    Open Products Manager →
                  </button>
                </div>

                {lowStockProducts.length === 0 ? (
                  <div className="p-6 text-center text-xs text-emerald-700 font-semibold bg-emerald-50/40">
                    <i className="fa-solid fa-circle-check mr-1.5" aria-hidden="true" />
                    All {products.length} products have healthy stock levels (5+ units).
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {lowStockProducts.slice(0, 6).map((p) => (
                      <div
                        key={p.id}
                        className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FAFAFB]"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#111111] truncate">{p.name}</p>
                          <p className="text-[11px] text-gray-500">
                            {p.brand} · {formatBDT(p.price)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold tabular-nums ${
                              p.stock === 0
                                ? 'bg-[#E11D48] text-white'
                                : 'bg-rose-50 border border-rose-200 text-[#E11D48]'
                            }`}
                          >
                            {p.stock === 0 ? 'Out of Stock (0)' : `${p.stock} left`}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateProductStock(p.id, p.stock + 5)}
                            className="px-2.5 py-1 rounded-lg bg-[#111827] hover:bg-[#E11D48] text-white text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            +5 Restock
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Recent Orders Snapshot */}
              <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#111111]">
                    Recent Orders ({orders.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-extrabold text-[#E11D48] hover:underline cursor-pointer"
                  >
                    Manage All Orders →
                  </button>
                </div>

                {orders.length === 0 ? (
                  <div className="p-8 text-center text-xs text-gray-500">
                    No orders placed yet. Orders placed via checkout appear here immediately.
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {orders.slice(0, 5).map((ord) => (
                      <div
                        key={ord.orderId}
                        className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-[#FAFAFB]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-extrabold font-mono-num text-[#111111]">
                            #{ord.orderId}
                          </span>
                          <span className="font-semibold text-gray-700 truncate">
                            {ord.customerName} ({ord.district})
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${STATUS_STYLE[ord.status]}`}
                          >
                            {ord.status}
                          </span>
                          <span className="font-extrabold text-[#111111] tabular-nums">
                            {formatBDT(ord.total)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {/* ==================== TAB 2: ORDERS MANAGEMENT ==================== */}
          {activeTab === 'orders' && (
            <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs">
              <div className="px-5 py-4 border-b border-gray-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#111111]">
                      Customer Orders ({filteredOrders.length})
                    </h2>
                    <p className="text-[11px] text-gray-500">
                      Update order status, print Cash Memo invoices, or send 1-click WhatsApp confirmations
                    </p>
                  </div>

                  {/* Order Search & Refresh */}
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                      <i
                        className="fa-solid fa-magnifying-glass text-xs text-gray-400 absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search #ID, name, phone, district..."
                        className="w-full h-9 pl-8 pr-3 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => { if (refreshOrders) void refreshOrders(); }}
                      disabled={isRefreshingOrders}
                      title="Sync latest orders from database"
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-gray-200 hover:border-[#111827] bg-white text-xs font-bold text-[#111111] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <i
                        className={`fa-solid fa-arrows-rotate text-xs ${
                          isRefreshingOrders ? 'fa-spin' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline">Refresh</span>
                    </button>
                  </div>
                </div>

                {/* Status Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {(['All', ...ORDER_STATUSES] as const).map((st) => {
                    const count =
                      st === 'All'
                        ? orders.length
                        : orders.filter((o) => o.status === st).length;
                    const active = orderStatusFilter === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setOrderStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                          active
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-[#F3F4F6] text-gray-700 border-gray-200 hover:border-gray-400'
                        }`}
                      >
                        {st} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <i
                    className="fa-solid fa-receipt text-3xl text-gray-300 mx-auto block"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-bold text-[#111111]">
                    {orders.length === 0
                      ? 'No customer orders placed yet'
                      : 'No orders match your filter'}
                  </p>
                  <p className="text-xs text-gray-500 max-w-md mx-auto">
                    {orders.length === 0
                      ? 'Orders submitted through checkout will appear here immediately.'
                      : 'Try clearing the search query or selecting All statuses.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {filteredOrders.map((order) => (
                    <div
                      key={order.orderId}
                      className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start hover:bg-[#FAFAFB] transition-colors"
                    >
                      {/* Order ID & Customer */}
                      <div className="lg:col-span-3 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold font-mono-num text-[#111111]">
                            #{order.orderId}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${STATUS_STYLE[order.status]}`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-[#111111]">{order.customerName}</p>
                        <p className="text-xs font-mono-num text-gray-600">{order.phone}</p>
                        <p className="text-[11px] text-gray-400">{order.createdAt}</p>
                      </div>

                      {/* Address & Delivery Zone */}
                      <div className="lg:col-span-3 space-y-1 text-xs">
                        <p className="text-gray-500 font-semibold">Shipping Address</p>
                        <p className="text-gray-800 font-medium leading-snug">
                          {order.address}, {order.district}
                        </p>
                        <p className="text-[11px] font-bold text-[#E11D48]">
                          {order.deliveryZone === 'inside-dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'}{' '}
                          ({order.deliveryCharge === 0 ? 'FREE' : formatBDT(order.deliveryCharge)})
                        </p>
                      </div>

                      {/* Payment & Items */}
                      <div className="lg:col-span-3 space-y-1 text-xs">
                        <p className="text-gray-500 font-semibold">
                          Payment:{' '}
                          <span className="text-[#111111] font-bold">
                            {order.paymentMethodTitle || 'Cash on Delivery'}
                          </span>
                        </p>
                        {order.bkashTrxId && (
                          <p className="text-[11px] font-mono-num text-[#E2136E] font-bold">
                            Sender: {order.bkashNumber || '—'} · TrxID: {order.bkashTrxId}
                          </p>
                        )}
                        {order.paymentEmail && (
                          <p className="text-[11px] font-mono-num text-[#111827] font-bold break-all">
                            Email: {order.paymentEmail}
                            {order.paymentPhone ? ` · Phone: ${order.paymentPhone}` : ''}
                          </p>
                        )}
                        <p className="text-[11px] text-gray-600 line-clamp-2">
                          {order.items
                            .map((i) => `${i.product.name} (×${i.quantity})`)
                            .join(', ')}
                        </p>
                      </div>

                      {/* Actions: Total, Status Selector, Print Invoice, WhatsApp */}
                      <div className="lg:col-span-3 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2.5">
                        <div className="flex items-center justify-between w-full lg:w-auto lg:justify-end gap-3">
                          <div className="text-left lg:text-right">
                            <p className="text-[10px] text-gray-500 uppercase font-semibold">
                              Total Bill
                            </p>
                            <p className="text-base font-extrabold text-[#111111] tabular-nums">
                              {formatBDT(order.total)}
                            </p>
                          </div>

                          <select
                            aria-label={`Change status for order ${order.orderId}`}
                            value={order.status}
                            onChange={(e) =>
                              onUpdateOrderStatus(order.orderId, e.target.value as OrderStatus)
                            }
                            className="h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs font-bold text-[#111111] focus:outline-none focus:border-[#E11D48] cursor-pointer"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(order)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:border-[#111827] text-[11px] font-bold text-[#111111] transition-colors cursor-pointer"
                          >
                            <i className="fa-solid fa-print text-xs" aria-hidden="true" />
                            <span>Cash Memo</span>
                          </button>
                          <a
                            href={formatWhatsAppLink(order, settings.storeName)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors"
                          >
                            <i className="fa-brands fa-whatsapp text-xs" aria-hidden="true" />
                            <span>WhatsApp Confirm</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ==================== TAB 3: PRODUCTS MANAGER ==================== */}
          {activeTab === 'products' && (
            <AdminProductsPanel
              products={products}
              focus={productFocus}
              onAddProduct={onAddProduct}
              onUpdateProduct={onUpdateProduct}
              onUpdateProductStock={onUpdateProductStock}
              onDeleteProduct={onDeleteProduct}
              onResetCatalog={onResetCatalog}
              isProductsDbEmpty={isProductsDbEmpty}
              isSeedingProducts={isSeedingProducts}
              isSupabaseConnected={isSupabaseConnected}
              onSeedDemo={() => void seedDemoProducts()}
              defaultBrand={settings.storeName || 'AmarMart'}
            />
          )}

          {/* ==================== TAB 4: STORE SETTINGS ==================== */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-5">
              <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#111111]">
                      Storefront Identity, Payments &amp; Delivery Fees
                    </h2>
                    <p className="text-[11px] text-gray-500">
                      Updates appear immediately across your customer storefront
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onResetSettings}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#111827] text-[11px] font-bold text-gray-700 cursor-pointer"
                  >
                    <i className="fa-solid fa-rotate-left text-[11px]" aria-hidden="true" />
                    <span>Reset Defaults</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Store Name
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.storeName}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, storeName: e.target.value }))
                      }
                      placeholder="AmarMart"
                      className="w-full h-10 px-3 rounded-xl border border-gray-200 text-xs font-bold focus:outline-none focus:border-[#111827]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Helpline / WhatsApp Number
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.helplineNumber}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          helplineNumber: e.target.value,
                        }))
                      }
                      placeholder="+880 1812-345678"
                      className="w-full h-10 px-3 rounded-xl border border-gray-200 text-xs font-mono-num focus:outline-none focus:border-[#111827]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      bKash Wallet Number (shown on the storefront)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.bkashNumber}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, bkashNumber: e.target.value }))
                      }
                      placeholder="01711-000000"
                      className="w-full h-10 px-3 rounded-xl border border-gray-200 text-xs font-mono-num focus:outline-none focus:border-[#E2136E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Inside Dhaka Delivery Fee (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.insideDhakaFee}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          insideDhakaFee: Number(e.target.value),
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-gray-200 text-xs font-mono-num font-bold focus:outline-none focus:border-[#111827]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Outside Dhaka Delivery Fee (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.outsideDhakaFee}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          outsideDhakaFee: Number(e.target.value),
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-gray-200 text-xs font-mono-num font-bold focus:outline-none focus:border-[#111827]"
                    />
                  </div>
                </div>
              </section>

              <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-4 shadow-2xs">
                <div className="border-b border-gray-100 pb-3">
                  <h2 className="text-sm font-extrabold text-[#111111]">
                    Homepage Hero Banner Customization
                  </h2>
                  <p className="text-[11px] text-gray-500">
                    Customize Slide 1 headline, promotional subtext, and optional showcase image
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Hero Banner Headline
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.heroHeadline}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, heroHeadline: e.target.value }))
                      }
                      placeholder="সব কেনাকাটা এক ঠিকানায় — ফ্যাশন, গ্যাজেট ও হোম অ্যাপ্লায়েন্সে সর্বোচ্চ ৫০% ছাড়!"
                      className="w-full h-10 px-3 rounded-xl border border-gray-200 text-xs font-bold focus:outline-none focus:border-[#111827]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Hero Banner Subtext
                    </label>
                    <textarea
                      rows={2}
                      value={settingsDraft.heroSubtext}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, heroSubtext: e.target.value }))
                      }
                      className="w-full p-3 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-gray-700">
                      Hero Banner Image{' '}
                      <span className="text-gray-400 font-normal">
                        (leave empty to show default multi-category showcase on tablet/desktop)
                      </span>
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="url"
                        value={
                          settingsDraft.heroBannerImage.startsWith('data:')
                            ? ''
                            : settingsDraft.heroBannerImage
                        }
                        onChange={(e) =>
                          setSettingsDraft((prev) => ({
                            ...prev,
                            heroBannerImage: e.target.value,
                          }))
                        }
                        placeholder="https://example.com/hero-banner.png"
                        className="flex-1 min-w-[200px] h-10 px-3 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
                      />
                      <label className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-dashed border-gray-300 hover:border-[#E11D48] bg-[#FAFAFB] text-xs font-bold text-gray-700 hover:text-[#E11D48] cursor-pointer">
                        <i className="fa-solid fa-cloud-arrow-up text-xs" aria-hidden="true" />
                        <span>Upload Banner Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) =>
                            readImageFileAsDataUrl(e.target.files?.[0], (url) =>
                              setSettingsDraft((prev) => ({
                                ...prev,
                                heroBannerImage: url,
                              }))
                            )
                          }
                        />
                      </label>
                      {settingsDraft.heroBannerImage && (
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsDraft((prev) => ({ ...prev, heroBannerImage: '' }))
                          }
                          className="h-10 px-3 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:text-[#E11D48] cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    {settingsDraft.heroBannerImage && (
                      <div className="p-3 rounded-xl border border-gray-200 bg-gray-50 flex items-center gap-3">
                        <img
                          src={settingsDraft.heroBannerImage}
                          alt="Hero banner preview"
                          referrerPolicy="no-referrer"
                          onError={handleImageFallbackError}
                          className="w-24 h-16 rounded-lg object-contain bg-white border border-gray-100 p-1"
                        />
                        <span className="text-xs font-semibold text-gray-600">
                          Custom hero showcase image active on tablet &amp; desktop
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {settingsSavedNotice && (
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 px-3.5 py-2.5 rounded-xl">
                    <i className="fa-solid fa-circle-check text-sm" aria-hidden="true" />
                    <span>{settingsSavedNotice}</span>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onBackToStore}
                    className="px-4 py-2.5 rounded-xl border border-gray-200 hover:border-[#111827] text-xs font-bold text-[#111111] cursor-pointer"
                  >
                    View Live Store
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-extrabold shadow-xs cursor-pointer"
                  >
                    Save Store Settings
                  </button>
                </div>
              </section>
            </form>
          )}

          {/* ==================== TAB: PAYMENT GATEWAYS (standalone page) ==================== */}
          {activeTab === 'payment' && <AdminPaymentGatewaysPanel />}

          {/* ==================== TAB 6: CUSTOMERS MANAGEMENT ==================== */}
          {activeTab === 'customers' && (
            <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs">
              <div className="px-5 py-4 border-b border-gray-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#111111]">
                      Customers ({customers.length})
                    </h2>
                    <p className="text-[11px] text-gray-500">
                      Manage customer accounts, view order history, and block/unblock or delete users
                    </p>
                  </div>

                  {/* Customer Search & Refresh */}
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                      <i
                        className="fa-solid fa-magnifying-glass text-xs text-gray-400 absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        placeholder="Search by name, phone, email, district..."
                        className="w-full h-9 pl-8 pr-3 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#111827]"
                      />
                      {customerSearch && (
                        <button
                          type="button"
                          onClick={() => setCustomerSearch('')}
                          aria-label="Clear customer search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                        >
                          <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void fetchCustomers()}
                      disabled={isRefreshingOrders}
                      title="Refresh customers list"
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-gray-200 hover:border-[#111827] bg-white text-xs font-bold text-[#111111] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <i
                        className={`fa-solid fa-arrows-rotate text-xs ${
                          isRefreshingOrders ? 'fa-spin' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline">Refresh</span>
                    </button>
                  </div>
                </div>

                {/* Status/Filters */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {['All', ...['Active', 'Blocked']] .map((st) => {
                    const count =
                      st === 'All'
                        ? customers.length
                        : customers.filter((c) => c.isBlocked === (st === 'Blocked')).length;
                    const active = filterStatus === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setFilterStatus(st as 'All' | 'Active' | 'Blocked')}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                          active
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-[#F3F4F6] text-gray-700 border-gray-200 hover:border-gray-400'
                        }`}
                      >
                        {st} ({count})
                      </button>
                    );
                  })}
                </div>

                {/* Customers Table */}
                {isFetchingCustomers ? (
                  <div className="p-10 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500 mx-auto my-4" />
                    <p className="text-xs text-gray-500">Loading customers...</p>
                  </div>
                ) : customers.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <i
                      className="fa-solid fa-users text-3xl text-gray-300 mx-auto block"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-bold text-[#111111]">
                      No customers found
                    </p>
                    <p className="text-xs text-gray-500">
                      Customers will appear here after accounts are created or imported.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {customers.map((customer) => (
                      <div
                        key={customer.id}
                        className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start hover:bg-[#FAFAFB] transition-colors"
                      >
                        {/* Customer Info */}
                        <div className="lg:col-span-4 space-y-1">
                          <p className="text-sm font-medium text-[#111111] truncate">
                            {customer.name}
                          </p>
                          <p className="text-xs font-mono-num text-gray-600">
                            {customer.phone}
                          </p>
                          {customer.email && (
                            <p className="text-[11px] text-gray-500">
                              {customer.email}
                            </p>
                          )}
                          {customer.district && (
                            <p className="text-[11px] text-gray-400">
                              District: {customer.district}
                            </p>
                          )}
                        </div>

                        {/* Order Stats & Block Status */}
                        <div className="lg:col-span-4 space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">Orders:</span>
                            <span className="font-bold text-[#111D48] tabular-nums">
                              {customer.orderCount}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">Spent:</span>
                            <span className="font-bold text-[#E11D48] tabular-nums">
                              {formatBDT(customer.totalSpent)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${customer.isBlocked ? 'bg-red-500 text-white' : 'bg-amber-50 text-[#E11D48]'}`}>
                              {customer.isBlocked ? 'Blocked' : 'Active'}
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2.5">
                          {customer.isBlocked ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (adminSetCustomerBlocked && adminSecret) {
                                  void adminSetCustomerBlocked(adminSecret, customer.id, false);
                                  void fetchCustomers();
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-green-500 hover:border-[#111827] text-[11px] font-bold text-green-600 transition-colors cursor-pointer"
                            >
                              <i className="fa-solid fa-user-unlock text-xs" aria-hidden="true" />
                              Unblock
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (adminSetCustomerBlocked && adminSecret) {
                                  void adminSetCustomerBlocked(adminSecret, customer.id, true);
                                  void fetchCustomers();
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-red-500 hover:border-[#111827] text-[11px] font-bold text-red-600 transition-colors cursor-pointer"
                            >
                              <i className="fa-solid fa-user-lock text-xs" aria-hidden="true" />
                              Block
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openDeleteDialog(customer.id, customer.name)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-red-500 hover:border-[#111827] bg-white text-[11px] font-bold text-red-600 transition-colors cursor-pointer"
                          >
                            <i className="fa-solid fa-trash text-xs" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Action Bar / Pagination */}
                <div className="px-5 py-3 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  {isFetchingCustomers ? (
                    <p className="text-xs text-gray-500">Updating...</p>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => void fetchCustomers()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        <i className="fa-solid fa-rotate text-xs" aria-hidden="true" />
                        Refresh Customers
                      </button>
                    </>
                  )}

                  {/* Pagination */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-gray-500">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      className="px-2 py-1 rounded border border-gray-200 text-[10px] font-bold text-gray-400 hover:text-gray-700 cursor-pointer"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      className="px-2 py-1 rounded border border-gray-200 text-[10px] font-bold text-gray-400 hover:text-gray-700 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ==================== TAB: STORE PAGES ==================== */}
          {activeTab === 'pages' && (
            <AdminPagesPanel pages={appearance.pages} onChangePages={updatePages} />
          )}

          {/* ==================== TAB 5: APPEARANCE CUSTOMIZER ==================== */}
          {activeTab === 'appearance' && (
            <AdminAppearancePanel
              appearance={appearance}
              settings={settings}
              onSaveAppearance={updateAppearance}
              onResetAppearance={resetAppearance}
              onBackToStore={onBackToStore}
            />
          )}
        </main>
      </div>

      {/* Admin Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-4 right-4 z-50 bg-[#111827] text-white px-4 py-3 rounded-xl shadow-xl border border-white/10 flex items-center gap-3 text-xs font-semibold no-print">
          <i className="fa-solid fa-circle-check text-sm text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="max-w-[240px] truncate">{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-gray-400 hover:text-white cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Printable Cash Memo Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setInvoiceOrder(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px] no-print"
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Cash Memo Invoice #${invoiceOrder.orderId}`}
            className="cash-memo-printable relative z-10 w-full max-w-xl bg-white rounded-2xl border border-gray-200 shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto"
          >
            {/* Modal Action Bar (hidden during print) */}
            <div className="no-print px-5 py-3.5 border-b border-gray-200 bg-[#FAFAFB] flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#111111]">
                Cash Memo Preview · #{invoiceOrder.orderId}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-extrabold cursor-pointer"
                >
                  <i className="fa-solid fa-print text-xs" aria-hidden="true" />
                  <span>Print Cash Memo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceOrder(null)}
                  aria-label="Close invoice"
                  className="p-1.5 rounded-lg text-gray-500 hover:text-[#111111] hover:bg-gray-200 cursor-pointer"
                >
                  <i className="fa-solid fa-xmark text-base" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Printable Cash Memo Body */}
            <div className="p-6 sm:p-7 space-y-5 text-xs">
              <div className="flex items-start justify-between gap-4 border-b border-gray-200 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-[#111111]">
                    {settings.storeName}
                  </h2>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Bangladesh&apos;s Multi-Category Online Shopping Mall · 64 Districts COD
                  </p>
                  <p className="text-[11px] text-gray-600 mt-1 font-mono-num">
                    Hotline: {settings.helplineNumber}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 rounded bg-[#111111] text-white text-[10px] font-extrabold uppercase tracking-wider">
                    Cash Memo
                  </span>
                  <p className="font-extrabold font-mono-num text-sm text-[#111111] mt-1.5">
                    #{invoiceOrder.orderId}
                  </p>
                  <p className="text-[11px] text-gray-500">{invoiceOrder.createdAt}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F5F6F8] rounded-xl p-3.5">
                <div>
                  <p className="text-[10px] font-extrabold uppercase text-gray-400">
                    Billed &amp; Shipped To
                  </p>
                  <p className="font-bold text-[#111111] mt-1">{invoiceOrder.customerName}</p>
                  <p className="font-mono-num text-gray-700">{invoiceOrder.phone}</p>
                  <p className="text-gray-600 mt-0.5">
                    {invoiceOrder.address}, {invoiceOrder.district}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-[10px] font-extrabold uppercase text-gray-400">
                    Payment &amp; Status
                  </p>
                  <p className="font-bold text-[#111111] mt-1">
                    {invoiceOrder.paymentMethodTitle || 'Cash on Delivery (COD)'}
                  </p>
                  {invoiceOrder.bkashTrxId && (
                    <p className="font-mono-num text-[#E2136E] font-bold">
                      Sender: {invoiceOrder.bkashNumber || '—'} · TrxID: {invoiceOrder.bkashTrxId}
                    </p>
                  )}
                  {invoiceOrder.paymentEmail && (
                    <p className="font-mono-num text-[#111827] font-bold break-all">
                      Email: {invoiceOrder.paymentEmail}
                    </p>
                  )}
                  {invoiceOrder.paymentPhone && (
                    <p className="font-mono-num text-[#111827] font-bold">
                      Phone: {invoiceOrder.paymentPhone}
                    </p>
                  )}
                  <p className="text-gray-600 mt-0.5">
                    Order Status: <strong>{invoiceOrder.status}</strong>
                  </p>
                </div>
              </div>

              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-[10px] uppercase text-gray-500">
                    <th className="py-2 font-extrabold">Item</th>
                    <th className="py-2 font-extrabold text-center">Qty</th>
                    <th className="py-2 font-extrabold text-right">Unit Price</th>
                    <th className="py-2 font-extrabold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoiceOrder.items.map((item) => (
                    <tr key={`${item.product.id}-${item.selectedVariant || 'def'}`}>
                      <td className="py-2.5 pr-2">
                        <p className="font-bold text-[#111111]">{item.product.name}</p>
                        {item.selectedVariant && (
                          <p className="text-[10px] text-gray-500">{item.selectedVariant}</p>
                        )}
                      </td>
                      <td className="py-2.5 text-center font-bold tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-gray-700">
                        {formatBDT(item.product.price)}
                      </td>
                      <td className="py-2.5 text-right font-bold tabular-nums text-[#111111]">
                        {formatBDT(item.product.price * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-gray-200 pt-3 space-y-1.5">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-bold text-[#111111] tabular-nums">
                    {formatBDT(invoiceOrder.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>
                    Delivery (
                    {invoiceOrder.deliveryZone === 'inside-dhaka'
                      ? 'Inside Dhaka'
                      : 'Outside Dhaka'}
                    )
                  </span>
                  <span className="font-bold text-[#111111] tabular-nums">
                    {invoiceOrder.deliveryCharge === 0
                      ? 'FREE'
                      : formatBDT(invoiceOrder.deliveryCharge)}
                  </span>
                </div>
                {invoiceOrder.promoDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Coupon Discount</span>
                    <span className="font-bold tabular-nums">
                      -{formatBDT(invoiceOrder.promoDiscount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-extrabold text-[#111111] pt-2 border-t border-gray-200">
                  <span>Grand Total Payable</span>
                  <span className="text-[#E11D48] tabular-nums">
                    {formatBDT(invoiceOrder.total)}
                  </span>
                </div>
              </div>

              <p className="text-center text-[11px] text-gray-400 pt-2 border-t border-dashed border-gray-200">
                Thank you for shopping with {settings.storeName}! Please inspect your parcel before payment.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
