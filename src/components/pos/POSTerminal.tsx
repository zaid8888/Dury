import {appPath} from '../../lib/paths'
import {finance,defaultConfig,type Config} from '../../lib/finance'
import { Register } from './Register'
import React, { useState, useEffect, useRef } from 'react';
import type { Product, POSCartItem, POSSale, POSSaleItem } from '../../types';
import {
  Search,
  Store,
  Clock,
  User,
  ShoppingBag,
  Trash2,
  Printer,
  History,
  RotateCcw,
  SlidersHorizontal,
  ArrowLeft,
  Banknote,
  CreditCard,
  Building2,
  Lock,
} from 'lucide-react';
import { POSReceiptModal } from './POSReceiptModal';
import { supabase } from '../../lib/account';
import { option, available, useCheckout } from '../../lib/commerce';

interface POSTerminalProps {
  products: Product[];
  onBackToStore: () => void;
  allowReturns:boolean;
  staffId:string;
  cashier: string;
  onOpenAdmin?: () => void;
  onCatalogChange: () => void;
  onLockSession?: () => void;
}

export const POSTerminal: React.FC<POSTerminalProps> = ({
  products,
  onBackToStore,
  allowReturns,staffId,cashier,
  onOpenAdmin,
  onCatalogChange,
  onLockSession,
}) => {
  // Clock state
  const [timeString, setTimeString] = useState('');
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(
        now.toLocaleDateString('en-PK', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Search and Category filters
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');

  // Active register ticket state
  const [cartItems, setCartItems] = useState<POSCartItem[]>([]);
  const [customerName, setCustomerName] = useState('Walk-in Client');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const configKey='dury_register_config_'+staffId
  const [config,setConfig]=useState<Config>(()=>JSON.parse(localStorage.getItem(configKey)||'null')??defaultConfig)
  const [creditCode,setCreditCode]=useState('')
  useEffect(()=>{
    let current=true
    if(navigator.onLine)void finance<Config>('config').then(c=>{
      if(!current||!c)return
      setConfig(c)
      localStorage.setItem(configKey,JSON.stringify(c))
    }).catch(()=>{})
    return ()=>{current=false}
  },[products,configKey])
  const [manualTax, setTaxPercent] = useState<number>(0);
  const taxPercent=config.tax??manualTax
  const [paymentMethod, setPaymentMethod] = useState<POSSale['paymentMethod']>('Cash');
  const [tenderedAmount, setTenderedAmount] = useState<string>('');

  const [cash,setCash]=useState('')
  const lookupVersion=useRef(0)
  const [lookup,setLookup]=useState('')
  const heldKey='dury_held_'+staffId
  const queue='dury_pending_'+staffId+'_'
  const [held,setHeld]=useState<Array<{
    items:POSCartItem[];name:string;phone:string;tax:number;discount:number
  }>>(()=>JSON.parse(localStorage.getItem(heldKey)||'[]'))
  useEffect(()=>{localStorage.setItem(heldKey,JSON.stringify(held))},[held,heldKey])
  function hold(){
    setHeld([...held,{items:cartItems,name:customerName,phone:customerPhone,tax:taxPercent,discount:discountPercent}])
    resetTicket()
  }
  function resume(index:number){
    const ticket=held[index]
    const current=ticket.items.map(i=>{
      const product=products.find(p=>p.id===i.product.id)
      if (!product || (option(product,i.selectedSize,i.selectedColor)?.price??product.price)!==i.unitPrice || available(product,i.selectedSize,i.selectedColor)<i.quantity) return null
      return {...i,product}
    })
    if(current.includes(null) && !window.confirm('Price or availability changed. Restore this ticket for review? Remove and re-add affected items before payment.')) return
    setCartItems(current.map((item,i)=>item ?? ticket.items[i]))
    lookupVersion.current++
    setCustomerName(ticket.name);setCustomerPhone(ticket.phone)
    setDiscountPercent(ticket.discount);setTaxPercent(ticket.tax)
    setHeld(held.filter((_,i)=>i!==index))
    setTenderedAmount('');setCash('');setLookup('');setPaymentMethod('Cash')
  }
  async function findCustomer(){
    const request=++lookupVersion.current
    setLookup('Searching...')
    const {data,error}=await supabase.rpc('dury_lookup',{number_input:customerPhone})
    if(request!==lookupVersion.current)return
    if (error || !data) {setLookup(error?'Lookup unavailable':'No matching customer');return}
    setCustomerName(data.name)
    setCustomerPhone(data.phone)
    setLookup('Customer found')
  }

  // Selected variants for each product in the catalog grid
  const [selectedVariants, setSelectedVariants] = useState<Record<string, { size: string; color: string }>>({});

  // Receipt Modal state
  const [activeReceipt, setActiveReceipt] = useState<POSSale | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historySales, setHistorySales] = useState<POSSale[]>([]);
  const {saving,submit}=useCheckout(queue)
  const [historyError,setHistoryError]=useState(false)
  async function history(){
    const {data,error}=await supabase.rpc('dury_receipts')
    setHistoryError(!!error)
    setHistorySales(data || [])
  }
  useEffect(()=>{const timer=setTimeout(history,0);return ()=>clearTimeout(timer)},[])

  // Helper for variant selection
  const getProductVariant = (product: Product) => {
    return (
      selectedVariants[product.id] || {
        size: product.options?.[0]?.size || product.sizes[0] || 'M',
        color: product.options?.[0]?.color || product.colors[0]?.name || 'Standard',
      }
    );
  };

  const setProductVariantSize = (productId: string, size: string) => {
    const current = selectedVariants[productId] || {
      size,
      color: products.find((p) => p.id === productId)?.colors[0]?.name || 'Standard',
    };
    setSelectedVariants({
      ...selectedVariants,
      [productId]: { ...current, size },
    });
  };

  const setProductVariantColor = (productId: string, color: string) => {
    const current = selectedVariants[productId] || {
      size: products.find((p) => p.id === productId)?.sizes[0] || 'M',
      color,
    };
    setSelectedVariants({
      ...selectedVariants,
      [productId]: { ...current, color },
    });
  };

  // Add item to active POS bill
  const handleAddToBill = (product: Product, scanned?:{size:string;color:string}) => {


    const variant = scanned??getProductVariant(product);
    const price=option(product,variant.size,variant.color)?.price??product.price;
    const stock=available(product,variant.size,variant.color);
    if (!stock) return;
    const itemKey = `${product.id}_${variant.size}_${variant.color}`;

    const existingIndex = cartItems.findIndex((i) => i.id === itemKey);
    if (existingIndex >= 0) {
      const existing = cartItems[existingIndex];
      if (existing.quantity >= stock) {
        alert(`Cannot add more than ${stock} available units in inventory.`);
        return;
      }
      const updated = [...cartItems];
      updated[existingIndex] = { ...existing, quantity: existing.quantity + 1 };
      setCartItems(updated);
    } else {
      setCartItems([
        ...cartItems,
        {
          id: itemKey,
          product,
          selectedSize: variant.size,
          selectedColor: variant.color,
          quantity: 1,
          unitPrice: price,
        },
      ]);
    }
  };

  const handleUpdateQuantity = (itemId: string, delta: number) => {
    setCartItems(
      cartItems
        .map((item) => {
          if (item.id === itemId) {
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) return null;
            const current=products.find(p=>p.id===item.product.id);
            const stock=current ? available(current,item.selectedSize,item.selectedColor) : 0;
            if (delta>0 && nextQty > stock) {
              alert(`Only ${stock} available in stock.`);
              return item;
            }
            return { ...item, quantity: nextQty };
          }
          return item;
        })
        .filter(Boolean) as POSCartItem[]
    );
  };

  const handleRemoveFromBill = (itemId: string) => {
    setCartItems(cartItems.filter((i) => i.id !== itemId));
  };

  const handleClearTicket = () => {
    if (cartItems.length > 0 && window.confirm('Clear active POS bill ticket?')) {
      resetTicket();
    }
  };

  const resetTicket = () => {
    lookupVersion.current++
    setCreditCode('');setCartItems([]);setCash('');setLookup('');
    setCustomerName('Walk-in Client');
    setCustomerPhone('');
    setDiscountPercent(0);
    setTaxPercent(0);
    setPaymentMethod('Cash');
    setTenderedAmount('');
  };

  // Calculations
  const subtotal = cartItems.reduce((acc, i) => acc + i.unitPrice * i.quantity, 0);
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = Math.round((taxableAmount * taxPercent) / 100);
  const grandTotal = taxableAmount + taxAmount;

  const tenderedNum = Number(tenderedAmount) || 0;
  const split=Number(cash)
  const invalidSplit=paymentMethod==='Split' && (!Number.isInteger(split) || split<=0 || split>=grandTotal)
  const changeAmount = paymentMethod === 'Cash' && tenderedNum > grandTotal ? tenderedNum - grandTotal : 0;

  // Checkout and complete sale
  const handleCheckoutSale = async () => {
    if (cartItems.length === 0) {
      alert('Active ticket is empty. Please select garments to bill.');
      return;
    }

    if (paymentMethod === 'Cash' && tenderedNum < grandTotal) {
      alert(`Tendered cash (Rs. ${tenderedNum.toLocaleString()}) is less than Total Due (Rs. ${grandTotal.toLocaleString()}).`);
      return;
    }

    if(invalidSplit || saving) return
    if(discountPercent>config.limit)return alert('Reduce the discount to your authorized limit.')
    if(paymentMethod==='Store credit'&&!creditCode.trim())return alert('Enter the customer payment code.')
    const saleItems: POSSaleItem[] = cartItems.map((item) => ({
      productId: item.product.id,
      productName: item.product.name,
      sku: option(item.product,item.selectedSize,item.selectedColor)?.sku??item.product.sku,
      size: item.selectedSize,
      color: item.selectedColor,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.unitPrice * item.quantity,
    }));

    const saved=await submit({channel:'pos',creditCode:paymentMethod==='Store credit'?creditCode.trim():undefined,items:cartItems,method:paymentMethod,total:grandTotal,
      customer:{fullName:customerName.trim() || 'Walk-in Guest',phone:customerPhone.trim()},
      discount:discountPercent,tax:taxPercent,tender:tenderedNum,cash:paymentMethod==='Split'?split:undefined})
    if (!saved) {onCatalogChange();return}
    const receiptNumber=saved.reference;

    const newSale: POSSale = {
      heading:config.heading,footer:config.footer,paper:config.paper,
      id: saved.id,
      receiptNumber,
      timestamp: saved.createdAt,
      cashier,
      customerName: customerName.trim() || 'Walk-in Guest',
      customerPhone: customerPhone.trim() || undefined,
      items: saleItems,
      subtotal,
      discountPercent,
      discountAmount,
      taxPercent,
      taxAmount,
      grandTotal,
      paymentMethod,
      cashPortion:paymentMethod==='Split'?split:undefined,
      cardPortion:paymentMethod==='Split'?grandTotal-split:undefined,
      tenderedAmount: paymentMethod === 'Cash' ? tenderedNum : grandTotal,
      changeAmount: paymentMethod === 'Cash' ? changeAmount : 0,
    };

    if (!saved.queued) {void history();onCatalogChange()}
    setActiveReceipt(saved.receipt??newSale);
    resetTicket();
  };

  // Filter products for left catalog
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) || p.options?.some(v=>v.sku?.toLowerCase().includes(searchTerm.toLowerCase())) ||
      p.categoryLabel.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = activeCategory === 'all' || p.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div style={{ backgroundColor: '#ECE7DE', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top POS Navbar */}
      <nav
        style={{
          backgroundColor: 'var(--color-forest)',
          color: 'var(--color-ivory)',
          padding: '0.65rem 1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '2px solid var(--color-champagne)',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button
            onClick={onBackToStore}
            style={{
              color: 'var(--color-ivory)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              opacity: 0.85,
            }}
          >
            <ArrowLeft size={16} />
            <span>Storefront</span>
          </button>

          <div style={{ width: '1px', height: '18px', backgroundColor: 'rgba(255, 255, 255, 0.2)' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <img
              src={appPath('/images/dury-logo.png')}
              alt="DURY"
              style={{
                height: '34px',
                width: 'auto',
                display: 'block',
                filter: 'brightness(0) invert(0.95)',
              }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                DURY Atelier POS
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--color-champagne-light)' }}>
                Boutique Register &bull; Terminal 01
              </div>
            </div>
          </div>
        </div>

        {/* Center: Live Clock & Cashier */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', fontSize: '0.82rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', opacity: 0.9 }}>
            <Clock size={15} color="var(--color-champagne)" />
            <span>{timeString}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <User size={15} color="var(--color-champagne)" />
            <span>{cashier} | Demo POS</span>
          </div>
        </div>

        {/* Right: History, Admin & Lock quick switches */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          {onLockSession && (
            <button
              onClick={onLockSession}
              style={{
                backgroundColor: 'rgba(161, 59, 59, 0.25)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: 'var(--color-ivory)',
                padding: '0.4rem 0.75rem',
                borderRadius: '4px',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                cursor: 'pointer',
              }}
              title="Lock Register & End Staff Session"
            >
              <Lock size={13} />
              <span>Lock Register</span>
            </button>
          )}

          <button
            onClick={() => {void history();setShowHistoryModal(true)}}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              color: 'var(--color-ivory)',
              padding: '0.4rem 0.8rem',
              borderRadius: '4px',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <History size={15} />
            <span>{historyError?'Retry sales log':'Sales log ('+historySales.length+')'}</span>
          </button>

          {onOpenAdmin && <button
            onClick={onOpenAdmin}
            style={{
              backgroundColor: 'var(--color-champagne)',
              color: 'var(--color-white)',
              padding: '0.4rem 0.85rem',
              borderRadius: '4px',
              fontSize: '0.8rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <SlidersHorizontal size={14} />
            <span>Clothing Manager</span>
          </button>}
        </div>
      </nav>

      <Register allowReturns={allowReturns} products={products} queue={queue} synced={()=>{void history();onCatalogChange()}}/>
      {/* Main Split Layout: Left Catalog Grid (60%) | Right Active Ticket Register (40%) */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'minmax(400px, 1.4fr) minmax(360px, 1fr)',
          height: 'calc(100vh - 60px)',
          overflow: 'hidden',
        }}
        className="pos-split-grid"
      >
        {/* Left Column: Product Search & Fast Catalog */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#F5F0E8',
            borderRight: '1px solid var(--border-subtle)',
            overflow: 'hidden',
          }}
        >
          {/* Search & Category Tabs Bar */}
          <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#EDE6DA', borderBottom: '1px solid var(--border-subtle)' }}>
            <div style={{ position: 'relative', marginBottom: '0.65rem' }}>
              <Search size={17} color="var(--color-forest)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search or enter an exact SKU and press Enter"
                onKeyDown={e=>{
                  if(e.key!=='Enter' || e.repeat || saving)return
                  for(const garment of products){
                    const match=garment.options?.find(v=>v.sku && v.sku.toLowerCase()===searchTerm.trim().toLowerCase())
                    if(match){
                      if(!match.available)return alert('Scanned variant is sold out.')
                      handleAddToBill(garment,match);setSearchTerm('');return
                    }
                  }
                  const p=products.find(x=>x.sku.toLowerCase()===searchTerm.trim().toLowerCase())
                  if(!p)return
                  const v=getProductVariant(p)
                  if(!available(p,v.size,v.color)) return alert('Choose an available size and color.')
                  if(p.options && p.options.length>1 && !window.confirm('Add '+p.sku+' / '+v.size+' / '+v.color+'?'))return
                  handleAddToBill(p);setSearchTerm('')
                }}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem 0.6rem 2.3rem',
                  fontSize: '0.9rem',
                  border: '1.5px solid var(--color-forest)',
                  borderRadius: '4px',
                  backgroundColor: '#FFFFFF',
                  outline: 'none',
                }}
              />
            </div>

            {/* Category Filter Pills */}
            <div style={{ display: 'flex', gap: '0.4rem', overflowX: 'auto', paddingBottom: '2px' }}>
              {[
                { id: 'all', label: 'All garments' },
                ...Array.from(new Map(products.map(p=>[p.category,p.categoryLabel])),([id,label])=>({id,label})),
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '20px',
                    fontSize: '0.78rem',
                    fontWeight: activeCategory === cat.id ? 700 : 500,
                    backgroundColor: activeCategory === cat.id ? 'var(--color-forest)' : '#FFFFFF',
                    color: activeCategory === cat.id ? 'var(--color-ivory)' : 'var(--color-charcoal)',
                    border: '1px solid var(--border-subtle)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Catalog Cards Grid */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                gap: '0.85rem',
              }}
            >
              {filteredProducts.map((p) => {
                const variant = getProductVariant(p);
                const stock=available(p,variant.size,variant.color);
                const isOutOfStock = stock <= 0;

                return (
                  <div
                    key={p.id}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '4px',
                      border: '1px solid var(--border-subtle)',
                      padding: '0.65rem',
                      display: 'flex',
                      flexDirection: 'column',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                      opacity: isOutOfStock ? 0.6 : 1,
                    }}
                  >
                    <div style={{ position: 'relative', width: '100%', aspectRatio: '1/1', borderRadius: '3px', overflow: 'hidden', marginBottom: '0.5rem', backgroundColor: '#EDE6DA' }}>
                      <img src={appPath(option(p,variant.size,variant.color)?.photo??p.images[0])} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <span
                        style={{
                          position: 'absolute',
                          top: '4px',
                          right: '4px',
                          backgroundColor: isOutOfStock ? '#b83b3b' : stock <= 5 ? '#d97706' : 'var(--color-forest)',
                          color: '#fff',
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: '3px',
                        }}
                      >
                        {isOutOfStock ? 'Sold Out' : `${stock} left`}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.7rem', color: 'var(--color-champagne)', fontWeight: 600, textTransform: 'uppercase' }}>
                      {p.sku}
                    </div>

                    <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--color-forest)', lineHeight: 1.25, minHeight: '34px' }}>
                      {p.name}
                    </div>

                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--color-charcoal)', margin: '0.35rem 0' }}>
                      Rs. {(option(p,variant.size,variant.color)?.price??p.price).toLocaleString()}
                    </div>

                    {/* Inline Size Picker */}
                    <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      {p.sizes.slice(0, 4).map((sz) => (
                        <button
                          key={sz}
                          onClick={() => setProductVariantSize(p.id, sz)}
                          style={{
                            padding: '2px 5px',
                            fontSize: '0.7rem',
                            borderRadius: '2px',
                            fontWeight: variant.size === sz ? 700 : 400,
                            backgroundColor: variant.size === sz ? 'var(--color-forest)' : '#F5F0E8',
                            color: variant.size === sz ? '#FFF' : '#333',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>

                    {/* Inline Color Picker */}
                    <div style={{ display: 'flex', gap: '4px', alignItems: 'center', marginBottom: '0.4rem' }}>
                      {p.colors.map((c, i) => (
                        <button
                          key={i}
                          onClick={() => setProductVariantColor(p.id, c.name)}
                          title={c.name}
                          style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            backgroundColor: c.hex,
                            border: variant.color === c.name ? '2px solid var(--color-forest)' : '1px solid rgba(0,0,0,0.2)',
                            padding: 0,
                            cursor: 'pointer',
                          }}
                        />
                      ))}
                      <span style={{ fontSize: '0.68rem', color: '#666', marginLeft: '2px' }}>{variant.color}</span>
                    </div>

                    {/* Add to Bill Button */}
                    <button
                      onClick={() => handleAddToBill(p)}
                      disabled={isOutOfStock}
                      style={{
                        marginTop: 'auto',
                        backgroundColor: isOutOfStock ? '#ccc' : 'var(--color-forest)',
                        color: 'var(--color-ivory)',
                        padding: '0.45rem',
                        borderRadius: '3px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <ShoppingBag size={14} />
                      <span>{isOutOfStock ? 'Out of Stock' : '+ Add to Bill'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Active Bill & Checkout Register (40%) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#FFFFFF',
            borderLeft: '1px solid var(--border-subtle)',
            overflowY: 'auto',
          }}
        >
          {/* Customer & Ticket Header */}
          <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#F8F5F0', borderBottom: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '0.92rem', color: 'var(--color-forest)' }}>
                <Store size={18} />
                <span>Active Register Ticket</span>
              </div>

              {cartItems.length > 0 && (
                <button
                  onClick={handleClearTicket}
                  style={{
                    fontSize: '0.75rem',
                    color: '#b83b3b',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}
                >
                  <RotateCcw size={13} />
                  <span>Clear</span>
                </button>
              )}
            </div>

            <div className="register-tools">
              <button disabled={!cartItems.length || saving} onClick={hold}>Hold ticket</button>
              <select aria-label="Resume ticket" disabled={!!cartItems.length || saving || !held.length} value=""
                onChange={e=>resume(Number(e.target.value))}>
                <option value="" disabled>Resume ({held.length})</option>
                {held.map((t,i)=><option key={i} value={i}>#{i+1} {t.name} / {t.items.length} lines</option>)}
              </select>
              <button disabled={saving || !customerPhone.trim()} onClick={findCustomer}>Find by phone</button>
              {lookup && <small role="status">{lookup}</small>}
              {!!held.length && <small>Saved for this account on this device. Stock is not reserved.</small>}
            </div>
            {/* Customer Inputs */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '0.5rem' }}>
              <input
                type="text"
                placeholder="Client Name (Walk-in)"
                value={customerName}
                onChange={(e) => {lookupVersion.current++;setLookup('');setCustomerName(e.target.value)}}
                style={{
                  padding: '0.4rem 0.65rem',
                  fontSize: '0.8rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '3px',
                  backgroundColor: '#FFFFFF',
                }}
              />
              <input
                type="tel"
                placeholder="Phone (0300...)"
                value={customerPhone}
                onChange={(e) => {lookupVersion.current++;setCustomerPhone(e.target.value);setLookup('')}}
                style={{
                  padding: '0.4rem 0.65rem',
                  fontSize: '0.8rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '3px',
                  backgroundColor: '#FFFFFF',
                }}
              />
            </div>
          </div>

          {/* Ticket Items List */}
          <div style={{ flex: 1, minHeight: 130, overflowY: 'auto', padding: '0.85rem 1.25rem' }}>
            {cartItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-muted-text)' }}>
                <ShoppingBag size={36} color="var(--color-forest)" style={{ opacity: 0.35, margin: '0 auto 0.75rem auto' }} />
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>Ticket is empty</div>
                <div style={{ fontSize: '0.8rem', marginTop: '0.2rem' }}>Select garments from the left catalog to start billing</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {cartItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.55rem',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '4px',
                      backgroundColor: '#FDFBF7',
                    }}
                  >
                    <img src={appPath(item.product.images[0])} alt="" style={{ width: '40px', height: '50px', objectFit: 'cover', borderRadius: '2px' }} />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--color-forest)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.product.name}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--color-muted-text)' }}>
                        {item.selectedSize} &bull; {item.selectedColor} &bull; Rs. {item.unitPrice.toLocaleString()}
                      </div>
                    </div>

                    {/* Qty modifier */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid var(--border-subtle)', borderRadius: '3px', backgroundColor: '#FFF' }}>
                      <button onClick={() => handleUpdateQuantity(item.id, -1)} style={{ padding: '2px 7px', fontSize: '0.8rem', fontWeight: 700 }}>
                        -
                      </button>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, minWidth: '18px', textAlign: 'center' }}>{item.quantity}</span>
                      <button onClick={() => handleUpdateQuantity(item.id, 1)} style={{ padding: '2px 7px', fontSize: '0.8rem', fontWeight: 700 }}>
                        +
                      </button>
                    </div>

                    {/* Line total */}
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', minWidth: '70px', textAlign: 'right' }}>
                      Rs. {(item.unitPrice * item.quantity).toLocaleString()}
                    </div>

                    <button onClick={() => handleRemoveFromBill(item.id)} style={{ color: '#b83b3b', padding: '2px' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pricing Adjustments & Discounts */}
          <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#F8F5F0', borderTop: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              {/* Discount pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem' }}>
                <span style={{ fontWeight: 600, color: 'var(--color-muted-text)' }}>Discount:</span>
                {[0, 5, 10, 15].filter(d=>d<=config.limit).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDiscountPercent(d)}
                    style={{
                      padding: '2px 7px',
                      borderRadius: '3px',
                      fontWeight: discountPercent === d ? 700 : 400,
                      backgroundColor: discountPercent === d ? 'var(--color-forest)' : '#FFF',
                      color: discountPercent === d ? '#FFF' : '#333',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {d}%
                  </button>
                ))}
              </div>

              {/* Tax toggle */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem' }}>
                <span style={{ fontWeight: 600, color: 'var(--color-muted-text)' }}>Sales Tax:</span>
                {(config.tax===null?[0,5,16]:[config.tax]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTaxPercent(t)}
                    style={{
                      padding: '2px 7px',
                      borderRadius: '3px',
                      fontWeight: taxPercent === t ? 700 : 400,
                      backgroundColor: taxPercent === t ? 'var(--color-forest)' : '#FFF',
                      color: taxPercent === t ? '#FFF' : '#333',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {t}%
                  </button>
                ))}
              </div>
            </div>

            {/* Numerical Totals */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '0.82rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-muted-text)' }}>Subtotal:</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>
              {discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#263D32', fontWeight: 600 }}>
                  <span>Discount ({discountPercent}%):</span>
                  <span>-Rs. {discountAmount.toLocaleString()}</span>
                </div>
              )}
              {taxAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-muted-text)' }}>
                  <span>GST Tax ({taxPercent}%):</span>
                  <span>+Rs. {taxAmount.toLocaleString()}</span>
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontWeight: 800,
                  fontSize: '1.25rem',
                  color: 'var(--color-forest)',
                  borderTop: '1.5px solid var(--color-forest)',
                  paddingTop: '6px',
                  marginTop: '4px',
                }}
              >
                <span>NET TOTAL DUE:</span>
                <span>Rs. {grandTotal.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Payment Method Selector & Cash Tendered */}
          <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#EDE6DA', borderTop: '1px solid var(--border-subtle)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(66px,1fr))', gap: '0.35rem', marginBottom: '0.65rem' }}>
              {[
                { id: 'Cash', icon: <Banknote size={15} /> },
                { id: 'Card', icon: <CreditCard size={15} /> },
                { id: 'Raast / Bank', icon: <Building2 size={15} /> },
                { id: 'Split', icon: <Store size={15} /> },
                { id: 'Store credit',icon:<CreditCard size={15}/> },
              ].map((pm) => (
                <button
                  key={pm.id}
                  onClick={() => {setCreditCode('');setPaymentMethod(pm.id as POSSale['paymentMethod'])}}
                  style={{
                    padding: '0.45rem 0.2rem',
                    borderRadius: '4px',
                    fontSize: '0.74rem',
                    fontWeight: paymentMethod === pm.id ? 700 : 500,
                    backgroundColor: paymentMethod === pm.id ? 'var(--color-forest)' : '#FFFFFF',
                    color: paymentMethod === pm.id ? '#FFFFFF' : 'var(--color-charcoal)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                  }}
                >
                  {pm.icon}
                  <span>{pm.id}</span>
                </button>
              ))}
            </div>

            {paymentMethod==='Store credit'&&<div className="register-tools">
              <label>Customer payment code <input value={creditCode} autoComplete="off" maxLength={12} onChange={e=>setCreditCode(e.target.value)}/></label>
              <small>Online only · Generate a code for the full amount from the customer account.</small>
            </div>}
            {paymentMethod==='Split' && <div className="register-tools">
              <label>Cash (Rs.) <input type="number" min="1" max={grandTotal-1} value={cash} onChange={e=>setCash(e.target.value)}/></label>
              <span>{invalidSplit?'Enter a partial cash amount':'Card Rs. '+(grandTotal-split).toLocaleString()}</span>
            </div>}
            {/* If Cash: show fast note buttons and change calculator */}
            {paymentMethod === 'Cash' && (
              <div style={{ backgroundColor: '#FFF', padding: '0.65rem', borderRadius: '4px', border: '1px solid var(--border-subtle)', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.45rem' }}>
                  {[1000, 5000, 10000, 20000, 50000].map((note) => (
                    <button
                      key={note}
                      onClick={() => setTenderedAmount(String(note))}
                      style={{
                        flex: 1,
                        padding: '3px 0',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        backgroundColor: '#F5F0E8',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '3px',
                      }}
                    >
                      +{note >= 1000 ? `${note / 1000}k` : note}
                    </button>
                  ))}
                  <button
                    onClick={() => setTenderedAmount(String(grandTotal))}
                    style={{
                      padding: '3px 6px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      backgroundColor: 'var(--color-champagne)',
                      color: '#fff',
                      borderRadius: '3px',
                    }}
                  >
                    Exact
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Cash Received (Rs.):</div>
                  <input
                    type="number"
                    value={tenderedAmount}
                    onChange={(e) => setTenderedAmount(e.target.value)}
                    placeholder="e.g. 20000"
                    style={{
                      width: '130px',
                      padding: '0.35rem 0.5rem',
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '3px',
                      textAlign: 'right',
                    }}
                  />
                </div>

                {changeAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.4rem', paddingTop: '0.4rem', borderTop: '1px dashed #ccc', color: 'var(--color-forest)', fontWeight: 700, fontSize: '0.88rem' }}>
                    <span>Change to Return:</span>
                    <span>Rs. {changeAmount.toLocaleString()}</span>
                  </div>
                )}
              </div>
            )}

            {/* Charge and Complete CTA */}
            <button
              onClick={handleCheckoutSale}
              disabled={saving || invalidSplit || cartItems.length === 0}
              className="btn-primary"
              style={{
                width: '100%',
                padding: '0.95rem',
                fontSize: '0.95rem',
                justifyContent: 'center',
                backgroundColor: cartItems.length === 0 ? '#999' : 'var(--color-forest)',
                cursor: cartItems.length === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              <Printer size={18} />
              <span>Complete Sale & Print Receipt (Rs. {grandTotal.toLocaleString()})</span>
            </button>
          </div>
        </div>
      </div>

      {/* POS Receipt Modal */}
      <POSReceiptModal
        sale={activeReceipt}
        onClose={() => setActiveReceipt(null)}
        onNewSale={() => {
          setActiveReceipt(null);
          resetTicket();
        }}
      />

      {/* POS Past Sales History Modal */}
      {showHistoryModal && (
        <div className="modal-backdrop" onClick={() => setShowHistoryModal(false)}>
          <div
            className="animate-slide-up"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#FFFFFF',
              width: '95%',
              maxWidth: '720px',
              maxHeight: '85vh',
              borderRadius: 'var(--card-radius)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '1.25rem', backgroundColor: 'var(--color-forest)', color: 'var(--color-ivory)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                <History size={18} />
                <span>Original POS receipts before returns</span>
              </div>
              <button onClick={() => setShowHistoryModal(false)} style={{ color: 'var(--color-ivory)' }}>
                ✕
              </button>
            </div>

            <div style={{ overflowY: 'auto', padding: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ backgroundColor: '#F5F0E8', padding: '1rem', borderRadius: '4px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#666', textTransform: 'uppercase' }}>POS receipts</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--color-forest)' }}>{historySales.length}</div>
                </div>
                <div style={{ backgroundColor: '#F5F0E8', padding: '1rem', borderRadius: '4px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#666', textTransform: 'uppercase' }}>Total Revenue</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--color-forest)' }}>
                    Rs. {historySales.reduce((a, b) => a + b.grandTotal, 0).toLocaleString()}
                  </div>
                </div>
                <div style={{ backgroundColor: '#F5F0E8', padding: '1rem', borderRadius: '4px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#666', textTransform: 'uppercase' }}>Avg. Transaction</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--color-forest)' }}>
                    Rs. {historySales.length > 0 ? Math.round(historySales.reduce((a, b) => a + b.grandTotal, 0) / historySales.length).toLocaleString() : 0}
                  </div>
                </div>
              </div>

              {historySales.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#888' }}>No sales recorded yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {historySales.map((s) => (
                    <div
                      key={s.id}
                      style={{
                        padding: '0.85rem',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '4px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        backgroundColor: '#FAF7F2',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--color-forest)' }}>{s.receiptNumber}</div>
                        <div style={{ fontSize: '0.75rem', color: '#666' }}>
                          {new Date(s.timestamp).toLocaleString()} &bull; Client: {s.customerName || 'Walk-in'} &bull; {s.paymentMethod}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#555', marginTop: '2px' }}>
                          {s.items.length} items: {s.items.map((i) => `${i.productName} (${i.size})`).join(', ')}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--color-charcoal)' }}>
                          Rs. {s.grandTotal.toLocaleString()}
                        </div>
                        <button
                          onClick={() => {
                            setActiveReceipt(s);
                            setShowHistoryModal(false);
                          }}
                          className="btn-secondary"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                        >
                          View / Print Slip
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 900px) {
          .pos-split-grid {
            grid-template-columns: 1fr !important;
            height: auto !important;
          }
        }
      `}</style>
    </div>
  );
};
