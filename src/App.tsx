import { useEffect, useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { CategoryCatalogView } from './components/CategoryCatalogView';
import { CheckoutPage } from './components/CheckoutPage';
import { CompareModal } from './components/CompareModal';
import { FeaturedCategories } from './components/FeaturedCategories';
import { FlashSaleSection } from './components/FlashSaleSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { MidPromoBanner } from './components/MidPromoBanner';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Navbar } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { ProductRowSection } from './components/ProductRowSection';
import { QuickViewModal } from './components/QuickViewModal';
import { TrackOrderModal } from './components/TrackOrderModal';
import { WhyChooseUs } from './components/WhyChooseUs';
import { WishlistDrawer } from './components/WishlistDrawer';
import { useStore } from './context/StoreContext';
import { FEATURED_CATEGORIES } from './data/catalog';
import { CustomPageView } from './components/CustomPageView';
import { SingleProductPage } from './components/SingleProductPage';
import { CustomerAccountPage } from './components/CustomerAccountPage';
import { AccountTab, CategoryTile, HomepageSectionKey, Product } from './types/store';
import { fetchAdminCustomers, setCustomerBlocked, deleteCustomer } from './services/storeService';

interface ActiveCategoryFilter {
  key: string;
  label: string;
  initialBrand?: string;
}

type AppRoute = 'home' | 'checkout' | 'admin' | 'page' | 'product' | 'account' | 'account-login';

/** Customer account tab from the URL query (?tab=profile|orders|wishlist). */
const accountTabFromSearch = (search: string): AccountTab => {
  const tab = new URLSearchParams(search).get('tab');
  return tab === 'orders' || tab === 'wishlist' ? tab : 'profile';
};

/** Returns the slug for /page/:slug, or null when the path is not a store page. */
const pageSlugFromPath = (pathname: string): string | null => {
  const match = pathname.match(/^\/page\/([a-z0-9-]+)\/?$/i);
  return match ? match[1].toLowerCase() : null;
};

/** Returns the key (slug or ID) for /product/:key, or null when the path is not a product page. */
const productKeyFromPath = (pathname: string): string | null => {
  const match = pathname.match(/^\/product\/([a-z0-9_-]+)\/?$/i);
  return match ? match[1] : null;
};

const resolveRouteFromPath = (pathname: string): AppRoute => {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/checkout') return 'checkout';
  if (clean === '/admin') return 'admin';
  if (clean === '/account/login') return 'account-login';
  if (clean === '/account') return 'account';
  if (pageSlugFromPath(pathname)) return 'page';
  if (productKeyFromPath(pathname)) return 'product';
  return 'home';
};

export default function App() {
  const {
    products,
    orders,
    cart,
    wishlistIds,
    compareIds,
    user,
    customer,
    settings,
    appearance,
    toastMessage,
    showToast,
    dismissToast,
    logoutCustomerAccount,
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
    addProduct,
    updateProduct,
    updateProductStock,
    deleteProduct,
    resetCatalog,
    updateSettings,
    resetSettings,
  } = useStore();

  const [route, setRoute] = useState<AppRoute>(() =>
    resolveRouteFromPath(window.location.pathname)
  );
  // Slug of the open store page (only meaningful when route === 'page').
  const [pageSlug, setPageSlug] = useState<string | null>(() =>
    pageSlugFromPath(window.location.pathname)
  );
  // Slug or ID of the open product page (only meaningful when route === 'product').
  const [productKey, setProductKey] = useState<string | null>(() =>
    productKeyFromPath(window.location.pathname)
  );
  // Active tab of the customer account area (only meaningful when route === 'account').
  const [accountTab, setAccountTab] = useState<AccountTab>(() =>
    accountTabFromSearch(window.location.search)
  );
  const [activeCategory, setActiveCategory] = useState<ActiveCategoryFilter | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [trackOrderOpen, setTrackOrderOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [quickPreviewProduct, setQuickPreviewProduct] = useState<Product | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRouteFromPath(window.location.pathname));
      setPageSlug(pageSlugFromPath(window.location.pathname));
      setProductKey(productKeyFromPath(window.location.pathname));
      setAccountTab(accountTabFromSearch(window.location.search));
      // Back from /account/login closes the modal; forward into it reopens it.
      setAuthOpen(window.location.pathname === '/account/login');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const brand = settings.storeName.trim() || 'AmarMart';
    document.title = `${brand} — Fashion, Gadgets, Home & Organic Essentials in Bangladesh`;
  }, [settings.storeName]);

  const navigateTo = (target: AppRoute) => {
    const targetPath =
      target === 'checkout'
        ? '/checkout'
        : target === 'admin'
        ? '/admin'
        : target === 'account'
        ? '/account'
        : target === 'account-login'
        ? '/account/login'
        : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(target);
    setPageSlug(null);
    setProductKey(null);
    setAuthOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Opens a store page at /page/:slug. */
  const openStorePage = (slug: string) => {
    const path = `/page/${slug}`;
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setActiveCategory(null);
    setPageSlug(slug);
    setProductKey(null);
    setRoute('page');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Opens the customer account at /account?tab=... (logged-in customers only). */
  const openAccount = (tab: AccountTab) => {
    const path = `/account?tab=${tab}`;
    if (window.location.pathname + window.location.search !== path) {
      window.history.pushState({}, '', path);
    }
    setActiveCategory(null);
    setAccountTab(tab);
    setRoute('account');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  /** Opens the login/register view at /account/login. Shareable; closes back to the store. */
  const openLoginPage = () => {
    if (window.location.pathname !== '/account/login') {
      window.history.pushState({}, '', '/account/login');
    }
    setAuthOpen(true);
    setRoute('account-login');
  };

  /**
   * Opens the dedicated product page at /product/:slug. The URL is pushed so it can be
   * copied and shared, and Back returns to the listing the customer came from.
   */
  const openProductPage = (product: Product) => {
    const key = product.slug ?? product.id;
    const path = `/product/${key}`;
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setQuickViewProduct(null);
    setQuickPreviewProduct(null);
    setProductKey(key);
    setRoute('product');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const scrollToSection = (sectionId: string) => {
    if (route !== 'home' || activeCategory !== null) {
      setActiveCategory(null);
      navigateTo('home');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBuyNow = (product: Product, variant?: string, quantity: number = 1) => {
    addToCart(product, variant, quantity);
    navigateTo('checkout');
  };

  const handleOpenCategory = (categoryKey: string, label: string, initialBrand?: string) => {
    setSearchQuery('');
    setActiveCategory({ key: categoryKey, label, initialBrand });
    navigateTo('home');
  };

  const handleSelectCategoryTile = (tile: CategoryTile) => {
    handleOpenCategory(tile.categoryKey, tile.label);
  };

  // Hidden (is_active = false) products never reach customers. Admin views still use `products`.
  const storefrontProducts = useMemo(() => products.filter((p) => p.isActive !== false), [products]);

  const flashSaleProducts = useMemo(
    () => storefrontProducts.filter((p) => p.section === 'flash-sale'),
    [storefrontProducts]
  );
  const trendingFashionProducts = useMemo(
    () => storefrontProducts.filter((p) => p.section === 'trending-fashion'),
    [storefrontProducts]
  );
  const smartGadgetsProducts = useMemo(
    () => storefrontProducts.filter((p) => p.section === 'smart-gadgets'),
    [storefrontProducts]
  );
  const homeLifestyleProducts = useMemo(
    () => storefrontProducts.filter((p) => p.section === 'home-lifestyle'),
    [storefrontProducts]
  );
  const essentialsBeautyProducts = useMemo(
    () => storefrontProducts.filter((p) => p.section === 'essentials-beauty'),
    [storefrontProducts]
  );

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

  const compareProducts = useMemo(
    () =>
      compareIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p)),
    [products, compareIds]
  );

  const searchFilteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return storefrontProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subCategory.toLowerCase().includes(q) ||
        (p.categoryKey && p.categoryKey.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q))
    );
  }, [storefrontProducts, searchQuery]);

  const totalCartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const mobileActiveTab: 'home' | 'categories' | 'cart' | 'account' | 'wishlist' = cartOpen
    ? 'cart'
    : route === 'account' || route === 'account-login'
    ? 'account'
    : wishlistOpen
    ? 'wishlist'
    : activeCategory
    ? 'categories'
    : 'home';

  // Shared storefront overlays (cart, wishlist, product, auth, compare, track order).
  // Rendered by both the home and store-page routes so every page behaves the same.
  const storefrontOverlays = (
    <>
      {/* Slide-over Cart Drawer */}
      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onProceedToCheckout={() => {
          setCartOpen(false);
          navigateTo('checkout');
        }}
      />
      
      {/* Wishlist Drawer */}
      <WishlistDrawer
        isOpen={wishlistOpen}
        products={wishlistProducts}
        onClose={() => setWishlistOpen(false)}
        onRemove={(id) => toggleWishlist(id)}
        onClearAll={clearWishlist}
        onMoveToCart={(p) => {
          addToCart(p);
          setWishlistOpen(false);
          setCartOpen(true);
        }}
        onViewProduct={(p) => setQuickViewProduct(p)}
      />
      
      {/* Track Order Modal */}
      <TrackOrderModal
        isOpen={trackOrderOpen}
        orders={orders}
        onClose={() => setTrackOrderOpen(false)}
      />
      
      {/* Product Details View Modal */}
      <ProductModal
        product={quickViewProduct}
        isWishlisted={quickViewProduct ? wishlistIds.includes(quickViewProduct.id) : false}
        onClose={() => setQuickViewProduct(null)}
        onToggleWishlist={toggleWishlist}
        onAddToCart={addToCart}
        onBuyNow={handleBuyNow}
      />
      
      {/* Lightweight Quick View Modal (Eye Button) */}
      <QuickViewModal
        product={quickPreviewProduct}
        onClose={() => setQuickPreviewProduct(null)}
        onAddToCart={addToCart}
        onOpenFullDetails={(p) => setQuickViewProduct(p)}
      />
      
      {/* Side-by-Side Product Compare Modal */}
      <CompareModal
        isOpen={compareOpen}
        products={compareProducts}
        onClose={() => setCompareOpen(false)}
        onRemoveProduct={removeCompare}
        onAddToCart={(p) => addToCart(p)}
        onClearAll={() => {
          clearCompare();
          setCompareOpen(false);
        }}
      />
      
      {/* Auth Modal */}
      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
      
    </>
  );

  if (route === 'admin') {
    // Use VITE_ADMIN_SECRET from environment variables, with safe fallback
    const adminSecret = import.meta.env.VITE_ADMIN_SECRET || 'admin123';
    return (
      <AdminDashboard
        orders={orders}
        products={products}
        settings={settings}
        onUpdateOrderStatus={updateOrderStatus}
        onAddProduct={addProduct}
        onUpdateProduct={updateProduct}
        onUpdateProductStock={updateProductStock}
        onDeleteProduct={deleteProduct}
        onResetCatalog={resetCatalog}
        onUpdateSettings={updateSettings}
        onResetSettings={resetSettings}
        adminSecret={adminSecret}
        adminFetchCustomers={fetchAdminCustomers}
        adminSetCustomerBlocked={setCustomerBlocked}
        adminDeleteCustomer={deleteCustomer}
        refreshOrders={refreshOrders}
        onBackToStore={() => {
          setActiveCategory(null);
          navigateTo('home');
        }}
      />
    );
  }

  if (route === 'product') {
    return (
      <div className="storefront-shell min-h-screen flex flex-col bg-[#FAF8F9] dark:bg-[#09090B] text-[#111111] dark:text-[#FAFAFA] pb-20 md:pb-0 transition-colors">
        <Navbar
          products={storefrontProducts}
          cartCount={totalCartCount}
          wishlistCount={wishlistIds.length}
          user={user}
          searchQuery={searchQuery}
          onOpenCart={() => setCartOpen(true)}
          onOpenWishlist={() => setWishlistOpen(true)}
          onOpenTrackOrder={() => setTrackOrderOpen(true)}
          onOpenAuth={openLoginPage}
          onOpenAccount={openAccount}
          onLogout={logoutCustomerAccount}
          onNavigateHome={() => {
            setSearchQuery('');
            setActiveCategory(null);
            navigateTo('home');
          }}
          onNavigateSection={scrollToSection}
          onSelectNavCategory={handleOpenCategory}
          onSelectProduct={(p) => openProductPage(p)}
          onApplySearch={(q) => {
            setSearchQuery(q);
            if (q.trim()) {
              setActiveCategory(null);
              navigateTo('home');
            }
          }}
          onOpenPage={openStorePage}
        />

        <SingleProductPage
          productKey={productKey}
          products={storefrontProducts}
          wishlistIds={wishlistIds}
          compareIds={compareIds}
          onToggleWishlist={toggleWishlist}
          onToggleCompare={toggleCompare}
          onAddToCart={addToCart}
          onBuyNow={handleBuyNow}
          onOpenProductPage={openProductPage}
          onOpenCategory={handleOpenCategory}
          onBackToHome={() => navigateTo('home')}
          onQuickPreview={(p) => setQuickPreviewProduct(p)}
        />

        <Footer
          onNavigateSection={scrollToSection}
          onGoToCheckout={() => navigateTo('checkout')}
          onOpenTrackOrder={() => setTrackOrderOpen(true)}
          onOpenAdmin={() => navigateTo('admin')}
          onOpenPage={openStorePage}
        />

        {storefrontOverlays}
      </div>
    );
  }

  if (route === 'account' || route === 'account-login') {
    return (
      <div className="storefront-shell min-h-screen flex flex-col bg-[#FAF8F9] dark:bg-[#09090B] text-[#111111] dark:text-[#FAFAFA] pb-20 md:pb-0 transition-colors">
        <Navbar
          products={storefrontProducts}
          cartCount={totalCartCount}
          wishlistCount={wishlistIds.length}
          user={user}
          searchQuery={searchQuery}
          onOpenCart={() => setCartOpen(true)}
          onOpenWishlist={() => setWishlistOpen(true)}
          onOpenTrackOrder={() => setTrackOrderOpen(true)}
          onOpenAuth={openLoginPage}
          onOpenAccount={openAccount}
          onLogout={logoutCustomerAccount}
          onNavigateHome={() => {
            setSearchQuery('');
            setActiveCategory(null);
            navigateTo('home');
          }}
          onNavigateSection={scrollToSection}
          onSelectNavCategory={handleOpenCategory}
          onSelectProduct={(p) => openProductPage(p)}
          onApplySearch={(q) => {
            setSearchQuery(q);
            if (q.trim()) {
              setActiveCategory(null);
              navigateTo('home');
            }
          }}
          onOpenPage={openStorePage}
        />

        {route === 'account' ? (
          <CustomerAccountPage
            tab={accountTab}
            onChangeTab={(tab) => openAccount(tab)}
            onOpenProductPage={openProductPage}
            onBackToHome={() => navigateTo('home')}
            onOpenLogin={openLoginPage}
          />
        ) : (
          <main className="flex-1 w-full">
            <div className="max-w-[560px] mx-auto px-4 py-16 text-center space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#E11D48]">Customer account</p>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#111111] dark:text-white">Log in or create an account</h1>
              <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">Use the form to continue. You can always shop as a guest.</p>
              <button type="button" onClick={() => navigateTo('home')} className="mt-2 px-6 py-3 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] text-xs font-bold uppercase tracking-wider text-[#111111] dark:text-white cursor-pointer hover:bg-[#FAF8F9] dark:hover:bg-[#141417] transition-colors">
                Back to store
              </button>
            </div>
          </main>
        )}

        <Footer
          onNavigateSection={scrollToSection}
          onGoToCheckout={() => navigateTo('checkout')}
          onOpenTrackOrder={() => setTrackOrderOpen(true)}
          onOpenAdmin={() => navigateTo('admin')}
          onOpenPage={openStorePage}
        />

        {storefrontOverlays}
      </div>
    );
  }

  if (route === 'page') {
    return (
      <div className="storefront-shell min-h-screen flex flex-col bg-[#FAF8F9] dark:bg-[#09090B] text-[#111111] dark:text-[#FAFAFA] pb-20 md:pb-0 transition-colors">
        <Navbar
          products={storefrontProducts}
          cartCount={totalCartCount}
          wishlistCount={wishlistIds.length}
          user={user}
          searchQuery={searchQuery}
          onOpenCart={() => setCartOpen(true)}
          onOpenWishlist={() => setWishlistOpen(true)}
          onOpenTrackOrder={() => setTrackOrderOpen(true)}
          onOpenAuth={openLoginPage}
          onOpenAccount={openAccount}
          onLogout={logoutCustomerAccount}
          onNavigateHome={() => {
            setSearchQuery('');
            setActiveCategory(null);
            navigateTo('home');
          }}
          onNavigateSection={scrollToSection}
          onSelectNavCategory={handleOpenCategory}
          onSelectProduct={(p) => setQuickViewProduct(p)}
          onApplySearch={(q) => {
            setSearchQuery(q);
            if (q.trim()) {
              setActiveCategory(null);
              navigateTo('home');
            }
          }}
          onOpenPage={openStorePage}
        />

        <CustomPageView slug={pageSlug} onBackToHome={() => navigateTo('home')} />

        <Footer
          onNavigateSection={scrollToSection}
          onGoToCheckout={() => navigateTo('checkout')}
          onOpenTrackOrder={() => setTrackOrderOpen(true)}
          onOpenAdmin={() => navigateTo('admin')}
          onOpenPage={openStorePage}
        />

        {storefrontOverlays}
      </div>
    );
  }

  return (
    <div className="storefront-shell min-h-screen flex flex-col bg-[#FAF8F9] dark:bg-[#09090B] text-[#111111] dark:text-[#FAFAFA] pb-20 md:pb-0 transition-colors">
      <Navbar
        products={storefrontProducts}
        cartCount={totalCartCount}
        wishlistCount={wishlistIds.length}
        user={user}
        searchQuery={searchQuery}
        onOpenCart={() => setCartOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenTrackOrder={() => setTrackOrderOpen(true)}
        onOpenAuth={openLoginPage}
          onOpenAccount={openAccount}
        onLogout={logoutCustomerAccount}
        onNavigateHome={() => {
          setSearchQuery('');
          setActiveCategory(null);
          navigateTo('home');
        }}
        onNavigateSection={scrollToSection}
        onSelectNavCategory={handleOpenCategory}
        onSelectProduct={(p) => setQuickViewProduct(p)}
        onApplySearch={(q) => {
          setSearchQuery(q);
          if (q.trim()) {
            setActiveCategory(null);
            if (route !== 'home') {
              navigateTo('home');
            }
          }
        }}
        onOpenPage={openStorePage}
      />

      {route === 'checkout' ? (
        <CheckoutPage
          items={cart}
          onUpdateQty={updateCartQty}
          onRemoveItem={removeCartItem}
          onBackToStore={() => {
            setActiveCategory(null);
            navigateTo('home');
          }}
          onOrderComplete={completeOrder}
        />
      ) : searchQuery.trim().length > 0 ? (
        /* Real-Time Search Results View */
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 md:py-12">
          <div className="bg-white dark:bg-[#141417] rounded-xl border border-[#E4E4E7]/70 dark:border-[#27272A]/80 shadow-[0_16px_40px_rgba(0,0,0,0.08)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.3)] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-[#111111] dark:text-white">
                  Search Results for{' '}
                  <span className="text-[#BE185D] dark:text-[#F43F5E]">&ldquo;{searchQuery}&rdquo;</span>
                </h1>
                <p className="text-xs text-[#52525B] dark:text-zinc-400 mt-1 leading-relaxed tabular-nums">
                  {searchFilteredProducts.length}{' '}
                  {searchFilteredProducts.length === 1 ? 'product' : 'products'} found across{' '}
                  {settings.storeName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#0D0D0D] dark:bg-white hover:bg-[#9D174D] dark:hover:bg-[#F43F5E] text-white dark:text-[#09090B] dark:hover:text-white text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shadow-[0_4px_14px_rgba(0,0,0,0.12)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
              >
                <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
                <span>Clear Search &amp; Back to Home</span>
              </button>
            </div>

            {searchFilteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                {searchFilteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isWishlisted={wishlistIds.includes(product.id)}
                    isCompared={compareIds.includes(product.id)}
                    onToggleWishlist={toggleWishlist}
                    onToggleCompare={toggleCompare}
                    onAddToCart={(p) => addToCart(p)}
                    onQuickView={(p) => setQuickViewProduct(p)}
                    onQuickPreview={(p) => setQuickPreviewProduct(p)}
                    onOpenProductPage={openProductPage}
                  />
                ))}
              </div>
            ) : (
              <div className="py-12 text-center space-y-3">
                <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">
                  No matching products found for &ldquo;{searchQuery}&rdquo;.
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Try searching &ldquo;Panjabi&rdquo;, &ldquo;Jamdani&rdquo;, &ldquo;Redmi&rdquo;, &ldquo;Air Fryer&rdquo;, &ldquo;Honey&rdquo;, or &ldquo;Skincare&rdquo;.
                </p>
              </div>
            )}
          </div>
        </main>
      ) : activeCategory ? (
        /* Filtered Category / "See All" View */
        <CategoryCatalogView
          key={`${activeCategory.key}-${activeCategory.initialBrand || 'all'}`}
          products={storefrontProducts}
          categoryKey={activeCategory.key}
          categoryLabel={activeCategory.label}
          initialBrand={activeCategory.initialBrand}
          wishlistIds={wishlistIds}
          compareIds={compareIds}
          onBackToHome={() => {
            setActiveCategory(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onToggleWishlist={toggleWishlist}
          onToggleCompare={toggleCompare}
          onAddToCart={(p) => addToCart(p)}
          onQuickView={(p) => setQuickViewProduct(p)}
          onQuickPreview={(p) => setQuickPreviewProduct(p)}
          onOpenProductPage={openProductPage}
        />
      ) : (
        <main className="flex-1">
          {appearance.sectionOrder.map((sectionKey: HomepageSectionKey) => {
            switch (sectionKey) {
              case 'hero-banner':
                if (!appearance.showHeroBanner && !appearance.showTrustBadges) return null;
                return (
                  <HeroSection
                    key={sectionKey}
                    onShopNow={scrollToSection}
                    onOpenCategory={(categoryKey) => {
                      const tile = FEATURED_CATEGORIES.find((c) => c.categoryKey === categoryKey);
                      handleOpenCategory(categoryKey, tile?.label ?? categoryKey);
                    }}
                  />
                );
              case 'flash-sale':
                if (!appearance.showFlashSale) return null;
                return (
                  <FlashSaleSection
                    key={sectionKey}
                    products={flashSaleProducts}
                    wishlistIds={wishlistIds}
                    compareIds={compareIds}
                    onToggleWishlist={toggleWishlist}
                    onToggleCompare={toggleCompare}
                    onAddToCart={(p) => addToCart(p)}
                    onQuickView={(p) => setQuickViewProduct(p)}
                    onQuickPreview={(p) => setQuickPreviewProduct(p)}
                    onOpenProductPage={openProductPage}
                    onShopAllDeals={() => handleOpenCategory('flash-sale', 'Flash Deals')}
                  />
                );
              case 'featured-categories':
                if (!appearance.showFeaturedCategories) return null;
                return (
                  <FeaturedCategories
                    key={sectionKey}
                    onSelectCategory={handleSelectCategoryTile}
                  />
                );
              case 'trending-fashion':
                return (
                  <ProductRowSection
                    key={sectionKey}
                    id="trending-fashion"
                    titleBlack="Trending"
                    titleRed="Fashion"
                    products={trendingFashionProducts}
                    filterTabs={['All', "Men's Panjabi", 'Jamdani & Saree', 'Sneakers', 'Watches', 'Bags']}
                    wishlistIds={wishlistIds}
                    compareIds={compareIds}
                    onToggleWishlist={toggleWishlist}
                    onToggleCompare={toggleCompare}
                    onAddToCart={(p) => addToCart(p)}
                    onQuickView={(p) => setQuickViewProduct(p)}
                    onQuickPreview={(p) => setQuickPreviewProduct(p)}
                    onOpenProductPage={openProductPage}
                    onSeeAll={handleOpenCategory}
                  />
                );
              case 'smart-gadgets':
                return (
                  <ProductRowSection
                    key={sectionKey}
                    id="smart-gadgets"
                    titleBlack="Smart Gadgets"
                    titleRed="& Tech"
                    products={smartGadgetsProducts}
                    filterTabs={['All', 'Smartphones', 'Earbuds', 'Chargers', 'Computer & Laptop']}
                    wishlistIds={wishlistIds}
                    compareIds={compareIds}
                    onToggleWishlist={toggleWishlist}
                    onToggleCompare={toggleCompare}
                    onAddToCart={(p) => addToCart(p)}
                    onQuickView={(p) => setQuickViewProduct(p)}
                    onQuickPreview={(p) => setQuickPreviewProduct(p)}
                    onOpenProductPage={openProductPage}
                    onSeeAll={handleOpenCategory}
                  />
                );
              case 'mid-promo':
                if (!appearance.showMidPromoBanner) return null;
                return (
                  <MidPromoBanner
                    key={sectionKey}
                    onExploreDeals={() => handleOpenCategory('flash-sale', 'Flash Deals')}
                  />
                );
              case 'home-lifestyle':
                return (
                  <ProductRowSection
                    key={sectionKey}
                    id="home-lifestyle"
                    titleBlack="Home"
                    titleRed="& Lifestyle"
                    products={homeLifestyleProducts}
                    filterTabs={['All', 'Kitchen', 'Home Appliance', 'Furniture & Decor', 'Kids & Toys']}
                    wishlistIds={wishlistIds}
                    compareIds={compareIds}
                    onToggleWishlist={toggleWishlist}
                    onToggleCompare={toggleCompare}
                    onAddToCart={(p) => addToCart(p)}
                    onQuickView={(p) => setQuickViewProduct(p)}
                    onQuickPreview={(p) => setQuickPreviewProduct(p)}
                    onOpenProductPage={openProductPage}
                    onSeeAll={handleOpenCategory}
                  />
                );
              case 'essentials-beauty':
                return (
                  <ProductRowSection
                    key={sectionKey}
                    id="essentials-beauty"
                    titleBlack="Daily Essentials"
                    titleRed="& Beauty"
                    products={essentialsBeautyProducts}
                    filterTabs={['All', 'Health & Beauty', 'Organic Grocery', 'Personal Care']}
                    wishlistIds={wishlistIds}
                    compareIds={compareIds}
                    onToggleWishlist={toggleWishlist}
                    onToggleCompare={toggleCompare}
                    onAddToCart={(p) => addToCart(p)}
                    onQuickView={(p) => setQuickViewProduct(p)}
                    onQuickPreview={(p) => setQuickPreviewProduct(p)}
                    onOpenProductPage={openProductPage}
                    onSeeAll={handleOpenCategory}
                  />
                );
              case 'why-choose-us':
                if (!appearance.showWhyChooseUs) return null;
                return <WhyChooseUs key={sectionKey} />;
              default:
                return null;
            }
          })}
        </main>
      )}

      {/* 10. Dark Black Footer */}
      <Footer
        onNavigateSection={scrollToSection}
        onGoToCheckout={() => navigateTo('checkout')}
        onOpenTrackOrder={() => setTrackOrderOpen(true)}
        onOpenAdmin={() => navigateTo('admin')}
        onOpenPage={openStorePage}
      />

      {storefrontOverlays}

      {/* Floating Compare Bar */}
      {compareProducts.length > 0 && route === 'home' && (
        <div className="fixed bottom-20 md:bottom-4 left-3 right-3 sm:right-auto sm:left-4 z-40 sm:max-w-xl bg-[#0D0D0D] dark:bg-[#141417] text-white px-4 py-2.5 rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.32)] border border-[#27272A]/80 flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#F43F5E] whitespace-nowrap">
            <i className="fa-solid fa-right-left text-xs" aria-hidden="true" />
            <span>Compare ({compareProducts.length}/3)</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {compareProducts.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold max-w-[130px] border border-[#E4E4E7]/70 dark:border-[#27272A]/80"
              >
                <span className="truncate">{p.name}</span>
                <button
                  type="button"
                  onClick={() => removeCompare(p.id)}
                  aria-label={`Remove ${p.name} from compare`}
                  className="text-zinc-300 hover:text-white cursor-pointer shrink-0"
                >
                  <i className="fa-solid fa-xmark text-[11px]" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#BE185D] hover:bg-[#9D174D] text-white text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shadow-[0_4px_14px_rgba(190,24,93,0.35)] hover:shadow-[0_8px_24px_rgba(190,24,93,0.45)]"
            >
              Compare Now
            </button>
            <button
              type="button"
              onClick={clearCompare}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Bottom Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-4 right-3 sm:right-4 z-50 bg-[#0D0D0D] dark:bg-[#141417] text-white px-4 py-3 rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.32)] border border-[#27272A]/80 flex items-center gap-3 text-xs font-semibold">
          <i className="fa-solid fa-circle-check text-sm text-[#EC4899] shrink-0" aria-hidden="true" />
          <span className="max-w-[200px] sm:max-w-[220px] truncate">{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              dismissToast();
              setCartOpen(true);
            }}
            className="text-[#F43F5E] hover:text-white font-extrabold uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors"
          >
            View Cart
          </button>
        </div>
      )}

      {/* Sticky Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={mobileActiveTab}
        cartCount={totalCartCount}
        wishlistCount={wishlistIds.length}
        onGoHome={() => {
          setSearchQuery('');
          setActiveCategory(null);
          setCartOpen(false);
          setTrackOrderOpen(false);
          setWishlistOpen(false);
          navigateTo('home');
        }}
        onSelectCategory={(tile) => {
          setCartOpen(false);
          setTrackOrderOpen(false);
          setWishlistOpen(false);
          handleSelectCategoryTile(tile);
        }}
        onOpenCart={() => {
          setTrackOrderOpen(false);
          setWishlistOpen(false);
          setCartOpen(true);
        }}
        customer={customer}
        onOpenLogin={() => {
          setCartOpen(false);
          setWishlistOpen(false);
          openLoginPage();
        }}
        onOpenAccount={(tab) => {
          setCartOpen(false);
          setWishlistOpen(false);
          openAccount(tab);
        }}
        onOpenWishlist={() => {
          setCartOpen(false);
          setWishlistOpen(true);
        }}
      />
    </div>
  );
}
