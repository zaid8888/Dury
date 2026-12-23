import {appPath} from '../../lib/paths'
import { available } from '../../lib/commerce';
import React from 'react';
import type { CartItem } from '../../types';
import { X, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { formatPrice, type CurrencyMode } from '../../lib/storage';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  currency: CurrencyMode;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onProceedToCheckout: () => void;
  onContinueShopping: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  currency,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  onContinueShopping,
}) => {
  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div
        className="animate-drawer-right"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: '100%',
          maxWidth: '460px',
          backgroundColor: 'var(--color-ivory)',
          boxShadow: '-6px 0 30px rgba(27, 43, 35, 0.18)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 1002,
        }}
      >
        {/* Drawer Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--color-sand-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <ShoppingBag size={20} color="var(--color-forest)" />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', color: 'var(--color-forest)', margin: 0 }}>
              Shopping Bag ({items.reduce((acc, i) => acc + i.quantity, 0)})
            </h3>
          </div>

          <button onClick={onClose} aria-label="Close bag" style={{ padding: '0.4rem', color: 'var(--color-forest)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Drawer Content */}
        {items.length === 0 ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: 'var(--color-sand)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
                color: 'var(--color-forest)',
              }}
            >
              <ShoppingBag size={28} />
            </div>
            <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', color: 'var(--color-forest)', marginBottom: '0.5rem' }}>
              Your Bag is Empty
            </h4>
            <p style={{ fontSize: '0.86rem', color: 'var(--color-muted-text)', maxWidth: '260px', marginBottom: '1.5rem' }}>
              Explore our handmade collections of raw silks, festive kalidars, and breathable linen ensembles.
            </p>
            <button
              onClick={() => {
                onClose();
                onContinueShopping();
              }}
              className="btn-primary"
            >
              Explore the collection
            </button>
          </div>
        ) : (
          <>
            {/* Items List */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {items.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      gap: '1rem',
                      paddingBottom: '1.25rem',
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  >
                    <img
                      src={appPath(item.product.images[0])}
                      alt={item.product.name}
                      style={{
                        width: '74px',
                        height: '98px',
                        objectFit: 'cover',
                        borderRadius: '3px',
                        backgroundColor: 'var(--color-sand)',
                        flexShrink: 0,
                      }}
                    />

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--color-champagne)', fontWeight: 600, textTransform: 'uppercase' }}>
                            {item.product.categoryLabel}
                          </div>
                          <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', color: 'var(--color-forest)', margin: '0.1rem 0' }}>
                            {item.product.name}
                          </h4>
                        </div>

                        <button
                          onClick={() => onRemoveItem(item.id)}
                          aria-label="Remove item"
                          style={{ color: 'var(--color-muted-text)', padding: '0.2rem' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div style={{ fontSize: '0.78rem', color: 'var(--color-muted-text)', margin: '0.25rem 0' }}>
                        Size: <strong style={{ color: 'var(--color-charcoal)' }}>{item.selectedSize}</strong> &bull; Color: <strong style={{ color: 'var(--color-charcoal)' }}>{item.selectedColor}</strong>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.5rem' }}>
                        {/* Qty controls */}
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: '3px',
                            backgroundColor: 'var(--color-sand-light)',
                            fontSize: '0.8rem',
                          }}
                        >
                          <button
                            aria-label="Decrease quantity" onClick={() => onUpdateQuantity(item.id, -1)}
                            style={{ padding: '0.25rem 0.55rem', fontWeight: 600 }}
                          >
                            -
                          </button>
                          <span style={{ padding: '0 0.5rem', fontWeight: 600 }}>{item.quantity}</span>
                          {item.quantity>available(item.product,item.selectedSize,item.selectedColor) && <small role="alert">Only {available(item.product,item.selectedSize,item.selectedColor)} available</small>}
                          <button
                            disabled={item.quantity>=available(item.product,item.selectedSize,item.selectedColor)} aria-label="Increase quantity" onClick={() => onUpdateQuantity(item.id, 1)}
                            style={{ padding: '0.25rem 0.55rem', fontWeight: 600 }}
                          >
                            +
                          </button>
                        </div>

                        <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--color-charcoal)' }}>
                          {formatPrice(item.product.price * item.quantity, currency)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Drawer Footer & Checkout Action */}
            <div
              style={{
                padding: '1.25rem 1.5rem',
                borderTop: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--color-sand-light)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--color-muted-text)' }}>Subtotal</span>
                <span style={{ fontWeight: 600, fontSize: '1.1rem', color: 'var(--color-charcoal)' }}>
                  {formatPrice(subtotal, currency)}
                </span>
              </div>

              <p style={{ fontSize: '0.76rem', color: 'var(--color-muted-text)', marginBottom: '1.25rem', lineHeight: 1.4 }}>
                Taxes and delivery will be confirmed at checkout. Free standard shipping in Pakistan from Rs. 20,000.
              </p>

              <button
                onClick={onProceedToCheckout}
                className="btn-primary"
                style={{ width: '100%', padding: '0.95rem', justifyContent: 'center' }}
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={17} />
              </button>

              <div style={{ textAlign: 'center', marginTop: '0.75rem' }}>
                <button
                  onClick={() => {
                    onClose();
                    onContinueShopping();
                  }}
                  style={{ fontSize: '0.78rem', color: 'var(--color-forest)', textDecoration: 'underline' }}
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
