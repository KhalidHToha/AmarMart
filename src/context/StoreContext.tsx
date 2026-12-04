import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  APPEARANCE_STORAGE_KEY,
  computeThemeCssVariables,
  createOrderInStore,
  createPaymentGatewayId,
  createProductInStore,
  DEFAULT_APPEARANCE_SETTINGS,
  DEFAULT_PAYMENT_GATEWAYS,
  DEFAULT_STORE_SETTINGS,
  deleteProductFromStore,
  fetchOrders,
  fetchProducts,
  fetchStoreConfiguration,
  getLocalAppearanceSettings,
  getLocalOrders,
  getLocalProducts,
  getLocalStoreSettings,
  resetCatalogInStore,
  saveLocalAppearanceSettings,
  saveLocalOrders,
  saveLocalProducts,
  saveLocalStoreSettings,
  saveStoreSettingsToStore,
  searchOrdersInStore,
  seedDemoProductsToStore,
  updateOrderStatusInStore,
  updateProductInStore,
  updateProductStockInStore,
} from '../services/storeService';
import {
  AppearanceSettings,
  CartItem,
  CustomPage,
  OrderConfirmation,
  OrderStatus,
  PaymentGateway,
  Product,
  StoreSettings,
  UserSession,
} from '../types/store';

const CART_STORAGE_KEY = 'amarmart_cart_v1';
const WISHLIST_STORAGE_KEY = 'amarmart_wishlist_v1';
const USER_STORAGE_KEY = 'amarmart_user_v1';
const THEME_STORAGE_KEY = 'amarmart_theme';

export type ThemeMode = 'light' | 'dark';

interface StoreContextValue {
  products: Product[];
  orders: OrderConfirmation[];
  cart: CartItem[];
  wishlistIds: string[];
  compareIds: string[];
  user: UserSession | null;
  settings: StoreSettings;
  appearance: AppearanceSettings;
  theme: ThemeMode;
  isSupabaseConnected: boolean;
  isProductsDbEmpty: boolean;
  isSeedingProducts: boolean;
  isRefreshingOrders: boolean;
  toggleTheme: () => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
  dismissToast: () => void;
  setUser: (session: UserSession | null) => void;
  addToCart: (product: Product, variant?: string, quantity?: number) => void;
  updateCartQty: (productId: string, variant: string | undefined, delta: number) => void;
  removeCartItem: (productId: string, variant: string | undefined) => void;
  toggleWishlist: (productId: string) => void;
  clearWishlist: () => void;
  toggleCompare: (product: Product) => void;
  removeCompare: (productId: string) => void;
  clearCompare: () => void;
  completeOrder: (confirmation: OrderConfirmation) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  refreshOrders: () => Promise<void>;
  trackOrdersByQuery: (query: string) => Promise<OrderConfirmation[]>;
  addProduct: (product: Product) => void;
  updateProduct: (productId: string, patch: Partial<Product>) => void;
  updateProductStock: (productId: string, nextStock: number) => void;
  deleteProduct: (productId: string) => void;
  seedDemoProducts: () => Promise<void>;
  resetCatalog: () => void;
  updateSettings: (nextSettings: StoreSettings) => void;
  resetSettings: () => void;
  addPaymentGateway: (gateway: Omit<PaymentGateway, 'id'>) => void;
  updatePaymentGateway: (gateway: PaymentGateway) => void;
  deletePaymentGateway: (gatewayId: string) => void;
  togglePaymentGateway: (gatewayId: string) => void;
  /** Move a gateway in the checkout order. Negative delta moves it earlier. */
  movePaymentGateway: (gatewayId: string, delta: number) => void;
  /** Replace the full ordered list (bulk reorder from the admin dashboard). */
  replacePaymentGateways: (gateways: PaymentGateway[]) => void;
  updateAppearance: (
    nextAppearance: AppearanceSettings,
    settingsPatch?: Partial<StoreSettings>
  ) => void;
  resetAppearance: () => void;
  /** Replace the store pages list. Saves immediately; does not show a publish toast per keystroke. */
  updatePages: (nextPages: CustomPage[]) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(() => getLocalProducts());
  const [orders, setOrders] = useState<OrderConfirmation[]>(() => getLocalOrders());
  const [settings, setSettings] = useState<StoreSettings>(() => getLocalStoreSettings());
  const [appearance, setAppearance] = useState<AppearanceSettings>(() =>
    getLocalAppearanceSettings()
  );

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState<UserSession | null>(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isProductsDbEmpty, setIsProductsDbEmpty] = useState(false);
  const [isSeedingProducts, setIsSeedingProducts] = useState(false);
  const [isRefreshingOrders, setIsRefreshingOrders] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
      if (
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
      ) {
        return 'dark';
      }
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        if (!saved) {
          setTheme(e.matches ? 'dark' : 'light');
        }
      } catch {
        // ignore
      }
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Keep the browser tab icon in sync with the admin's favicon. Empty = the page's original icon.
  useEffect(() => {
    const head = document.head;
    let link = head.querySelector<HTMLLinkElement>('link[rel~="icon"][data-store-favicon]');
    if (!appearance.faviconUrl) {
      link?.remove();
      return;
    }
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      link.setAttribute('data-store-favicon', 'true');
      head.appendChild(link);
    }
    if (link.href !== appearance.faviconUrl) {
      link.href = appearance.faviconUrl;
    }
  }, [appearance.faviconUrl]);

  useEffect(() => {
    const vars = computeThemeCssVariables(appearance);
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--brand-primary', vars.primary);
    rootStyle.setProperty('--brand-primary-hover', vars.primaryHover);
    rootStyle.setProperty('--brand-accent-dark', vars.accentDark);
    rootStyle.setProperty('--brand-button', vars.button);
    rootStyle.setProperty('--store-font', vars.fontStack);
    saveLocalAppearanceSettings(appearance);
  }, [appearance]);

  useEffect(() => {
    let active = true;
    fetchProducts().then((result) => {
      if (active) {
        setProducts(result.products);
        setIsProductsDbEmpty(result.isDatabaseEmpty);
      }
    });
    fetchOrders().then((loaded) => {
      if (active) setOrders(loaded);
    });
    fetchStoreConfiguration().then(({ settings: loadedSettings, appearance: loadedAppearance }) => {
      if (active) {
        setSettings(loadedSettings);
        setAppearance(loadedAppearance);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveLocalProducts(products);
  }, [products]);

  useEffect(() => {
    saveLocalOrders(orders);
  }, [orders]);

  useEffect(() => {
    saveLocalStoreSettings(settings);
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota error
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage quota error
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'amarmart_products_v3') setProducts(getLocalProducts());
      if (e.key === 'amarmart_orders_v1') setOrders(getLocalOrders());
      if (e.key === 'amarmart_settings_v2') setSettings(getLocalStoreSettings());
      if (e.key === APPEARANCE_STORAGE_KEY) setAppearance(getLocalAppearanceSettings());
      if (e.key === THEME_STORAGE_KEY && (e.newValue === 'dark' || e.newValue === 'light')) {
        setTheme(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  const addToCart = useCallback(
    (product: Product, variant?: string, quantity: number = 1) => {
      const liveProduct = products.find((p) => p.id === product.id) || product;
      if (liveProduct.stock <= 0 || !liveProduct.inStock) {
        showToast(`"${product.name}" is currently out of stock.`);
        return;
      }

      const resolvedVariant = variant || product.variants?.[0];
      setCart((prev) => {
        const existingIdx = prev.findIndex(
          (item) => item.product.id === product.id && item.selectedVariant === resolvedVariant
        );
        if (existingIdx > -1) {
          const nextQty = Math.min(liveProduct.stock, prev[existingIdx].quantity + quantity);
          const updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            quantity: nextQty,
          };
          return updated;
        }
        return [
          ...prev,
          { product, quantity: Math.min(liveProduct.stock, quantity), selectedVariant: resolvedVariant },
        ];
      });
      showToast(`Added ${quantity > 1 ? `${quantity}× ` : ''}"${product.name}" to cart`);
    },
    [products, showToast]
  );

  const updateCartQty = useCallback(
    (productId: string, variant: string | undefined, delta: number) => {
      const liveStock = products.find((p) => p.id === productId)?.stock ?? 10;
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.product.id === productId && item.selectedVariant === variant) {
              const nextQty =
                delta > 0 ? Math.min(liveStock, item.quantity + delta) : item.quantity + delta;
              return { ...item, quantity: nextQty };
            }
            return item;
          })
          .filter((item) => item.quantity > 0)
      );
    },
    [products]
  );

  const removeCartItem = useCallback((productId: string, variant: string | undefined) => {
    setCart((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.selectedVariant === variant))
    );
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const exists = wishlistIds.includes(productId);
      setWishlistIds((prev) =>
        exists ? prev.filter((id) => id !== productId) : [...prev, productId]
      );
      const prod = products.find((p) => p.id === productId);
      if (prod) {
        showToast(
          exists ? `Removed "${prod.name}" from wishlist` : `Saved "${prod.name}" to wishlist`
        );
      }
    },
    [products, wishlistIds, showToast]
  );

  const clearWishlist = useCallback(() => {
    setWishlistIds([]);
    showToast('Wishlist cleared');
  }, [showToast]);

  const toggleCompare = useCallback(
    (product: Product) => {
      const exists = compareIds.includes(product.id);
      if (exists) {
        setCompareIds((prev) => prev.filter((id) => id !== product.id));
        showToast(`Removed "${product.name}" from compare`);
        return;
      }
      if (compareIds.length >= 3) {
        showToast('You can compare up to 3 products at a time.');
        return;
      }
      setCompareIds((prev) => [...prev, product.id]);
      showToast(`Added "${product.name}" to compare (${compareIds.length + 1}/3)`);
    },
    [compareIds, showToast]
  );

  const removeCompare = useCallback((productId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== productId));
  }, []);

  const clearCompare = useCallback(() => {
    setCompareIds([]);
  }, []);

  const completeOrder = useCallback((confirmation: OrderConfirmation) => {
    setOrders((prev) => [confirmation, ...prev]);
    setCart([]);
    void createOrderInStore(confirmation).then((result) => {
      if (!result.ok) showToast(`Order save failed: ${result.message ?? 'not saved to database.'}`);
    });

    const qtyByProductId = new Map<string, number>();
    for (const item of confirmation.items) {
      qtyByProductId.set(
        item.product.id,
        (qtyByProductId.get(item.product.id) || 0) + item.quantity
      );
    }

    if (qtyByProductId.size > 0) {
      setProducts((prev) =>
        prev.map((prod) => {
          const orderedQty = qtyByProductId.get(prod.id);
          if (!orderedQty) return prod;
          const nextStock = Math.max(0, prod.stock - orderedQty);
          void updateProductStockInStore(prod.id, nextStock).then((result) => {
            if (!result.ok) showToast(`Stock sync failed for "${prod.name}"`);
          });
          return {
            ...prod,
            stock: nextStock,
            inStock: nextStock > 0,
          };
        })
      );
    }
  }, []);

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setOrders((prev) => prev.map((o) => (o.orderId === orderId ? { ...o, status } : o)));
      void updateOrderStatusInStore(orderId, status).then((result) => {
        if (!result.ok) showToast(`Status save failed: ${result.message ?? 'not saved to database.'}`);
      });
      showToast(`Order #${orderId} marked as ${status}`);
    },
    [showToast]
  );

  const refreshOrders = useCallback(async () => {
    setIsRefreshingOrders(true);
    try {
      const loaded = await fetchOrders();
      setOrders(loaded);
    } finally {
      setIsRefreshingOrders(false);
    }
  }, []);

  const trackOrdersByQuery = useCallback(
    async (query: string): Promise<OrderConfirmation[]> => {
      const clean = query.trim().replace(/^#/, '').toLowerCase();
      if (!clean) return [];
      const remoteOrLocal = await searchOrdersInStore(query);
      const inMemoryMatches = orders.filter(
        (o) =>
          o.orderId.toLowerCase().includes(clean) ||
          o.phone.toLowerCase().includes(clean)
      );
      const seen = new Set(remoteOrLocal.map((o) => o.orderId));
      const merged = [...remoteOrLocal];
      for (const ord of inMemoryMatches) {
        if (!seen.has(ord.orderId)) {
          merged.push(ord);
        }
      }
      return merged;
    },
    [orders]
  );

  const addProduct = useCallback(
    (newProduct: Product) => {
      setProducts((prev) => [newProduct, ...prev]);
      setIsProductsDbEmpty(false);
      void createProductInStore(newProduct).then((result) => {
        if (result.ok) {
          showToast(`Saved "${newProduct.name}" to Supabase`);
        } else {
          console.error('[StoreContext] addProduct: database write failed', result.message);
          showToast(`Save failed: ${result.message ?? 'Product was not saved to the database.'}`);
        }
      });
    },
    [showToast]
  );

  const updateProduct = useCallback(
    (productId: string, patch: Partial<Product>) => {
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== productId) return p;
          const nextStock =
            typeof patch.stock === 'number' ? Math.max(0, patch.stock) : p.stock;
          const nextPrice =
            typeof patch.price === 'number' && patch.price > 0 ? patch.price : p.price;
          const nextOriginalPrice =
            typeof patch.originalPrice === 'number' && patch.originalPrice > 0
              ? Math.max(nextPrice, patch.originalPrice)
              : Math.max(nextPrice, p.originalPrice);
          const nextDiscount =
            typeof patch.discountPercent === 'number'
              ? patch.discountPercent
              : nextOriginalPrice > nextPrice
              ? Math.round(((nextOriginalPrice - nextPrice) / nextOriginalPrice) * 100)
              : 0;
          const updated: Product = {
            ...p,
            ...patch,
            price: nextPrice,
            originalPrice: nextOriginalPrice,
            discountPercent: nextDiscount,
            stock: nextStock,
            inStock: nextStock > 0,
          };
          void updateProductInStore(updated).then((result) => {
            if (!result.ok) showToast(`Save failed: ${result.message ?? 'Product change not saved.'}`);
          });
          return updated;
        })
      );
      showToast('Product updated on storefront');
    },
    [showToast]
  );

  const updateProductStock = useCallback(
    (productId: string, nextStock: number) => {
      const safeStock = Math.max(0, nextStock);
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, stock: safeStock, inStock: safeStock > 0 } : p
        )
      );
      void updateProductStockInStore(productId, safeStock).then((result) => {
        if (!result.ok) showToast(`Stock save failed: ${result.message ?? 'not saved to database.'}`);
      });
      showToast(
        safeStock === 0 ? 'Product marked as Out of Stock' : `Stock updated to ${safeStock}`
      );
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setWishlistIds((prev) => prev.filter((id) => id !== productId));
      setCompareIds((prev) => prev.filter((id) => id !== productId));
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      void deleteProductFromStore(productId).then((result) => {
        if (!result.ok) showToast(`Delete failed: ${result.message ?? 'Product not deleted.'}`);
      });
      showToast('Product removed from storefront');
    },
    [showToast]
  );

  const seedDemoProducts = useCallback(async () => {
    setIsSeedingProducts(true);
    try {
      const result = await seedDemoProductsToStore();
      setProducts(result.products);
      if (result.ok) {
        setIsProductsDbEmpty(false);
        showToast(`Seeded ${result.products.length} demo products to Supabase!`);
      } else {
        showToast(result.errorMessage || 'Using local demo products');
      }
    } finally {
      setIsSeedingProducts(false);
    }
  }, [showToast]);

  const resetCatalog = useCallback(() => {
    void resetCatalogInStore().then(({ products: restored, write }) => {
      setProducts(restored);
      setIsProductsDbEmpty(false);
      if (write.ok) {
        showToast('Default product catalog restored');
      } else {
        showToast(`Reset failed: ${write.message ?? 'catalog not restored in database.'}`);
      }
    });
  }, [showToast]);

  const updateSettings = useCallback(
    (nextSettings: StoreSettings) => {
      // Gateways are managed by their own actions; never let a settings-form save clobber them.
      const merged = { ...nextSettings, paymentGateways: settings.paymentGateways };
      setSettings(merged);
      void saveStoreSettingsToStore(merged, appearance);
      showToast('Storefront settings saved & live');
    },
    [appearance, settings.paymentGateways, showToast]
  );

  const resetSettings = useCallback(() => {
    const defaults = { ...DEFAULT_STORE_SETTINGS, paymentGateways: DEFAULT_PAYMENT_GATEWAYS };
    setSettings(defaults);
    void saveStoreSettingsToStore(defaults, appearance);
    showToast('Storefront settings restored to defaults');
  }, [appearance, showToast]);

  const persistGateways = useCallback(
    (nextGateways: PaymentGateway[], message: string) => {
      const nextSettings = { ...settings, paymentGateways: nextGateways };
      setSettings(nextSettings);
      void saveStoreSettingsToStore(nextSettings, appearance);
      showToast(message);
    },
    [settings, appearance, showToast]
  );

  const addPaymentGateway = useCallback(
    (gateway: Omit<PaymentGateway, 'id'>) => {
      const created: PaymentGateway = { ...gateway, id: createPaymentGatewayId() };
      persistGateways([...settings.paymentGateways, created], `Payment method "${created.title}" added`);
    },
    [settings.paymentGateways, persistGateways]
  );

  const updatePaymentGateway = useCallback(
    (gateway: PaymentGateway) => {
      persistGateways(
        settings.paymentGateways.map((g) => (g.id === gateway.id ? gateway : g)),
        `Payment method "${gateway.title}" updated`
      );
    },
    [settings.paymentGateways, persistGateways]
  );

  const deletePaymentGateway = useCallback(
    (gatewayId: string) => {
      const removed = settings.paymentGateways.find((g) => g.id === gatewayId);
      persistGateways(
        settings.paymentGateways.filter((g) => g.id !== gatewayId),
        `Payment method "${removed?.title ?? 'method'}" deleted`
      );
    },
    [settings.paymentGateways, persistGateways]
  );

  const movePaymentGateway = useCallback(
    (gatewayId: string, delta: number) => {
      const index = settings.paymentGateways.findIndex((g) => g.id === gatewayId);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= settings.paymentGateways.length) return;
      const next = [...settings.paymentGateways];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      persistGateways(next, `Moved "${moved.title}" to position ${target + 1}`);
    },
    [settings.paymentGateways, persistGateways]
  );

  const replacePaymentGateways = useCallback(
    (gateways: PaymentGateway[]) => {
      persistGateways(gateways, 'Payment method order updated');
    },
    [persistGateways]
  );

  const togglePaymentGateway = useCallback(
    (gatewayId: string) => {
      let toggledTitle = '';
      const next = settings.paymentGateways.map((g) => {
        if (g.id !== gatewayId) return g;
        toggledTitle = g.title;
        return { ...g, enabled: !g.enabled };
      });
      const nowEnabled = next.find((g) => g.id === gatewayId)?.enabled;
      persistGateways(
        next,
        `"${toggledTitle}" ${nowEnabled ? 'enabled' : 'disabled'} at checkout`
      );
    },
    [settings.paymentGateways, persistGateways]
  );

  const updateAppearance = useCallback(
    (nextAppearance: AppearanceSettings, settingsPatch?: Partial<StoreSettings>) => {
      setAppearance(nextAppearance);
      const mergedSettings = settingsPatch ? { ...settings, ...settingsPatch } : settings;
      if (settingsPatch) {
        setSettings(mergedSettings);
      }
      void saveStoreSettingsToStore(mergedSettings, nextAppearance);
      showToast('Appearance published & live on storefront');
    },
    [settings, showToast]
  );

  const resetAppearance = useCallback(() => {
    setAppearance(DEFAULT_APPEARANCE_SETTINGS);
    void saveStoreSettingsToStore(settings, DEFAULT_APPEARANCE_SETTINGS);
    showToast('Appearance reset to default theme');
  }, [settings, showToast]);

  const updatePages = useCallback(
    (nextPages: CustomPage[]) => {
      // Compute the next value outside the state updater so the save runs once, not per StrictMode pass.
      const nextAppearance: AppearanceSettings = { ...appearance, pages: nextPages };
      setAppearance(nextAppearance);
      void saveStoreSettingsToStore(settings, nextAppearance);
    },
    [appearance, settings]
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        orders,
        cart,
        wishlistIds,
        compareIds,
        user,
        settings,
        appearance,
        theme,
        isSupabaseConnected: isSupabaseConfigured,
        isProductsDbEmpty,
        isSeedingProducts,
        isRefreshingOrders,
        toggleTheme,
        toastMessage,
        showToast,
        dismissToast,
        setUser,
        addToCart,
        updateCartQty,
        removeCartItem,
        toggleWishlist,
        clearWishlist,
        toggleCompare,
        removeCompare,
        clearCompare,
        completeOrder,
        updateOrderStatus,
        refreshOrders,
        trackOrdersByQuery,
        addProduct,
        updateProduct,
        updateProductStock,
        deleteProduct,
        seedDemoProducts,
        resetCatalog,
        updateSettings,
        resetSettings,
        addPaymentGateway,
        updatePaymentGateway,
        deletePaymentGateway,
        togglePaymentGateway,
        movePaymentGateway,
        replacePaymentGateways,
        updateAppearance,
        updatePages,
        resetAppearance,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = (): StoreContextValue => {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
};
