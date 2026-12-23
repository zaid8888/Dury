import {appPath} from '../../lib/paths'
import React from 'react';
import type { Product } from '../../types';
import { X, Heart, Trash2 } from 'lucide-react';
import { formatPrice, type CurrencyMode } from '../../lib/storage';

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  wishlistProducts: Product[];
  currency: CurrencyMode;
  onRemoveWishlist: (id: string) => void;
  onSelectProduct: (product: Product) => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  isOpen,
  onClose,
  wishlistProducts,
  currency,
  onRemoveWishlist,
  onSelectProduct,
}) => {
  if (!isOpen) return null;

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
          maxWidth: '420px',
          backgroundColor: 'var(--color-ivory)',
          boxShadow: '-6px 0 30px rgba(27, 43, 35, 0.18)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 1002,
        }}
      >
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Heart size={20} color="#b83b3b" fill="#b83b3b" />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', color: 'var(--color-forest)', margin: 0 }}>
              Saved Garments ({wishlistProducts.length})
            </h3>
          </div>

          <button onClick={onClose} aria-label="Close" style={{ padding: '0.4rem', color: 'var(--color-forest)' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1.5rem' }}>
          {wishlistProducts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-muted-text)' }}>
              <Heart size={36} color="var(--color-sage)" style={{ margin: '0 auto 0.75rem auto' }} />
              <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--color-forest)' }}>Your wishlist is empty</div>
              <div style={{ fontSize: '0.82rem', marginTop: '0.3rem' }}>Click the heart icon on any garment to save it for later.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {wishlistProducts.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    gap: '0.75rem',
                    paddingBottom: '1rem',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <img
                    src={appPath(p.images[0])}
                    alt={p.name}
                    style={{ width: '64px', height: '85px', objectFit: 'cover', borderRadius: '3px', cursor: 'pointer' }}
                    onClick={() => {
                      onClose();
                      onSelectProduct(p);
                    }}
                  />

                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <h4
                        style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', color: 'var(--color-forest)', cursor: 'pointer' }}
                        onClick={() => {
                          onClose();
                          onSelectProduct(p);
                        }}
                      >
                        {p.name}
                      </h4>
                      <button aria-label="Remove saved item" onClick={() => onRemoveWishlist(p.id)} style={{ color: 'var(--color-muted-text)', padding: '2px' }}>
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div style={{ fontSize: '0.75rem', color: 'var(--color-champagne)', fontWeight: 600 }}>{p.categoryLabel}</div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--color-charcoal)', marginTop: 'auto' }}>
                      {formatPrice(p.price, currency)}
                    </div>

                    <button
                      onClick={() => {
                        onClose();
                        onSelectProduct(p);
                      }}
                      style={{
                        marginTop: '0.4rem',
                        fontSize: '0.78rem',
                        color: 'var(--color-forest)',
                        textAlign: 'left',
                        textDecoration: 'underline',
                      }}
                    >
                      View Options & Order
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
