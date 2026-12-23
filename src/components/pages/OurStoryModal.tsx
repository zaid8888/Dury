import {appPath} from '../../lib/paths'
import {useContent} from '../../lib/site'
import React from 'react';
import { X, Feather, Scissors } from 'lucide-react';

interface OurStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OurStoryModal: React.FC<OurStoryModalProps> = ({ isOpen, onClose }) => {
  const copy=useContent()
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--color-ivory)',
          width: '95%',
          maxWidth: '820px',
          maxHeight: '90vh',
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
            <img src={appPath('/images/dury-logo.jpeg')} alt="DURY" style={{ height: '36px' }} />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', color: 'var(--color-forest)', margin: 0 }}>
              The DURY Story & Atelier
            </h3>
          </div>

          <button onClick={onClose} aria-label="Close" style={{ padding: '0.4rem', color: 'var(--color-forest)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={{ overflowY: 'auto', padding: 'clamp(1.5rem, 3vw, 2.5rem)' }}>
          {copy.about?<p style={{whiteSpace:'pre-wrap'}}>{copy.about}</p>:<>
          <div style={{ textAlign: 'center', maxWidth: '580px', margin: '0 auto 2.5rem auto' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--color-champagne)', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              Handcrafted With Intention
            </span>
            <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-forest)', fontSize: '2.4rem', margin: '0.4rem 0 0.85rem 0' }}>
              Timeless Pieces for Every Chapter
            </h2>
            <p style={{ color: 'var(--color-muted-text)', fontSize: '0.95rem', lineHeight: 1.7 }}>
              DURY was founded on a simple, quiet belief: that clothing should be made slowly, worn thoughtfully, and crafted to outlast transient fashion seasons.
            </p>
          </div>

          <div
            style={{
              width: '100%',
              aspectRatio: '16/9',
              borderRadius: '4px',
              overflow: 'hidden',
              backgroundColor: 'var(--color-sand)',
              marginBottom: '2.5rem',
            }}
          >
            <img
              src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80"
              alt="DURY atelier tailoring"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: '2rem', marginBottom: '2.5rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-forest)', marginBottom: '0.5rem' }}>
                <Feather size={18} color="var(--color-champagne)" />
                <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', margin: 0 }}>Natural Fibres</h4>
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--color-charcoal)', lineHeight: 1.65 }}>
                We work almost exclusively with pure natural textiles: raw mulberry silk, 100% fine combed Swiss lawn, Belgian linen, and hand-spun village khaddar. These textiles breathe in summer heat and keep their dignified silhouette year after year.
              </p>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-forest)', marginBottom: '0.5rem' }}>
                <Scissors size={18} color="var(--color-champagne)" />
                <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', margin: 0 }}>Subtle Needlework</h4>
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--color-charcoal)', lineHeight: 1.65 }}>
                Our embroideries draw from historical Pakistani techniques: resham thread shading, sozni needlepoint, delicate marori cords, and shadow-work chikankari. We believe needlework should elevate the garment, never overpower the wearer.
              </p>
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--color-sand-light)',
              padding: '1.5rem',
              borderRadius: '4px',
              border: '1px solid var(--border-subtle)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', color: 'var(--color-forest)', marginBottom: '0.4rem', fontStyle: 'italic' }}>
              &ldquo;Made slowly. Worn thoughtfully.&rdquo;
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-muted-text)', maxWidth: '520px', margin: '0 auto', lineHeight: 1.6 }}>
              Whether you visit our boutique atelier in Gulberg III, Lahore, or order from abroad, every piece is individually inspected, carefully pressed, and packed in breathable muslin for its journey to you.
            </p>
          </div>
          </>}
        </div>
      </div>
    </div>
  );
};
