import {appPath} from '../../lib/paths'
import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

interface BrandStoryProps {
  onExploreCraft: () => void;
  onOpenOurStory: () => void;
}

export const BrandStory: React.FC<BrandStoryProps> = ({ onExploreCraft, onOpenOurStory }) => {
  return (
    <section
      style={{
        padding: 'var(--section-space) 0',
        backgroundColor: 'var(--color-sand-light)',
        borderTop: '1px solid var(--border-subtle)',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <div className="container">
        {/* Split Editorial Layout */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))',
            alignItems: 'center',
            gap: 'clamp(36px, 6vw, 80px)',
          }}
        >
          {/* Left: Artisanal Making Imagery */}
          <div style={{ position: 'relative' }}>
            <div
              style={{
                aspectRatio: '4/5',
                borderRadius: 'var(--card-radius)',
                overflow: 'hidden',
                backgroundColor: 'var(--color-sand)',
                border: '1px solid var(--border-subtle)',
                boxShadow: '0 16px 36px rgba(36, 35, 33, 0.09)',
              }}
            >
              <img
                src={appPath('/images/products/festive-kalidar.jpg')}
                alt="DURY slow artisan traditional Pakistani garment making process"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            {/* Overlapping Detail Frame */}
            <div
              style={{
                position: 'absolute',
                bottom: '-24px',
                right: '-24px',
                width: '180px',
                aspectRatio: '1/1',
                borderRadius: '4px',
                overflow: 'hidden',
                border: '4px solid var(--color-ivory)',
                boxShadow: '0 12px 28px rgba(36, 35, 33, 0.12)',
              }}
              className="hide-on-mobile"
            >
              <img
                src={appPath('/images/products/pashmina-shawl.jpg')}
                alt="Pakistani handcrafted embroidery detail"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          </div>

          {/* Right: Brand Ethos Text */}
          <div style={{ maxWidth: '560px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.78rem',
                fontWeight: 600,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: 'var(--color-champagne)',
                marginBottom: '1rem',
              }}
            >
              <Sparkles size={14} />
              <span>Our Atelier Philosophy</span>
            </div>

            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(2rem, 3.8vw, 3rem)',
                lineHeight: 1.15,
                color: 'var(--color-forest)',
                marginBottom: '1.25rem',
              }}
            >
              Rooted in Tradition. Designed for Today.
            </h2>

            <p
              style={{
                fontSize: '0.98rem',
                color: 'var(--color-charcoal)',
                lineHeight: 1.75,
                marginBottom: '1.25rem',
              }}
            >
              At DURY, we reject the hurried cycles of mass production. Each collection is shaped by a deep reverence for slow textile craftsmanship — hand-loomed khaddar, crisp combed lawn, and pure mulberry silks accented with delicate resham and sozni needlecraft.
            </p>

            <p
              style={{
                fontSize: '0.92rem',
                color: 'var(--color-muted-text)',
                lineHeight: 1.7,
                marginBottom: '2rem',
              }}
            >
              We craft garments with quiet intention: subtle cuts that honor modest grace while feeling effortless in contemporary life. Designed not merely for one season, but to be worn thoughtfully across the chapters of your life.
            </p>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button onClick={onOpenOurStory} className="btn-primary">
                <span>Discover Our Story</span>
                <ArrowRight size={16} />
              </button>

              <button onClick={onExploreCraft} className="btn-secondary">
                View collection
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
