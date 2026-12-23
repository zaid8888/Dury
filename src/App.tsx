import {appPath,currentRoute} from './lib/paths'
import {Content,site,type Copy} from './lib/site'
import {lazy,Suspense} from 'react'
import {Tracking} from './components/cart/Tracking'
import {tools} from './lib/tools'
import { useState, useEffect, useRef, useCallback } from 'react';
import type { Product, CartItem, ProductCategory, WebOrder } from './types';
import {
  getWishlistIds,

  getStoredCurrency,
  setStoredCurrency,
  type CurrencyMode,
} from './lib/storage';

// Layout Components
import { available, option } from './lib/commerce';
import { supabase } from './lib/account';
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
const AdminClothingManager=lazy(()=>import('./components/admin/AdminClothingManager').then(m=>({default:m.AdminClothingManager})))
import { POSTerminal } from './components/pos/POSTerminal';
import { AccountDialog } from './components/auth/AccountDialog';
import { useAccount, signOut } from './lib/account';

// Pages Modals
import { OurStoryModal } from './components/pages/OurStoryModal';
import { PolicyModal } from './components/pages/PolicyModal';

// Icons
import {
  Sparkles,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';

function decodeSegment(value=''){
  try{return decodeURIComponent(value)}catch{return ''}
}
export function App() {
  // Global Data State
  const [products, setProducts] = useState<Product[]>([]);
  const [storeError,setStoreError]=useState(false);
  const request=useRef(0);
  const [cart, setCart] = useState<CartItem[]>([])

  const [wishlist, setWishlist] = useState<string[]>(getWishlistIds);
  const [currency, setCurrency] = useState<CurrencyMode>(getStoredCurrency);

  // Navigation State
  const [path,setPath]=useState(currentRoute)
  const [historyVisit,setHistoryVisit]=useState(0)
  const [,section,adminSection]=path.split('/')
  const activeTab=['category','collection','product'].includes(section)?'shop':section==='admin'||section==='pos'||section==='shop'||section==='track'?section:'home'
  function navigatePath(next:string,replace=false){
    if(next!==currentRoute()){
      if(replace)window.history.replaceState(null,'',appPath(next))
      else window.history.pushState(null,'',appPath(next))
    }
    setPath(next)
  }
  function setActiveTab(tab:'home'|'shop'|'admin'|'pos'){
    navigatePath(tab==='home'?'/':'/'+tab)
  }
  const [copy,setCopy]=useState<Copy>({})
  const [returnPath,setReturnPath]=useState('/shop')
  const routeValue=decodeSegment(adminSection)
  const selectedCategory=section==='category'?routeValue:'all'
  const collection=section==='collection'?routeValue:''
  const selectedProduct=section==='product'?products.find(p=>p.id===routeValue)??null:null
  function setSelectedCategory(name:string){
    navigatePath(name==='all'?'/shop':'/category/'+encodeURIComponent(name))
  }
  function setSelectedProduct(p:Product|null){
    if(!p){navigatePath(returnPath,true);return}
    if(section!=='product')setReturnPath(path)
    navigatePath('/product/'+encodeURIComponent(p.id),section==='product')
  }
  useEffect(()=>{
    let current=true
    if(activeTab!=='admin'&&activeTab!=='pos'){
      site<Copy>('live').then(d=>{if(current)setCopy(d??{})}).catch(()=>{})
    }
    return ()=>{current=false}
  },[activeTab])
  useEffect(()=>{
    const name=selectedProduct?.name||collection||(selectedCategory!=='all'?selectedCategory:activeTab==='shop'?'Shop':'')
    document.title=name?name+' | DURY':copy.title||'DURY | Handcrafted with Intention'
    document.querySelector('meta[name="description"]')?.setAttribute('content',selectedProduct?.description||copy.description||'Discover handmade Pakistani clothing and bespoke tailoring at DURY.')
    let canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical)}
    canonical.href=location.origin+appPath(path)
  },[path,activeTab,copy,selectedProduct,collection,selectedCategory])

  const [selectedSizeFilter, setSelectedSizeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'newest'>('featured');
  const [shopSearch, setShopSearch] = useState('');

  // Modals & Drawers State

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isOurStoryOpen, setIsOurStoryOpen] = useState(false);
  const [policyModal, setPolicyModal] = useState<{ isOpen: boolean; tab: 'shipping' | 'returns' | 'faq' | 'contact' | 'privacy' | 'terms' }>({
    isOpen: false,
    tab: 'shipping',
  });

  // Manager / Staff & Customer Access State
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [ready,setReady]=useState(false)
  const account = useAccount();
  const [recovery,setRecovery]=useState(false)
  useEffect(()=>{
    function recover(){setRecovery(true);setIsAuthModalOpen(true)}
    window.addEventListener('dury:recovery',recover)
    return ()=>window.removeEventListener('dury:recovery',recover)
  },[])
  useEffect(()=>{
    function restorePage(){
      setPath(currentRoute())
      setHistoryVisit(n=>n+1)
      setIsAuthModalOpen(false)
      setIsCartOpen(false)
      setIsWishlistOpen(false)
      setIsSearchOpen(false)
      setIsCheckoutOpen(false)
      setIsOurStoryOpen(false)
    }
    window.addEventListener('popstate',restorePage)
    return ()=>window.removeEventListener('popstate',restorePage)
  },[])

  const reloadCatalog = useCallback(async () => {
    const token=++request.current
    if(!navigator.onLine){
      setStoreError(true)
      if(activeTab==='pos'){
        const cached=sessionStorage.getItem('dury_pos_catalog')
        if(cached)setProducts(JSON.parse(cached))
      }
      return
    }
    const {data,error}=await supabase.rpc('dury_store')
    if(token!==request.current) return
    setStoreError(!!error)
    if(error) return
    const fresh:Product[]=data
    setProducts(fresh)
    if(activeTab==='pos')try{sessionStorage.setItem('dury_pos_catalog',JSON.stringify(fresh))}catch{sessionStorage.removeItem('dury_pos_catalog')}
    setReady(true)
    setCart(old=>old.map(item=>{
      const current=fresh.find(p=>p.id===item.product.id)
      return {...item,product:current ? {...current,price:option(current,item.selectedSize,item.selectedColor)?.price??current.price} : {...item.product,stock:0,options:[]}}
    }))
  },[activeTab])

  useEffect(()=>{
    const initial=setTimeout(reloadCatalog,0)
    const timer=setInterval(()=>{if (!document.hidden) void reloadCatalog()},30000)
    window.addEventListener('online',reloadCatalog)
    window.addEventListener('focus',reloadCatalog)
    return ()=>{
      clearTimeout(initial)
      clearInterval(timer)
      window.removeEventListener('online',reloadCatalog)
      window.removeEventListener('focus',reloadCatalog)
    }
  },[reloadCatalog])

  const [owner,setOwner]=useState<string>()
  const [syncError,setSyncError]=useState(false)
  const identity=account.loading?undefined:account.id??'guest'
  const packed=JSON.stringify({items:cart.map(i=>({id:i.product.id,size:i.selectedSize,color:i.selectedColor,quantity:i.quantity})),wishlist})
  const saved=useRef('')
  const importing=useRef<string|undefined>(undefined)
  useEffect(()=>{
    if(!identity||!ready||owner===identity)return
    let cancelled=false
    async function restore(){
      try{
        const basket=identity==='guest'?{}:(await tools('account')).basket
        if(cancelled)return
        if(Array.isArray(basket?.items)&&Array.isArray(basket.wishlist)){
          const items:CartItem[]=[]
          for(const line of basket.items){
            if(!line || !Number.isSafeInteger(line.quantity)||line.quantity<1)continue
            const {id,size,color,quantity}=line
            const p=products.find(x=>x.id===id)
            if(!p)continue
            const v=option(p,size,color)
            if(v)items.push({id:[id,size,color].join('_'),selectedSize:size,selectedColor:color,quantity,product:{...p,price:v.price??p.price}})
          }
          setCart(items)
          setWishlist(basket.wishlist.filter((id:unknown)=>typeof id==='string'))
          saved.current=JSON.stringify(basket)
        }else{
          let guest:unknown
          try{guest=JSON.parse(localStorage.getItem('dury_cart_items_v1')||'[]')}catch{guest=[]}
          const restored:CartItem[]=[]
          if(Array.isArray(guest))for(const line of guest){
            const p=products.find(x=>x.id===line?.product?.id)
            if(!p||!Number.isSafeInteger(line.quantity)||line.quantity<1)continue
            const {selectedSize,selectedColor,quantity}=line
            const v=option(p,selectedSize,selectedColor)
            if(v)restored.push({id:[p.id,selectedSize,selectedColor].join('_'),selectedSize,selectedColor,quantity,product:{...p,price:v.price??p.price}})
          }
          setCart(restored)
          setWishlist(getWishlistIds())
          importing.current=identity==='guest'?undefined:identity
          saved.current=''
        }
        setSyncError(false)
        setOwner(identity)
      }catch{if(!cancelled)setSyncError(true)}
    }
    void restore()
    return ()=>{cancelled=true}
  },[identity,owner,products,ready])
  useEffect(()=>{
    if(!identity||owner!==identity)return
    if(identity==='guest'){
      try{
        localStorage.setItem('dury_cart_items_v1',JSON.stringify(cart))
        localStorage.setItem('dury_wishlist_ids_v1',JSON.stringify(wishlist))
      }catch{queueMicrotask(()=>setSyncError(true))}
      return
    }
    if(saved.current===packed)return
    let cancelled=false
    const timer=setTimeout(async()=>{
      const {data}=await supabase.auth.getSession()
      if(cancelled||data.session?.user.id!==identity)return
      try{
        await tools('basket',JSON.parse(packed))
        if(!cancelled){
          if(importing.current===identity){
            localStorage.removeItem('dury_cart_items_v1')
            localStorage.removeItem('dury_wishlist_ids_v1')
            importing.current=undefined
          }
          saved.current=packed
          setSyncError(false)
        }
      }catch{if(!cancelled)setSyncError(true)}
    },250)
    return ()=>{cancelled=true;clearTimeout(timer)}
  },[identity,owner,packed,cart,wishlist])


  // Currency handler
  const handleCurrencyChange = (newCurrency: CurrencyMode) => {
    setCurrency(newCurrency);
    setStoredCurrency(newCurrency);
  };

  const handleLockManagerSession = async () => {
    navigatePath('/',true);
    await signOut();
  };

  // Wishlist handler
  const handleToggleWishlist = (productId: string) => {
    setWishlist(ids=>ids.includes(productId)?ids.filter(id=>id!==productId):[...ids,productId]);
  };

  // Cart operations
  const handleAddToCart = (product: Product, size: string, color: string, quantity: number) => {
    const itemKey = `${product.id}_${size}_${color}`;
    const existingIndex = cart.findIndex((i) => i.id === itemKey);

    if ((cart[existingIndex]?.quantity ?? 0)+quantity>available(product,size,color)) {
      alert('Not enough units for that selection, including the items in your bag.'); return false;
    }
    if (existingIndex >= 0) {
      const updated = [...cart];
      updated[existingIndex]={...updated[existingIndex],quantity:updated[existingIndex].quantity+quantity};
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
    return true;
  };

  const handleUpdateCartQuantity = (itemKey: string, delta: number) => {
    setCart(
      cart
        .map((i) => {
          if (i.id === itemKey) {
            const next = i.quantity + delta;
            if (delta>0 && next>available(i.product,i.selectedSize,i.selectedColor)) return i;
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

    if(tab==='home'||tab==='admin'||tab==='pos')setActiveTab(tab);
    if (tab==='shop') setSelectedCategory(category ?? 'all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Open policy dialog
  const handleOpenPolicy = (tab: 'shipping' | 'returns' | 'faq' | 'contact' | 'privacy' | 'terms') => {
    setPolicyModal({ isOpen: true, tab });
  };

  // Checkout order success
  const handleOrderSuccess = (_order: WebOrder) => {
    setCart([]);
    reloadCatalog();
  };

  // Filtered and Sorted Products for the Shop
  const categories=Array.from(new Map(products.map(p=>[p.category,p.categoryLabel])))
  const filteredProducts = products.filter((p) => {
    const matchesCategory = (!collection||p.collection===collection)&&(selectedCategory==='all'||p.category===selectedCategory);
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
  const featuredProducts = (copy.collection?products.filter(p=>p.collection===copy.collection):[...products].sort((a,b)=>Number(!!b.featured)-Number(!!a.featured))).slice(0,8);

  // Wishlist products
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  // Related products for currently viewed product
  const relatedProducts = selectedProduct
    ? products.filter((p) => p.id !== selectedProduct.id && p.category === selectedProduct.category).slice(0, 4)
    : [];

  if(activeTab==='admin'||activeTab==='pos'){
    if(account.loading)return <main role="status">Checking access…</main>
    if(activeTab==='admin' ? !account.canAdmin : !account.canSell){
      return <AccountDialog recovery={recovery} account={account} target={activeTab}
        onClose={()=>navigatePath('/',true)} onNavigate={handleNavigate}/>
    }
    if(activeTab==='pos')return <POSTerminal allowReturns={!account.blocked?.includes('returns')} key={account.id} staffId={account.id!} cashier={account.email || 'Staff'}
      products={products} onBackToStore={()=>handleNavigate('home')}
      onOpenAdmin={account.canAdmin ? ()=>handleNavigate('admin') : undefined}
      onCatalogChange={reloadCatalog} onLockSession={handleLockManagerSession}/>
    return <Suspense fallback={<p>Loading workspace…</p>}><AdminClothingManager blocked={account.blocked??[]} key={account.id+'-'+account.role+'-'+historyVisit} role={account.role!}
      section={adminSection} navigatePath={navigatePath}
      canManage={account.canManage} currency={currency} onBackToStore={()=>handleNavigate('home')}
      onLockSession={handleLockManagerSession} onOpenPos={account.canSell ? ()=>handleNavigate('pos') : undefined}/></Suspense>
  }

  return (
    <Content.Provider value={copy}><div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--color-ivory)' }}>
      {storeError && <p role="alert">Cannot refresh products. <button onClick={reloadCatalog}>Retry</button></p>}
      {/* 1. Announcement Bar */}
      <AnnouncementBar
        currency={currency}
        onCurrencyChange={handleCurrencyChange}
        onOpenStoreInfo={() => handleOpenPolicy('contact')}
      />

      {/* 2. Global Header */}
      <Header categories={categories}
        activeTab={activeTab}
        onNavigate={handleNavigate}
        cartCount={cart.reduce((acc, i) => acc + i.quantity, 0)}
        wishlistCount={wishlist.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenSizeGuide={() => setIsSizeGuideOpen(true)}
        totalProductsCount={products.length}
        signedIn={!!account.id}
        onOpenLogin={() => setIsAuthModalOpen(true)}
      />

      {/* 3. Main View Router */}
      <main style={{ flex: 1 }}>
        {copy.paused&&<p role="status" className="shop-notice">Online orders are temporarily paused.</p>}
        {section==='product'&&ready&&!selectedProduct&&<p className="shop-notice">This piece is unavailable. <button onClick={()=>navigatePath('/shop')}>Browse all pieces</button></p>}
        {activeTab==='track'?<Tracking/>:activeTab === 'shop' ? (
          /* ========================================================
             SHOP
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
                  <span>The Complete Collection &bull; {products.length} {products.length===1?'piece':'pieces'}</span>
                </div>

                <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-forest)', marginBottom: '0.65rem' }}>
                  {collection||'Handcrafted Ladies Clothes'}
                </h1>
                <p style={{ color: 'var(--color-muted-text)', fontSize: '0.98rem', lineHeight: 1.6 }}>
                  Explore our handcrafted collection of pure raw silks, airy Swiss lawn kurtas, relaxed linen kaftans, and hand-worked Pashmina shawls.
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
                      placeholder="Filter by name, fabric, or SKU..."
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

                    {(collection || selectedCategory !== 'all' || selectedSizeFilter !== 'all' || shopSearch) && (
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
                  <div className="collection-links">
                    {[...new Set(products.map(p=>p.collection).filter(Boolean))].map(name=><a key={name} href={appPath('/collection/'+encodeURIComponent(name))}>{name}</a>)}
                  </div>
                  {/* Category Filter Pills */}
                  <div style={{ display: 'flex', gap: '0.45rem', overflowX: 'auto', paddingBottom: '2px', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--color-muted-text)', marginRight: '4px' }}>Category:</span>
                    {[
                      { id: 'all', label: `All (${products.length})` },
                      ...categories.map(([id,label])=>({id,label})),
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
                  Showing <strong>{sortedProducts.length}</strong> of {products.length}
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
                navigatePath(copy.collection?'/collection/'+encodeURIComponent(copy.collection):'/shop');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onReadStory={() => setIsOurStoryOpen(true)}
              totalGarmentsCount={products.length}
            />

            {/* Craftsmanship Pillars */}
            <CraftsmanshipBar />

            {/* Shop by Collection Category Tiles */}
            <CollectionTiles products={products}
              onSelectCategory={(cat) => {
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
                    <h2 style={{ margin: 0 }}>{copy.collection||'Featured Ladies Outfits'}</h2>
                  </div>

                  <button
                    onClick={() => {
                      navigatePath(copy.collection?'/collection/'+encodeURIComponent(copy.collection):'/shop');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-secondary"
                    style={{ padding: '0.65rem 1.4rem' }}
                  >
                    <span>View full collection</span>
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
                navigatePath(copy.collection?'/collection/'+encodeURIComponent(copy.collection):'/shop');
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
      <Footer categories={categories}
        onNavigate={handleNavigate}
        onOpenPolicy={handleOpenPolicy}
        onOpenSizeGuide={() => setIsSizeGuideOpen(true)}
      />

      {/* 5. Modals and Drawers */}
      {/* Product Detail Modal */}
      <ProductDetailModal key={selectedProduct?.id}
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
      {syncError && <p className="sync-error" role="alert">Bag and wishlist could not sync. Check your connection.</p>}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        currency={currency}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveFromCart}
        onProceedToCheckout={() => {
          if(storeError || cart.some(i=>i.quantity>available(i.product,i.selectedSize,i.selectedColor))) {alert('Some items are no longer available in this quantity. Check your bag.');return}
          setIsCartOpen(false);
          if(copy.paused){window.alert('Online orders are temporarily paused.');return}
          setIsCheckoutOpen(true);
        }}
        onContinueShopping={() => {
          setIsCartOpen(false);
          navigatePath(copy.collection?'/collection/'+encodeURIComponent(copy.collection):'/shop');
        }}
      />

      {/* Checkout Modal */}
      <CheckoutModal key={String(isCheckoutOpen)+account.id}
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        userId={account.id} items={cart}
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
      <PolicyModal key={String(policyModal.isOpen)+policyModal.tab}
        isOpen={policyModal.isOpen}
        initialTab={policyModal.tab}
        onClose={() => setPolicyModal({ ...policyModal, isOpen: false })}
      />

      {isAuthModalOpen && <AccountDialog recovery={recovery} account={account} target={null}
        onClose={() => {setRecovery(false); setIsAuthModalOpen(false)}}
        onNavigate={tab => {setIsAuthModalOpen(false); handleNavigate(tab)}} />}
    </div></Content.Provider>
  );
}

export default App;
