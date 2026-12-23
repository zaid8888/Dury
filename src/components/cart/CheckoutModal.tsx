import {appPath} from '../../lib/paths'
import {marketing} from '../../lib/marketing'
import {useRates} from '../../lib/shipping'
import { tools } from '../../lib/tools'
import { useCheckout } from '../../lib/commerce';
import React, { useState } from 'react';
import type { CartItem, WebOrder } from '../../types';
import { X, CheckCircle2, ShieldAlert, Truck, CreditCard, Banknote, Building2 } from 'lucide-react';
import { formatPrice, type CurrencyMode } from '../../lib/storage';

interface CheckoutModalProps {
  userId?:string;
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  currency: CurrencyMode;
  onOrderSuccess: (order: WebOrder) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  userId,isOpen,
  onClose,
  items,
  currency,
  onOrderSuccess,
}) => {
  const [addresses,setAddresses]=useState<string[]>([])
  React.useEffect(()=>{
    if(userId && isOpen)void tools('account').then(data=>setAddresses(data?.profile?.addresses??[])).catch(()=>{})
  },[userId,isOpen])
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const {rates,refresh}=useRates(isOpen)
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');

  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bank_transfer' | 'card_demo'>('cod');
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: 'Lahore',
    country: 'Pakistan',
    postalCode: '',
    orderNotes: '',
  });

  const nation=formData.country.trim().toLowerCase()
  const city=formData.city.trim().toLowerCase()
  const rate=rates?.find(r=>r.country===nation&&r.city===city)??rates?.find(r=>r.country===nation&&!r.city)
  const isFreeShipping=nation==='pakistan'&&subtotal>=20000
  const shippingCost=shippingMethod==='standard'&&isFreeShipping?0:rate?.[shippingMethod]??0
  const [code,setCode]=useState('')
  const [offer,setOffer]=useState<{code:string;gross:number;saving:number}>()
  const [offerError,setOfferError]=useState('')
  const [checking,setChecking]=useState(false)
  const applied=offer?.gross===subtotal&&offer.code===code?offer:undefined
  const grandTotal=subtotal+shippingCost-(applied?.saving??0)
  async function quote(){
    setChecking(true);setOfferError('')
    try{
      const saving=await marketing<number>('quote',{code,gross:subtotal})
      setOffer({code,gross:subtotal,saving})
    }catch(e){setOfferError((e as Error).message)}
    finally{setChecking(false)}
  }
  const [copied,setCopied]=useState(false)
  const [orderCompleted, setOrderCompleted] = useState<WebOrder | null>(null);

  const {saving,submit}=useCheckout();
  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!rate||!city||!nation)return
    if (checking || (code && !applied))return
    if (!formData.fullName || !formData.phone || !formData.address) {
      alert('Please fill out all required contact and shipping details.');
      return;
    }

    const saved=await submit({channel:'web',coupon:applied?.code,items,method:paymentMethod,total:grandTotal,customer:formData,shipping:shippingMethod});
    if(!saved){refresh();return}
    const orderNumber=saved.reference;
    const newOrder: WebOrder = {
      id: saved.id,
      orderNumber,tracking:saved.tracking,
      createdAt: saved.createdAt,
      customer: { ...formData },
      items,
      subtotal,
      shipping: shippingCost,
      grandTotal,
      paymentMethod,
      status: 'Pending Review',
    };

    setOrderCompleted(newOrder);
    onOrderSuccess(newOrder);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={saving ? undefined : onClose}>
      <div
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--color-ivory)',
          width: '95%',
          maxWidth: '820px',
          maxHeight: '92vh',
          borderRadius: 'var(--card-radius)',
          boxShadow: '0 24px 60px rgba(27, 43, 35, 0.25)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--color-sand-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <img src={appPath('/images/dury-logo.jpeg')} alt="DURY" style={{ height: '32px' }} />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', color: 'var(--color-forest)', margin: 0 }}>
              {orderCompleted ? 'Order received' : 'Checkout'}
            </h3>
          </div>

          <button onClick={saving ? undefined : onClose} aria-label="Close checkout" style={{ padding: '0.4rem', color: 'var(--color-forest)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={{ overflowY: 'auto', padding: '1.75rem' }}>
          {orderCompleted ? (
            /* Order Success View */
            <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(38, 61, 50, 0.1)',
                  color: 'var(--color-forest)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1.25rem auto',
                }}
              >
                <CheckCircle2 size={36} />
              </div>

              <span style={{ fontSize: '0.8rem', color: 'var(--color-champagne)', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Bespoke Order Logged
              </span>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-forest)', margin: '0.5rem 0' }}>
                Thank You, {orderCompleted.customer.fullName}
              </h2>
              <p style={{ color: 'var(--color-muted-text)', fontSize: '0.92rem', maxWidth: '480px', margin: '0 auto 1.5rem auto' }}>
                Your order reference is <strong style={{ color: 'var(--color-charcoal)' }}>{orderCompleted.orderNumber}</strong>. Our atelier team will review your order before dispatch.
              </p>

              {orderCompleted.tracking&&<div className="order-status">
                <p>Save this private code to <a href={appPath('/track')}>track your order</a>.</p>
                <code>{orderCompleted.tracking}</code>
                <button type="button" className="btn-secondary" onClick={async()=>{
                  const text=orderCompleted.orderNumber+' · '+orderCompleted.tracking
                  try{await navigator.clipboard.writeText(text);setCopied(true)}catch{prompt('Save tracking details',text)}
                }}>{copied?'Copied':'Copy reference and code'}</button>
                <p>Unpaid orders expire after 24 hours unless confirmed.</p>
              </div>}
              {/* Order summary card */}
              <div
                style={{
                  maxWidth: '480px',
                  margin: '0 auto 2rem auto',
                  backgroundColor: 'var(--color-sand-light)',
                  padding: '1.25rem',
                  borderRadius: '4px',
                  border: '1px solid var(--border-subtle)',
                  textAlign: 'left',
                  fontSize: '0.86rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span>Delivery Address:</span>
                  <span style={{ fontWeight: 600 }}>{orderCompleted.customer.city}, {orderCompleted.customer.country}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span>Payment Mode:</span>
                  <span style={{ fontWeight: 600, textTransform: 'uppercase' }}>{orderCompleted.paymentMethod.replace('_', ' ')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span>Garments Ordered:</span>
                  <span style={{ fontWeight: 600 }}>{orderCompleted.items.reduce((a, b) => a + b.quantity, 0)} pieces</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.5rem', fontWeight: 700, fontSize: '0.98rem' }}>
                  <span>Total Amount:</span>
                  <span style={{ color: 'var(--color-forest)' }}>{formatPrice(orderCompleted.grandTotal, currency)}</span>
                </div>
              </div>

              <button onClick={saving ? undefined : onClose} className="btn-primary" style={{ padding: '0.85rem 2rem' }}>
                Back to DURY Storefront
              </button>
            </div>
          ) : (
            /* Checkout Form */
            <form onSubmit={handleSubmitOrder}>
              {!!addresses.length && <label>Saved address<select value="" onChange={e=>setFormData({...formData,address:e.target.value})}>
                <option value="">Select address</option>{addresses.map((a,i)=><option key={i}>{a}</option>)}</select></label>}
              {/* Honest Demo Disclaimer Note as required by brief */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                  backgroundColor: 'rgba(180, 154, 112, 0.12)',
                  border: '1px solid rgba(180, 154, 112, 0.35)',
                  borderRadius: '4px',
                  padding: '0.85rem 1rem',
                  marginBottom: '1.75rem',
                  fontSize: '0.82rem',
                  color: 'var(--color-charcoal)',
                }}
              >
                <ShieldAlert size={18} color="var(--color-champagne)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Demo checkout</strong> Use sample details. No payment will be taken. Unpaid, unconfirmed reservations expire after 24 hours.
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
                  gap: '2rem',
                }}
              >
                {/* Left: Contact & Shipping */}
                <div>
                  <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: 'var(--color-forest)', marginBottom: '1rem' }}>
                    1. Customer & Delivery Information
                  </h4>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        placeholder="e.g. Ayesha Khan"
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--button-radius)',
                          backgroundColor: 'var(--color-sand-light)',
                        }}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,155px),1fr))', gap: '0.75rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="client@domain.com"
                          style={{
                            width: '100%',
                            padding: '0.65rem 0.85rem',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: 'var(--button-radius)',
                            backgroundColor: 'var(--color-sand-light)',
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                          Phone / WhatsApp *
                        </label>
                        <input
                          type="tel"
                          required
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="0300-1234567"
                          style={{
                            width: '100%',
                            padding: '0.65rem 0.85rem',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: 'var(--button-radius)',
                            backgroundColor: 'var(--color-sand-light)',
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                        Street Address *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        placeholder="House / Apartment, Street, Phase / Block"
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--button-radius)',
                          backgroundColor: 'var(--color-sand-light)',
                        }}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,155px),1fr))', gap: '0.75rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                          City *
                        </label>
                        <input list="delivery-cities"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          style={{
                            width: '100%',
                            padding: '0.65rem 0.85rem',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: 'var(--button-radius)',
                            backgroundColor: 'var(--color-sand-light)',
                          }}
                        />
                        <datalist id="delivery-cities">
                          <option value="Lahore">Lahore</option>
                          <option value="Karachi">Karachi</option>
                          <option value="Islamabad">Islamabad</option>
                          <option value="Rawalpindi">Rawalpindi</option>
                          <option value="Faisalabad">Faisalabad</option>
                          <option value="Peshawar">Peshawar</option>
                          <option value="Multan">Multan</option>
                          <option value="Sialkot">Sialkot</option>
                          <option value="Quetta">Quetta</option>
                        </datalist>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                          Country
                        </label>
                        <input
                          type="text"
                          value={formData.country}
                          onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                          style={{
                            width: '100%',
                            padding: '0.65rem 0.85rem',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: 'var(--button-radius)',
                            backgroundColor: 'var(--color-sand-light)',
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                        Custom Stitching / Atelier Notes
                      </label>
                      <textarea
                        rows={2}
                        value={formData.orderNotes}
                        onChange={(e) => setFormData({ ...formData, orderNotes: e.target.value })}
                        placeholder="Mention custom shirt length, sleeve modification, or special delivery instructions"
                        style={{
                          width: '100%',
                          padding: '0.55rem 0.85rem',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--button-radius)',
                          backgroundColor: 'var(--color-sand-light)',
                          resize: 'vertical',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Right: Shipping, Payment, and Summary */}
                <div>
                  <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: 'var(--color-forest)', marginBottom: '1rem' }}>
                    2. Shipping & Payment Method
                  </h4>

                  {/* Shipping options */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.75rem',
                        border: shippingMethod === 'standard' ? '1.5px solid var(--color-forest)' : '1px solid var(--border-subtle)',
                        borderRadius: '4px',
                        backgroundColor: shippingMethod === 'standard' ? 'var(--color-sand)' : 'transparent',
                        cursor: 'pointer',
                        fontSize: '0.84rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="radio"
                          name="shipping"
                          checked={shippingMethod === 'standard'}
                          onChange={() => setShippingMethod('standard')}
                        />
                        <div>
                          <strong style={{ color: 'var(--color-forest)' }}>Standard delivery</strong>
                          <div style={{ fontSize: '0.74rem', color: 'var(--color-muted-text)' }}>
                            {isFreeShipping ? 'Complimentary from Rs. 20,000' : 'Reliable door-to-door courier'}
                          </div>
                        </div>
                      </div>
                      <span style={{ fontWeight: 600 }}>{isFreeShipping ? 'FREE' : rate?formatPrice(rate.standard,currency):'—'}</span>
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.75rem',
                        border: shippingMethod === 'express' ? '1.5px solid var(--color-forest)' : '1px solid var(--border-subtle)',
                        borderRadius: '4px',
                        backgroundColor: shippingMethod === 'express' ? 'var(--color-sand)' : 'transparent',
                        cursor: 'pointer',
                        fontSize: '0.84rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="radio"
                          name="shipping"
                          checked={shippingMethod === 'express'}
                          onChange={() => setShippingMethod('express')}
                        />
                        <div>
                          <strong style={{ color: 'var(--color-forest)' }}>Express delivery</strong>
                          <div style={{ fontSize: '0.74rem', color: 'var(--color-muted-text)' }}>Priority air cargo handling</div>
                        </div>
                      </div>
                      <span style={{ fontWeight: 600 }}>{rate?formatPrice(rate.express,currency):'—'}</span>
                    </label>
                  </div>

                  <div style={{margin:'1rem 0'}}>
                    <label>Coupon code (optional)
                      <input style={{display:"block",width:"100%",padding:"0.65rem",border:"1px solid var(--border-subtle)",borderRadius:4,margin:"6px 0"}} aria-label="Coupon code" maxLength={24} disabled={checking||saving} value={code} onChange={e=>{setCode(e.target.value.trim().toUpperCase());setOffer(undefined);setOfferError('')}}/>
                    </label>
                    {code&&<button type="button" disabled={checking||saving} className="btn-secondary" onClick={()=>applied?setCode(''):void quote()}>{applied?'Remove':'Apply coupon'}</button>}
                    <p role="status">{applied?'You save '+formatPrice(applied.saving,currency):offerError|| (code?'Apply or clear this code before ordering.':'')}</p>
                  </div>
                  {!rate&&<div role="status">{!rates?'Loading shipping rates…':rates.length?'No shipping rate for this destination. Check city and country.':'Could not load shipping rates.'} <button type="button" onClick={refresh}>Retry</button></div>}
                  {/* Payment Methods */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem',
                        padding: '0.75rem',
                        border: paymentMethod === 'cod' ? '1.5px solid var(--color-forest)' : '1px solid var(--border-subtle)',
                        borderRadius: '4px',
                        backgroundColor: paymentMethod === 'cod' ? 'var(--color-sand)' : 'transparent',
                        cursor: 'pointer',
                        fontSize: '0.84rem',
                      }}
                    >
                      <input type="radio" name="payment" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                      <Banknote size={17} color="var(--color-forest)" />
                      <div>
                        <strong>Cash on Delivery (Pakistan Only)</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-muted-text)' }}>Pay cash to courier upon inspecting parcel</div>
                      </div>
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem',
                        padding: '0.75rem',
                        border: paymentMethod === 'bank_transfer' ? '1.5px solid var(--color-forest)' : '1px solid var(--border-subtle)',
                        borderRadius: '4px',
                        backgroundColor: paymentMethod === 'bank_transfer' ? 'var(--color-sand)' : 'transparent',
                        cursor: 'pointer',
                        fontSize: '0.84rem',
                      }}
                    >
                      <input type="radio" name="payment" checked={paymentMethod === 'bank_transfer'} onChange={() => setPaymentMethod('bank_transfer')} />
                      <Building2 size={17} color="var(--color-forest)" />
                      <div>
                        <strong>Raast / Direct Bank Transfer</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-muted-text)' }}>Demo only. Do not transfer funds.</div>
                      </div>
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem',
                        padding: '0.75rem',
                        border: paymentMethod === 'card_demo' ? '1.5px solid var(--color-forest)' : '1px solid var(--border-subtle)',
                        borderRadius: '4px',
                        backgroundColor: paymentMethod === 'card_demo' ? 'var(--color-sand)' : 'transparent',
                        cursor: 'pointer',
                        fontSize: '0.84rem',
                      }}
                    >
                      <input type="radio" name="payment" checked={paymentMethod === 'card_demo'} onChange={() => setPaymentMethod('card_demo')} />
                      <CreditCard size={17} color="var(--color-forest)" />
                      <div>
                        <strong>Credit / Debit Card (Safe Demo Handoff)</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-muted-text)' }}>Demo payment simulation — no real card charged</div>
                      </div>
                    </label>
                  </div>

                  {/* Order Summary Box */}
                  <div
                    style={{
                      backgroundColor: 'var(--color-sand-light)',
                      border: '1px solid var(--border-subtle)',
                      padding: '1rem',
                      borderRadius: '4px',
                      fontSize: '0.84rem',
                      marginBottom: '1.25rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                      <span style={{ color: 'var(--color-muted-text)' }}>Garments ({items.reduce((a, b) => a + b.quantity, 0)})</span>
                      <span>{formatPrice(subtotal, currency)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                      <span style={{ color: 'var(--color-muted-text)' }}>Shipping & Courier</span>
                      <span>{!rate?'—':shippingCost === 0 ? 'FREE' : formatPrice(shippingCost, currency)}</span>
                    </div>
                    {applied&&<p>{applied.code} · −{formatPrice(applied.saving,currency)}</p>}
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.6rem', marginTop: '0.4rem', fontWeight: 700, fontSize: '1.05rem', color: 'var(--color-forest)' }}>
                      <span>Grand Total</span>
                      <span>{rate?formatPrice(grandTotal, currency):'—'}</span>
                    </div>
                  </div>

                  <button
                    type="submit" disabled={saving||checking||!!(code&&!applied)||!rate||!city}
                    className="btn-primary"
                    style={{ width: '100%', padding: '1rem', justifyContent: 'center' }}
                  >
                    <Truck size={17} />
                    <span>{saving ? "Placing order..." : "Place demo order"}</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
