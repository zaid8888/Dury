import {appPath} from '../../lib/paths'
import React, { useState } from 'react';
import type { Product } from '../../types';
import { Search, X, ArrowRight } from 'lucide-react';
import { formatPrice, type CurrencyMode } from '../../lib/storage';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  currency: CurrencyMode;
  onSelectProduct: (p: Product) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  products,
  currency,
  onSelectProduct,
}) => {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const results = query.trim()
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(query.trim().toLowerCase()) ||
          p.sku.toLowerCase().includes(query.trim().toLowerCase()) ||
          p.categoryLabel.toLowerCase().includes(query.trim().toLowerCase()) ||
          p.fabric.toLowerCase().includes(query.trim().toLowerCase())
      )
    : [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--color-ivory)',
          width: '95%',
          maxWidth: '640px',
          maxHeight: '80vh',
          borderRadius: 'var(--card-radius)',
          boxShadow: '0 24px 60px rgba(27, 43, 35, 0.25)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Search size={20} color="var(--color-forest)" />
          <input
            type="text"
            autoFocus
            placeholder="Search by name, fabric, or SKU..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              backgroundColor: 'transparent',
              fontSize: '1rem',
              fontFamily: 'inherit',
            }}
          />
          <button aria-label="Close search" onClick={onClose} style={{ color: 'var(--color-forest)', padding: '0.2rem' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem' }}>
          {!query.trim() ? (
            <div style={{ color: 'var(--color-muted-text)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 1rem' }}>
              <div>Popular searches: <em>Raw Silk</em>, <em>Linen Kaftan</em>, <em>Festive Kalidar</em>, <em>Pashmina Shawl</em>, <em>Chikankari</em></div>
            </div>
          ) : results.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-muted-text)' }}>
              No garments found matching &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ fontSize: '0.76rem', color: 'var(--color-muted-text)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Found {results.length} garments
              </div>
              {results.map((p) => (
                <div
                  key={p.id}
                  onClick={() => {
                    onClose();
                    onSelectProduct(p);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.85rem',
                    padding: '0.5rem',
                    borderRadius: '4px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--color-sand-light)',
                    cursor: 'pointer',
                  }}
                >
                  <img src={appPath(p.images[0])} alt="" style={{ width: '48px', height: '62px', objectFit: 'cover', borderRadius: '3px' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--color-champagne)', fontWeight: 600 }}>{p.categoryLabel} &bull; {p.sku}</div>
                    <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', color: 'var(--color-forest)' }}>{p.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-muted-text)' }}>{p.fabric}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--color-charcoal)' }}>{formatPrice(p.price, currency)}</div>
                    <ArrowRight size={14} color="var(--color-forest)" style={{ marginLeft: 'auto', marginTop: '4px' }} />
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
