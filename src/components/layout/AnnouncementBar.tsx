import {useContent} from '../../lib/site'
import React, { useState } from 'react';
import type { CurrencyMode } from '../../lib/storage';

interface AnnouncementBarProps {
  currency: CurrencyMode;
  onCurrencyChange: (c: CurrencyMode) => void;
  onOpenStoreInfo: () => void;
}

export const AnnouncementBar: React.FC<AnnouncementBarProps> = ({
  currency,
  onCurrencyChange,
  onOpenStoreInfo,
}) => {
  const copy=useContent()
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    <aside aria-label="Announcement" style={{
      backgroundColor: 'var(--color-sand-light)',
      color: 'var(--color-charcoal)',
      fontSize: '0.8rem',
      letterSpacing: '0.04em',
      padding: '0.45rem 1.25rem',
      borderBottom: '1px solid var(--border-subtle)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '0.75rem',
      zIndex: 100,
      position: 'relative'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <span style={{
          display: 'inline-block',
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          backgroundColor: 'var(--color-champagne)'
        }} />
        <span style={{ fontWeight: 500, fontSize: '0.78rem' }}>
          {copy.banner||'Handcrafted with intention • Complimentary bespoke sizing on all bespoke orders'}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        <button
          onClick={onOpenStoreInfo}
          style={{
            color: 'var(--color-forest)',
            opacity: 0.9,
            fontSize: '0.78rem',
            textDecoration: 'underline',
            textUnderlineOffset: '2px',
            fontWeight: 500,
          }}
          title="Atelier Hours & Location"
        >
          Atelier & Showroom
        </button>

        {/* Currency Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem' }}>
          <span style={{ opacity: 0.7, color: 'var(--color-muted-text)' }}>Currency:</span>
          <button
            onClick={() => onCurrencyChange('PKR')}
            style={{
              color: currency === 'PKR' ? 'var(--color-forest)' : 'var(--color-muted-text)',
              fontWeight: currency === 'PKR' ? 700 : 400,
              padding: '0.1rem 0.35rem',
              borderRadius: '2px',
              backgroundColor: currency === 'PKR' ? 'rgba(38, 61, 50, 0.08)' : 'transparent',
              border: currency === 'PKR' ? '1px solid rgba(38, 61, 50, 0.18)' : '1px solid transparent',
            }}
          >
            PKR (Rs.)
          </button>
          <span style={{ opacity: 0.4 }}>|</span>
          <button
            onClick={() => onCurrencyChange('USD')}
            style={{
              color: currency === 'USD' ? 'var(--color-forest)' : 'var(--color-muted-text)',
              fontWeight: currency === 'USD' ? 700 : 400,
              padding: '0.1rem 0.35rem',
              borderRadius: '2px',
              backgroundColor: currency === 'USD' ? 'rgba(38, 61, 50, 0.08)' : 'transparent',
              border: currency === 'USD' ? '1px solid rgba(38, 61, 50, 0.18)' : '1px solid transparent',
            }}
          >
            USD ($)
          </button>
        </div>

        <button
          onClick={() => setVisible(false)}
          aria-label="Close announcement"
          style={{
            color: 'var(--color-muted-text)',
            opacity: 0.7,
            fontSize: '0.9rem',
            lineHeight: 1,
            padding: '0.1rem 0.3rem',
            cursor: 'pointer',
          }}
        >
          &times;
        </button>
      </div>
    </aside>
  );
};
