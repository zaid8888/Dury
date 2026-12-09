import { useState, useEffect } from 'react';
import type { Product, CartItem, ProductCategory, WebOrder } from './types';
import {
  getStoredProducts,
  saveProduct,
  deleteProduct,
  getWishlistIds,
  toggleWishlistId,
  getStoredCurrency,
  setStoredCurrency,
  type CurrencyMode,
  CATALOG_CHANGE_EVENT,
  isManagerAuthenticated,
  setManagerAuthenticated,
  MANAGER_AUTH_CHANGE_EVENT,
  isCustomerAuthenticated,
  CUSTOMER_AUTH_CHANGE_EVENT,
} from './lib/storage';

// Layout Components
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { SearchModal } from './components/layout/SearchModal';

// Home Components
import { Hero } from './components/home/Hero';
import { CraftsmanshipBar } from './components/home/CraftsmanshipBar';
import { CollectionTiles } from './components/home/CollectionTiles';
import { BrandStory } from './components/home/BrandStory';
import { JournalSection } from './components/home/JournalSection';
import { Newsletter } from './components/home/Newsletter';

// Product & Shopping Components
import { ProductCard } from './components/product/ProductCard';
import { ProductDetailModal } from './components/product/ProductDetailModal';
import { SizeGuideModal } from './components/product/SizeGuideModal';
import { CartDrawer } from './components/cart/CartDrawer';
import { CheckoutModal } from './components/cart/CheckoutModal';
import { WishlistDrawer } from './components/cart/WishlistDrawer';

// Operational Panels
import { AdminClothingManager } from './components/admin/AdminClothingManager';
import { POSTerminal } from './components/pos/POSTerminal';
import { ManagerPinModal } from './components/admin/ManagerPinModal';
import { UnifiedAuthModal } from './components/auth/UnifiedAuthModal';

// Pages Modals
import { OurStoryModal } from './components/pages/OurStoryModal';
import { PolicyModal } from './components/pages/PolicyModal';

// Icons
import {
  Sparkles,
  ArrowRight,
  RotateCcw,
  Lock,
} from 'lucide-react';

export function App() {
  // Global Data State
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('dury_cart_items_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>([]);
  const [currency, setCurrency] = useState<CurrencyMode>('PKR');

  // Navigation State
  const [activeTab, setActiveTab] = useState<'home' | 'shop' | 'story' | 'journal' | 'pos' | 'admin'>('home');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSizeFilter, setSelectedSizeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'newest'>('featured');
  const [shopSearch, setShopSearch] = useState('');

  // Modals & Drawers State
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isOurStoryOpen, setIsOurStoryOpen] = useState(false);
  const [policyModal, setPolicyModal] = useState<{ isOpen: boolean; tab: 'shipping' | 'returns' | 'faq' | 'contact' }>({
    isOpen: false,
    tab: 'shipping',
  });

  // Manager / Staff & Customer Access State
  const [isManagerAuth, setIsManagerAuth] = useState<boolean>(() => isManagerAuthenticated());
  const [isCustomerAuth, setIsCustomerAuth] = useState<boolean>(() => isCustomerAuthenticated());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pendingTargetTab, setPendingTargetTab] = useState<'pos' | 'admin' | null>(null);

  // Load and subscribe to catalog updates
  const reloadCatalog = () => {
    setProducts(getStoredProducts());
  };

  useEffect(() => {
    reloadCatalog();
    setWishlist(getWishlistIds());
    setCurrency(getStoredCurrency());

    const handleCatalogEvent = () => {
      reloadCatalog();
    };

    const handleAuthEvent = (e: Event) => {
      const customEvent = e as CustomEvent;
      setIsManagerAuth(Boolean(customEvent.detail?.authenticated));
    };

    const handleCustomerAuthEvent = (e: Event) => {
      const customEvent = e as CustomEvent;
      setIsCustomerAuth(Boolean(customEvent.detail?.authenticated));
    };

    window.addEventListener(CATALOG_CHANGE_EVENT, handleCatalogEvent);
    window.addEventListener(MANAGER_AUTH_CHANGE_EVENT, handleAuthEvent);
    window.addEventListener(CUSTOMER_AUTH_CHANGE_EVENT, handleCustomerAuthEvent);

    return () => {
      window.removeEventListener(CATALOG_CHANGE_EVENT, handleCatalogEvent);
      window.removeEventListener(MANAGER_AUTH_CHANGE_EVENT, handleAuthEvent);
      window.removeEventListener(CUSTOMER_AUTH_CHANGE_EVENT, handleCustomerAuthEvent);
    };
  }, []);

  // Persist cart
  useEffect(() => {
    localStorage.setItem('dury_cart_items_v1', JSON.stringify(cart));
  }, [cart]);

  // Currency handler
  const handleCurrencyChange = (newCurrency: CurrencyMode) => {
    setCurrency(newCurrency);
    setStoredCurrency(newCurrency);
  };

  // Manager Access dispatcher & handlers
  const handleRequestManagerAccess = (target: 'pos' | 'admin') => {
    setPendingTargetTab(target);
    setIsPinModalOpen(true);
  };

  const handlePinSuccess = () => {
    setIsManagerAuth(true);
    if (pendingTargetTab) {
      setActiveTab(pendingTargetTab);
      setPendingTargetTab(null);
    }
  };

  const handleLockManagerSession = () => {
    setManagerAuthenticated(false);
    setIsManagerAuth(false);
    if (activeTab === 'pos' || activeTab === 'admin') {
      setActiveTab('home');
    }
  };

  // Wishlist handler
  const handleToggleWishlist = (productId: string) => {
    const updated = toggleWishlistId(productId);
    setWishlist(updated);
  };

  // Cart operations
  const handleAddToCart = (product: Product, size: string, color: string, quantity: number) => {
    const itemKey = `${product.id}_${size}_${color}`;
    const existingIndex = cart.findIndex((i) => i.id === itemKey);

    if (existingIndex >= 0) {
      const updated = [...cart];
      updated[existingIndex].quantity += quantity;
      setCart(updated);
    } else {
      setCart([
        ...cart,
        {
          id: itemKey,
          product,
          selectedSize: size,
          selectedColor: color,
          quantity,
        },
      ]);
    }
  };

  const handleUpdateCartQuantity = (itemKey: string, delta: number) => {
    setCart(
      cart
        .map((i) => {
          if (i.id === itemKey) {
            const next = i.quantity + delta;
            return next > 0 ? { ...i, quantity: next } : null;
          }
          return i;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveFromCart = (itemKey: string) => {
    setCart(cart.filter((i) => i.id !== itemKey));
  };

  // Navigation dispatcher
  const handleNavigate = (tab: string, category?: ProductCategory) => {
    if (tab === 'story') {
      setIsOurStoryOpen(true);
      return;
    }
    if (tab === 'journal') {
      setActiveTab('home');
      setTimeout(() => {
        const journalElem = document.getElementById('journal-section');
        journalElem?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return;
    }

    if ((tab === 'pos' || tab === 'admin') && !isManagerAuth) {
      handleRequestManagerAccess(tab as 'pos' | 'admin');
      return;
    }

    setActiveTab(tab as any);
    if (category) {
      setSelectedCategory(category);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Open policy dialog
  const handleOpenPolicy = (tab: 'shipping' | 'returns' | 'faq' | 'contact') => {
    setPolicyModal({ isOpen: true, tab });
  };

  // Admin handlers
  const handleSaveProduct = (product: Product) => {
    saveProduct(product);
    reloadCatalog();
  };

  const handleDeleteProduct = (id: string) => {
    deleteProduct(id);
    reloadCatalog();
  };

  // Checkout order success
  const handleOrderSuccess = (_order: WebOrder) => {
    setCart([]);
    reloadCatalog();
  };

  // Filtered and Sorted Products for the Shop
  const filteredProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesSize = selectedSizeFilter === 'all' || p.sizes.includes(selectedSizeFilter);
    const matchesSearch =
      !shopSearch.trim() ||
      p.name.toLowerCase().includes(shopSearch.toLowerCase()) ||
      p.sku.toLowerCase().includes(shopSearch.toLowerCase()) ||
      p.fabric.toLowerCase().includes(shopSearch.toLowerCase()) ||
      p.categoryLabel.toLowerCase().includes(shopSearch.toLowerCase());

    return matchesCategory && matchesSize && matchesSearch;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price_asc') return a.price - b.price;
    if (sortBy === 'price_desc') return b.price - a.price;
    if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
  });

  // Featured curated pieces for homepage
  const featuredProducts = products.slice(0, 8);

  // Wishlist products
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  // Related products for currently viewed product
  const relatedProducts = selectedProduct
    ? products.filter((p) => p.id !== selectedProduct.id && p.category === selectedProduct.category).slice(0, 4)
    : [];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--color-ivory)' }}>
      {/* 1. Announcement Bar */}
      <AnnouncementBar
        currency={currency}
        onCurrencyChange={handleCurrencyChange}
        onOpenStoreInfo={() => handleOpenPolicy('contact')}
      />

      {/* 2. Global Header */}
      <Header
        activeTab={activeTab}
        onNavigate={handleNavigate}
        cartCount={cart.reduce((acc, i) => acc + i.quantity, 0)}
        wishlistCount={wishlist.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenSizeGuide={() => setIsSizeGuideOpen(true)}
        totalProductsCount={products.length}
        isManagerAuth={isManagerAuth}
        isCustomerAuth={isCustomerAuth}
        onOpenLogin={() => setIsAuthModalOpen(true)}
        onRequestManagerAccess={handleRequestManagerAccess}
        onLockManagerSession={handleLockManagerSession}
      />

      {/* 3. Main View Router */}
      <main style={{ flex: 1 }}>
        {activeTab === 'pos' ? (
          /* ========================================================
             BOUTIQUE POINT OF SALE (POS) TERMINAL VIEW
             ======================================================== */
          !isManagerAuth ? (
            <div style={{ padding: '80px 20px', textAlign: 'center', maxWidth: '520px', margin: '0 auto' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(180, 154, 112, 0.15)',
                  border: '1px solid var(--color-champagne)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1.5rem',
                  color: 'var(--color-champagne)',
                }}
              >
                <Lock size={28} />
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.1rem', marginBottom: '0.75rem', color: 'var(--color-forest)' }}>
                Boutique POS Terminal Locked
              </h2>
              <p style={{ fontSize: '0.92rem', color: 'var(--color-muted-text)', lineHeight: 1.6, marginBottom: '2rem' }}>
                This showroom checkout register is restricted to authorized staff and managers. Please authenticate to start your shift.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="btn-primary"
                  style={{ padding: '0.75rem 1.6rem' }}
                >
                  <Lock size={16} />
                  <span>Staff & Manager Login (Password: Emperor@1)</span>
                </button>
                <button
                  onClick={() => setActiveTab('home')}
                  className="btn-secondary"
                  style={{ padding: '0.75rem 1.6rem' }}
                >
                  Back to Storefront
                </button>
              </div>
            </div>
          ) : (
            <POSTerminal
              products={products}
              onBackToStore={() => setActiveTab('home')}
              onOpenAdmin={() => setActiveTab('admin')}
              onCatalogChange={reloadCatalog}
              onLockSession={handleLockManagerSession}
            />
          )
        ) : activeTab === 'admin' ? (
          /* ========================================================
             CLOTHING & INVENTORY MANAGER (ADMIN PANEL) VIEW
             ======================================================== */
          !isManagerAuth ? (
            <div style={{ padding: '80px 20px', textAlign: 'center', maxWidth: '520px', margin: '0 auto' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(180, 154, 112, 0.15)',
                  border: '1px solid var(--color-champagne)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1.5rem',
                  color: 'var(--color-champagne)',
                }}
              >
                <Lock size={28} />
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.1rem', marginBottom: '0.75rem', color: 'var(--color-forest)' }}>
                Clothing Manager Restricted
              </h2>
              <p style={{ fontSize: '0.92rem', color: 'var(--color-muted-text)', lineHeight: 1.6, marginBottom: '2rem' }}>
                The clothing inventory management panel is restricted to brand administrators and managers.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="btn-primary"
                  style={{ padding: '0.75rem 1.6rem' }}
                >
                  <Lock size={16} />
                  <span>Staff & Manager Login (Password: Emperor@1)</span>
                </button>
                <button
                  onClick={() => setActiveTab('home')}
                  className="btn-secondary"
                  style={{ padding: '0.75rem 1.6rem' }}
                >
                  Back to Storefront
                </button>
              </div>
            </div>
          ) : (
            <AdminClothingManager
              products={products}
              currency={currency}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onBackToStore={() => setActiveTab('home')}
              onLockSession={handleLockManagerSession}
            />
          )
        ) : activeTab === 'shop' ? (
          /* ========================================================
             SHOP ALL 30 LADIES CLOTHES VIEW
             ======================================================== */
          <div style={{ padding: 'clamp(32px, 5vw, 64px) 0' }}>
            <div className="container">
              {/* Header */}
              <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 2.5rem auto' }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: 'var(--color-champagne)',
                    marginBottom: '0.5rem',
                  }}
                >
                  <Sparkles size={14} />
                  <span>The Complete Collection &bull; {products.length} Ladies Outfits</span>
                </div>

                <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-forest)', marginBottom: '0.65rem' }}>
                  Handcrafted Ladies Clothes
                </h1>
                <p style={{ color: 'var(--color-muted-text)', fontSize: '0.98rem', lineHeight: 1.6 }}>
                  Explore 30 thoughtfully created ensembles: pure raw silks, airy Swiss lawn kurtas, relaxed linen kaftans, and hand-worked Pashmina shawls.
                </p>
              </div>

              {/* Filter, Search & Sort Control Bar */}
              <div
                style={{
                  backgroundColor: 'var(--color-sand-light)',
                  padding: '1.25rem',
                  borderRadius: 'var(--card-radius)',
                  border: '1px solid var(--border-subtle)',
                  marginBottom: '2.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                }}
              >
                {/* Search & Sort Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 280px', position: 'relative' }}>
                    <input
                      type="text"
                      placeholder="Filter 30 ladies clothes by name, fabric, or SKU..."
                      value={shopSearch}
                      onChange={(e) => setShopSearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.6rem 0.85rem',
                        fontSize: '0.86rem',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '4px',
                        backgroundColor: 'var(--color-ivory)',
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem' }}>
                      <span style={{ color: 'var(--color-muted-text)' }}>Sort by:</span>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        style={{
                          padding: '0.55rem 0.75rem',
                          fontSize: '0.84rem',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '4px',
                          backgroundColor: 'var(--color-ivory)',
                        }}
                      >
                        <option value="featured">Curated & Featured</option>
                        <option value="newest">Newest Arrivals</option>
                        <option value="price_asc">Price: Low to High</option>
                        <option value="price_desc">Price: High to Low</option>
                      </select>
                    </div>

                    {(selectedCategory !== 'all' || selectedSizeFilter !== 'all' || shopSearch) && (
                      <button
                        onClick={() => {
                          setSelectedCategory('all');
                          setSelectedSizeFilter('all');
                          setShopSearch('');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          fontSize: '0.8rem',
                          color: '#b83b3b',
                          padding: '0.4rem 0.6rem',
                        }}
                      >
                        <RotateCcw size={13} />
                        <span>Reset Filters</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Categories and Sizes Pills */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.85rem' }}>
                  {/* Category Filter Pills */}
                  <div style={{ display: 'flex', gap: '0.45rem', overflowX: 'auto', paddingBottom: '2px', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--color-muted-text)', marginRight: '4px' }}>Category:</span>
                    {[
                      { id: 'all', label: `All (${products.length})` },
                      { id: 'pret', label: 'Luxury Pret' },
                      { id: 'festive', label: 'Festive' },
                      { id: 'modest', label: 'Modest & Kaftans' },
                      { id: 'everyday', label: 'Everyday' },
                      { id: 'shawls', label: 'Artisanal Shawls' },
                    ].map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedCategory(c.id)}
                        style={{
                          padding: '0.35rem 0.8rem',
                          borderRadius: '20px',
                          fontSize: '0.8rem',
                          fontWeight: selectedCategory === c.id ? 700 : 400,
                          backgroundColor: selectedCategory === c.id ? 'var(--color-forest)' : 'var(--color-ivory)',
                          color: selectedCategory === c.id ? 'var(--color-ivory)' : 'var(--color-charcoal)',
                          border: '1px solid var(--border-subtle)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>

                  {/* Size Filter Pills */}
                  <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--color-muted-text)' }}>Size:</span>
                    {['all', 'XS', 'S', 'M', 'L', 'XL', 'Custom Fit'].map((sz) => (
                      <button
                        key={sz}
                        onClick={() => setSelectedSizeFilter(sz)}
                        style={{
                          padding: '0.25rem 0.55rem',
                          borderRadius: '3px',
                          fontWeight: selectedSizeFilter === sz ? 700 : 400,
                          backgroundColor: selectedSizeFilter === sz ? 'var(--color-forest)' : 'var(--color-ivory)',
                          color: selectedSizeFilter === sz ? 'var(--color-ivory)' : 'var(--color-charcoal)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        {sz === 'all' ? 'All' : sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Active Results Counter */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', fontSize: '0.85rem', color: 'var(--color-muted-text)' }}>
                <span>
                  Showing <strong>{sortedProducts.length}</strong> of {products.length} ladies clothes
                </span>
                <button
                  onClick={() => setIsSizeGuideOpen(true)}
                  style={{ color: 'var(--color-forest)', textDecoration: 'underline' }}
                >
                  View Sizing Guide
                </button>
              </div>

              {/* Clothes 3:4 Grid */}
              {sortedProducts.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '4rem 1rem',
                    backgroundColor: 'var(--color-sand-light)',
                    borderRadius: 'var(--card-radius)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-forest)', marginBottom: '0.5rem' }}>
                    No Garments Found
                  </h3>
                  <p style={{ color: 'var(--color-muted-text)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
                    No pieces matched your selected filter criteria.
                  </p>
                  <button
                    onClick={() => {
                      setSelectedCategory('all');
                      setSelectedSizeFilter('all');
                      setShopSearch('');
                    }}
                    className="btn-primary"
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                    gap: 'clamp(20px, 3vw, 36px)',
                  }}
                >
                  {sortedProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      currency={currency}
                      isWishlisted={wishlist.includes(p.id)}
                      onToggleWishlist={handleToggleWishlist}
                      onSelectProduct={(prod) => setSelectedProduct(prod)}
                      onQuickAdd={(prod) => setSelectedProduct(prod)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ========================================================
             HOMEPAGE VIEW (Sections 1 through 10 from brief)
             ======================================================== */
          <>
            {/* Hero Section */}
            <Hero
              onExploreCollection={() => {
                setActiveTab('shop');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onReadStory={() => setIsOurStoryOpen(true)}
              totalGarmentsCount={products.length}
            />

            {/* Craftsmanship Pillars */}
            <CraftsmanshipBar />

            {/* Shop by Collection Category Tiles */}
            <CollectionTiles
              onSelectCategory={(cat) => {
                setActiveTab('shop');
                setSelectedCategory(cat);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* Featured Curated Pieces */}
            <section style={{ padding: 'var(--section-space) 0', backgroundColor: 'var(--color-ivory)' }}>
              <div className="container">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        letterSpacing: '0.12em',
                        textTransform: 'uppercase',
                        color: 'var(--color-champagne)',
                        display: 'block',
                        marginBottom: '0.4rem',
                      }}
                    >
                      Handcrafted Masterpieces
                    </span>
                    <h2 style={{ margin: 0 }}>Featured Ladies Outfits</h2>
                  </div>

                  <button
                    onClick={() => {
                      setActiveTab('shop');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-secondary"
                    style={{ padding: '0.65rem 1.4rem' }}
                  >
                    <span>View All {products.length} Ladies Clothes</span>
                    <ArrowRight size={16} />
                  </button>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                    gap: 'clamp(20px, 3vw, 36px)',
                  }}
                >
                  {featuredProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      currency={currency}
                      isWishlisted={wishlist.includes(p.id)}
                      onToggleWishlist={handleToggleWishlist}
                      onSelectProduct={(prod) => setSelectedProduct(prod)}
                      onQuickAdd={(prod) => setSelectedProduct(prod)}
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* Brand Story Editorial */}
            <BrandStory
              onExploreCraft={() => {
                setActiveTab('shop');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenOurStory={() => setIsOurStoryOpen(true)}
            />

            {/* Journal Stories Section */}
            <div id="journal-section">
              <JournalSection />
            </div>

            {/* Newsletter Subscription */}
            <Newsletter />
          </>
        )}
      </main>

      {/* 4. Global Footer */}
      <Footer
        onNavigate={handleNavigate}
        onOpenPolicy={handleOpenPolicy}
        onOpenSizeGuide={() => setIsSizeGuideOpen(true)}
        isManagerAuth={isManagerAuth}
        onRequestManagerAccess={handleRequestManagerAccess}
      />

      {/* 5. Modals and Drawers */}
      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        currency={currency}
        isWishlisted={selectedProduct ? wishlist.includes(selectedProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
        onOpenSizeGuide={() => setIsSizeGuideOpen(true)}
        relatedProducts={relatedProducts}
        onSelectRelated={(prod) => setSelectedProduct(prod)}
      />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        currency={currency}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveFromCart}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        onContinueShopping={() => {
          setIsCartOpen(false);
          setActiveTab('shop');
        }}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cart}
        currency={currency}
        onOrderSuccess={handleOrderSuccess}
      />

      {/* Wishlist Drawer */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlistProducts={wishlistProducts}
        currency={currency}
        onRemoveWishlist={handleToggleWishlist}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      {/* Quick Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        products={products}
        currency={currency}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      {/* Size Guide Modal */}
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
      />

      {/* Our Story Modal */}
      <OurStoryModal
        isOpen={isOurStoryOpen}
        onClose={() => setIsOurStoryOpen(false)}
      />

      {/* Policy Modal */}
      <PolicyModal
        isOpen={policyModal.isOpen}
        initialTab={policyModal.tab}
        onClose={() => setPolicyModal({ ...policyModal, isOpen: false })}
      />

      {/* Staff & Manager PIN Modal (Legacy Fallback) */}
      <ManagerPinModal
        isOpen={isPinModalOpen}
        onClose={() => {
          setIsPinModalOpen(false);
          setPendingTargetTab(null);
        }}
        onSuccess={handlePinSuccess}
        targetFeatureName={pendingTargetTab === 'pos' ? 'Boutique POS System' : 'Clothing & Inventory Manager'}
      />

      {/* Unified Authentication Portal Modal (Customer & Admin/Staff with Password Emperor@1) */}
      <UnifiedAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        isManagerAuth={isManagerAuth}
        isCustomerAuth={isCustomerAuth}
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          setIsAuthModalOpen(false);
        }}
      />
    </div>
  );
}

export default App;
