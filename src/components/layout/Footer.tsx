import {appPath} from '../../lib/paths'
import {marketing} from '../../lib/marketing'
import React, { useState } from 'react';
import type { ProductCategory } from '../../types';
import { CheckCircle2 } from 'lucide-react';

interface FooterProps {
  categories:[string,string][];
  onNavigate: (tab: string, category?: ProductCategory) => void;
  onOpenPolicy: (type: 'shipping' | 'returns' | 'faq' | 'contact' | 'privacy' | 'terms') => void;
  onOpenSizeGuide: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  categories,onNavigate,
  onOpenPolicy,
  onOpenSizeGuide,
}) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSuccess, setNewsletterSuccess] = useState(false);
  const [currentYear] = useState(() => new Date().getFullYear());

  const [problem,setProblem]=useState('')
  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterSuccess(false)
    if (!newsletterEmail || !newsletterEmail.includes('@')) return;
    setProblem('')
    try{await marketing('subscribe',{email:newsletterEmail})}catch(error){setProblem((error as Error).message);return}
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
                src={appPath('/images/dury-logo.png')}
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
                  Shop all
                </button>
              </li>
              {categories.map(([id,label])=><li key={id}><button onClick={()=>onNavigate('shop',id)}
                style={{color:'rgba(245, 240, 232, 0.75)',textAlign:'left'}}>{label}</button></li>)}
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
              <li><a href={appPath('/track')} style={{color:"inherit"}}>Track your order</a></li>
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
                  <span>Request saved. Sign in with this address and select “Join the newsletter” in Rewards to confirm.</span>
                </div>
              )}
              {problem&&<small role="alert">{problem}</small>}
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
              onClick={() => onOpenPolicy('privacy')}
              style={{ color: 'inherit' }}
            >
              Privacy & Data Policy
            </button>
            <button
              onClick={() => onOpenPolicy('terms')}
              style={{ color: 'inherit' }}
            >
              Terms of Service
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
