import {marketing} from '../../lib/marketing'
import React, { useState } from 'react';
import { Mail, CheckCircle2, ShieldCheck } from 'lucide-react';

export const Newsletter: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const [problem,setProblem]=useState('')
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) return;
    setProblem('')
    try{await marketing('subscribe',{email:email})}catch(error){setProblem((error as Error).message);return}
    setSubmitted(true);
  };

  return (
    <section
      style={{
        padding: 'clamp(56px, 8vw, 96px) 0',
        backgroundColor: 'var(--color-sand-light)',
        borderTop: '1px solid var(--border-subtle)',
      }}
    >
      <div className="container">
        <div
          style={{
            maxWidth: '640px',
            margin: '0 auto',
            textAlign: 'center',
            backgroundColor: 'var(--color-ivory)',
            padding: 'clamp(32px, 5vw, 48px)',
            borderRadius: 'var(--card-radius)',
            border: '1px solid var(--border-subtle)',
            boxShadow: '0 8px 24px rgba(36, 35, 33, 0.04)',
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-sand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem auto',
              color: 'var(--color-forest)',
            }}
          >
            <Mail size={22} />
          </div>

          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 600,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'var(--color-champagne)',
              display: 'block',
              marginBottom: '0.4rem',
            }}
          >
            Invitations & Releases
          </span>

          <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-forest)', marginBottom: '0.75rem' }}>
            The DURY Atelier Circle
          </h2>

          <p style={{ color: 'var(--color-muted-text)', fontSize: '0.92rem', lineHeight: 1.6, marginBottom: '1.75rem' }}>
            Receive private notifications when limited artisan fabric bolts arrive and seasonal handmade collections open for order.
          </p>

          {submitted ? (
            <div
              className="animate-fade-in"
              style={{
                backgroundColor: 'rgba(38, 61, 50, 0.08)',
                color: 'var(--color-forest)',
                padding: '1rem',
                borderRadius: '4px',
                fontSize: '0.88rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
            >
              <CheckCircle2 size={18} color="var(--color-forest)" />
              <span>
                Request saved. Sign in with this address and select “Join the newsletter” in Rewards to confirm.
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                style={{
                  flex: '1 1 280px',
                  maxWidth: '360px',
                  padding: '0.75rem 1rem',
                  fontSize: '0.9rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: '#FFFFFF',
                  outline: 'none',
                }}
              />
              <button type="submit" className="btn-primary" style={{ padding: '0.75rem 1.75rem', fontSize: '0.85rem' }}>
                Join Circle
              </button>
              {problem&&<small role="alert">{problem}</small>}
            </form>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              fontSize: '0.76rem',
              color: 'var(--color-muted-text)',
              marginTop: '1.25rem',
            }}
          >
            <ShieldCheck size={14} color="var(--color-champagne)" />
            <span>Honest communication only. No third-party sharing. Unsubscribe anytime.</span>
          </div>
        </div>
      </div>
    </section>
  );
};
