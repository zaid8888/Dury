import React, { useState } from 'react';
import type { ProductCategory } from '../../types';
import { ArrowUpRight, CheckCircle2, Lock } from 'lucide-react';

interface FooterProps {
  onNavigate: (tab: string, category?: ProductCategory) => void;
  onOpenPolicy: (type: 'shipping' | 'returns' | 'faq' | 'contact') => void;
  onOpenSizeGuide: () => void;
  isManagerAuth?: boolean;
  onRequestManagerAccess?: (target: 'pos' | 'admin') => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  onOpenPolicy,
  onOpenSizeGuide,
  isManagerAuth = false,
  onRequestManagerAccess,
}) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSuccess, setNewsletterSuccess] = useState(false);
  const [currentYear] = useState(() => new Date().getFullYear());

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail || !newsletterEmail.includes('@')) return;
    setNewsletterSuccess(true);
    setTimeout(() => {
      setNewsletterEmail('');
    }, 4000);
  };

  return (
    <footer
      style={{
        backgroundColor: 'var(--color-forest)',
        color: 'var(--color-ivory)',
        paddingTop: 'clamp(56px, 7vw, 96px)',
        paddingBottom: '40px',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="container">
        {/* Top Footer Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 'clamp(32px, 5vw, 64px)',
            marginBottom: '64px',
          }}
        >
          {/* Brand Col */}
          <div style={{ maxWidth: '340px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <img
                src="/images/dury-logo.png"
                alt="DURY"
                style={{
                  height: '46px',
                  width: 'auto',
                  display: 'block',
                  filter: 'brightness(0) invert(0.95)',
                }}
              />
            </div>
            <p
              style={{
                fontSize: '0.92rem',
                color: 'rgba(245, 240, 232, 0.78)',
                lineHeight: 1.7,
                marginBottom: '1.25rem',
              }}
            >
              Handcrafted with intention. We celebrate slow Pakistani tailoring, organic natural fibres, and meticulous needlecraft designed for enduring wear.
            </p>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-champagne)', fontStyle: 'italic' }}>
              &ldquo;Made slowly. Worn thoughtfully.&rdquo;
            </div>
          </div>

          {/* Shop Col */}
          <div>
            <h4
              style={{
                color: 'var(--color-ivory)',
                fontSize: '1rem',
                fontFamily: 'var(--font-heading)',
                letterSpacing: '0.04em',
                marginBottom: '1.25rem',
                textTransform: 'uppercase',
              }}
            >
              The Collections
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.88rem' }}>
              <li>
                <button
                  onClick={() => onNavigate('shop')}
                  style={{ color: 'rgba(245, 240, 232, 0.75)', textAlign: 'left' }}
                >
                  All 30 Ladies Clothes
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('shop', 'pret')}
                  style={{ color: 'rgba(245, 240, 232, 0.75)', textAlign: 'left' }}
                >
                  Luxury Pret & Raw Silk
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('shop', 'festive')}
                  style={{ color: 'rgba(245, 240, 232, 0.75)', textAlign: 'left' }}
                >
                  Festive & Kalidars
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('shop', 'modest')}
                  style={{ color: 'rgba(245, 240, 232, 0.75)', textAlign: 'left' }}
                >
                  Modest Kaftans & Abayas
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('shop', 'everyday')}
                  style={{ color: 'rgba(245, 240, 232, 0.75)', textAlign: 'left' }}
                >
                  Everyday Cotton Co-ords
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('shop', 'shawls')}
                  style={{ color: 'rgba(245, 240, 232, 0.75)', textAlign: 'left' }}
                >
                  Pashmina & Organza Shawls
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Care Col */}
          <div>
            <h4
              style={{
                color: 'var(--color-ivory)',
                fontSize: '1rem',
                fontFamily: 'var(--font-heading)',
                letterSpacing: '0.04em',
                marginBottom: '1.25rem',
                textTransform: 'uppercase',
              }}
            >
              Client Care & Atelier
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.88rem' }}>
              <li>
                <button
                  onClick={onOpenSizeGuide}
                  style={{ color: 'rgba(245, 240, 232, 0.75)', textAlign: 'left' }}
                >
                  Bespoke Size Guide (Inches & CM)
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenPolicy('shipping')}
                  style={{ color: 'rgba(245, 240, 232, 0.75)', textAlign: 'left' }}
                >
                  Shipping & Delivery Timeline
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenPolicy('returns')}
                  style={{ color: 'rgba(245, 240, 232, 0.75)', textAlign: 'left' }}
                >
                  Returns & Exchanges Policy
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenPolicy('faq')}
                  style={{ color: 'rgba(245, 240, 232, 0.75)', textAlign: 'left' }}
                >
                  Frequently Asked Questions
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenPolicy('contact')}
                  style={{ color: 'rgba(245, 240, 232, 0.75)', textAlign: 'left' }}
                >
                  Contact Atelier Team
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    if (isManagerAuth) {
                      onNavigate('pos');
                    } else if (onRequestManagerAccess) {
                      onRequestManagerAccess('pos');
                    } else {
                      onNavigate('pos');
                    }
                  }}
                  style={{
                    color: 'var(--color-champagne)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontWeight: 600,
                  }}
                  title={isManagerAuth ? "Open Boutique POS" : "Staff Only (PIN Protected)"}
                >
                  <span>Boutique POS System</span>
                  {isManagerAuth ? <ArrowUpRight size={14} /> : <Lock size={12} style={{ opacity: 0.8 }} />}
                </button>
              </li>
            </ul>
          </div>

          {/* Newsletter / Atelier Gazette Col */}
          <div>
            <h4
              style={{
                color: 'var(--color-ivory)',
                fontSize: '1rem',
                fontFamily: 'var(--font-heading)',
                letterSpacing: '0.04em',
                marginBottom: '1.25rem',
                textTransform: 'uppercase',
              }}
            >
              The Atelier Gazette
            </h4>
            <p
              style={{
                fontSize: '0.85rem',
                color: 'rgba(245, 240, 232, 0.78)',
                lineHeight: 1.6,
                marginBottom: '1rem',
              }}
            >
              Receive early invitations to limited fabric releases and seasonal collections. No spam, ever.
            </p>

            <form onSubmit={handleNewsletterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  required
                  style={{
                    flex: 1,
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.85rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: 'var(--button-radius)',
                    color: 'var(--color-ivory)',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  className="btn-champagne"
                  style={{
                    padding: '0.65rem 1.1rem',
                    fontSize: '0.8rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Join
                </button>
              </div>

              {newsletterSuccess && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.78rem',
                    color: '#98c199',
                    marginTop: '0.3rem',
                  }}
                >
                  <CheckCircle2 size={14} />
                  <span>Thank you for joining our atelier circle (Demo subscription recorded).</span>
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            paddingTop: '2rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.8rem',
            color: 'rgba(245, 240, 232, 0.65)',
            gap: '1rem',
          }}
        >
          <div>
            &copy; {currentYear} DURY. Handcrafted with intention. All rights reserved.
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
            <button
              onClick={() => onOpenPolicy('returns')}
              style={{ color: 'inherit' }}
            >
              Privacy & Data Policy
            </button>
            <button
              onClick={() => onOpenPolicy('shipping')}
              style={{ color: 'inherit' }}
            >
              Terms of Service
            </button>
            <button
              onClick={() => {
                if (isManagerAuth) {
                  onNavigate('admin');
                } else if (onRequestManagerAccess) {
                  onRequestManagerAccess('admin');
                } else {
                  onNavigate('admin');
                }
              }}
              style={{
                color: 'var(--color-champagne)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
              title={isManagerAuth ? "Open Clothing Manager" : "Manager Only (PIN Protected)"}
            >
              <span>Admin Clothing Manager</span>
              {!isManagerAuth && <Lock size={11} style={{ opacity: 0.8 }} />}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
