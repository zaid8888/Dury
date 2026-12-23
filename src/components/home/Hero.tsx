import {appPath} from '../../lib/paths'
import {useContent} from '../../lib/site'
import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

interface HeroProps {
  onExploreCollection: () => void;
  onReadStory: () => void;
  totalGarmentsCount: number;
}

export const Hero: React.FC<HeroProps> = ({
  onExploreCollection,
  onReadStory,
  totalGarmentsCount,
}) => {
  const copy=useContent()
  return (
    <section
      style={{
        position: 'relative',
        backgroundColor: 'var(--color-ivory)',
        overflow: 'hidden',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))',
            alignItems: 'center',
            gap: 'clamp(32px, 5vw, 64px)',
            minHeight: 'clamp(540px, 78vh, 760px)',
            paddingTop: 'clamp(32px, 4vw, 56px)',
            paddingBottom: 'clamp(48px, 6vw, 72px)',
          }}
        >
          {/* Left: Editorial Narrative & CTAs */}
          <div style={{ maxWidth: '620px', zIndex: 2 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                backgroundColor: 'rgba(38, 61, 50, 0.07)',
                color: 'var(--color-forest)',
                padding: '0.35rem 0.85rem',
                borderRadius: '20px',
                fontSize: '0.8rem',
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                marginBottom: '1.5rem',
              }}
            >
              <Sparkles size={14} color="var(--color-champagne)" />
              <span>Autumn / Winter &bull; {totalGarmentsCount} {totalGarmentsCount===1?'piece':'pieces'}</span>
            </div>

            <h1
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(2.75rem, 5.5vw, 4.5rem)',
                lineHeight: 1.08,
                color: 'var(--color-forest)',
                marginBottom: '1.25rem',
                fontWeight: 500,
              }}
            >
              {copy.heading||'Timeless Pieces for Every Chapter.'}
            </h1>

            <p
              style={{
                fontSize: 'clamp(1rem, 1.3vw, 1.18rem)',
                color: 'var(--color-muted-text)',
                lineHeight: 1.7,
                marginBottom: '2.25rem',
                maxWidth: '520px',
              }}
            >
              {copy.intro||'Handcrafted with intention. Rooted in traditional Pakistani needlecraft, slow artisanal fabrics, and refined modern silhouettes made to be treasured.'}
            </p>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <button
                onClick={onExploreCollection}
                className="btn-primary"
                style={{
                  padding: '1rem 2.2rem',
                  fontSize: '0.92rem',
                }}
              >
                <span>{copy.cta||'Explore the Collection'}</span>
                <ArrowRight size={17} />
              </button>

              <button
                onClick={onReadStory}
                className="btn-secondary"
                style={{
                  padding: '1rem 2rem',
                  fontSize: '0.92rem',
                }}
              >
                Our Story & Atelier
              </button>
            </div>

            {/* Quick Guarantees / Badges */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1.5rem',
                marginTop: '2.75rem',
                paddingTop: '1.5rem',
                borderTop: '1px solid var(--border-subtle)',
                fontSize: '0.82rem',
                color: 'var(--color-muted-text)',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <strong style={{ color: 'var(--color-forest)', display: 'block', fontSize: '0.92rem' }}>100% Pure Fibres</strong>
                Mulberry silk, Swiss lawn & linen
              </div>
              <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-subtle)' }} />
              <div>
                <strong style={{ color: 'var(--color-forest)', display: 'block', fontSize: '0.92rem' }}>Bespoke Tailoring</strong>
                Complimentary custom measurements
              </div>
              <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-subtle)' }} />
              <div>
                <strong style={{ color: 'var(--color-forest)', display: 'block', fontSize: '0.92rem' }}>Size & Fit</strong>
                Find your size in our guide
              </div>
            </div>
          </div>

          {/* Right: Editorial Image Collage */}
          <div
            style={{
              position: 'relative',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            {/* Main Portrait Frame */}
            <div
              style={{
                width: '100%',
                maxWidth: '460px',
                aspectRatio: '3/4',
                position: 'relative',
                borderRadius: 'var(--card-radius)',
                overflow: 'hidden',
                backgroundColor: 'var(--color-sand)',
                boxShadow: '0 16px 40px rgba(36, 35, 33, 0.12)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <img
                src={appPath(copy.image||'/images/products/hero-raw-silk.jpg')}
                alt="DURY Artisanal Traditional Pakistani Pret Collection Editorial - Raw Silk 3-Piece"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center top',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  padding: '1.25rem',
                  background: 'linear-gradient(to top, rgba(27, 43, 35, 0.85), transparent)',
                  color: 'var(--color-ivory)',
                }}
              >
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-champagne-light)' }}>
                  Heritage Autumn
                </div>
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.3rem', fontWeight: 500 }}>
                  Zahra Embroidered Raw Silk 3-Piece
                </div>
              </div>
            </div>

            {/* Floating Detail Accent Card */}
            <div
              style={{
                position: 'absolute',
                bottom: '-20px',
                left: '-20px',
                backgroundColor: 'var(--color-ivory)',
                padding: '1rem 1.25rem',
                borderRadius: '4px',
                border: '1px solid var(--border-subtle)',
                boxShadow: '0 12px 30px rgba(36, 35, 33, 0.12)',
                maxWidth: '220px',
                zIndex: 3,
              }}
              className="floating-hero-accent"
            >
              <div style={{ fontSize: '0.72rem', color: 'var(--color-champagne)', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                Handcrafted Needlework
              </div>
              <div style={{ fontSize: '0.86rem', color: 'var(--color-forest)', fontWeight: 600, marginTop: '2px' }}>
                Pure Resham & Marori Cord Detail
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .floating-hero-accent { display: none !important; }
        }
      `}</style>
    </section>
  );
};
