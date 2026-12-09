import React, { useState } from 'react';
import {
  X,
  User,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  Store,
  SlidersHorizontal,
  LogOut,
  Sparkles,
  ShoppingBag,
} from 'lucide-react';
import {
  verifyManagerPin,
  setManagerAuthenticated,
  setCustomerAuthenticated,
  getCustomerProfile,
  getManagerProfile,
  type CustomerProfile,
  type ManagerProfile,
} from '../../lib/storage';

interface UnifiedAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  isManagerAuth: boolean;
  isCustomerAuth: boolean;
  onNavigateTab: (tab: 'pos' | 'admin' | 'shop') => void;
}

export const UnifiedAuthModal: React.FC<UnifiedAuthModalProps> = ({
  isOpen,
  onClose,
  isManagerAuth,
  isCustomerAuth,
  onNavigateTab,
}) => {
  const [activePortal, setActivePortal] = useState<'customer' | 'staff'>('customer');

  // Customer state
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPassword, setCustomerPassword] = useState('');
  const [customerMsg, setCustomerMsg] = useState('');

  // Staff state
  const [staffPassword, setStaffPassword] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [staffError, setStaffError] = useState('');
  const [isShaking, setIsShaking] = useState(false);

  const customerProfile: CustomerProfile = getCustomerProfile();
  const managerProfile: ManagerProfile = getManagerProfile();

  const handleStaffLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!staffPassword.trim()) {
      setStaffError('Please enter the staff password');
      return;
    }

    if (verifyManagerPin(staffPassword)) {
      setManagerAuthenticated(true, 'Showroom Manager');
      setStaffError('');
      setStaffPassword('');
    } else {
      setIsShaking(true);
      setStaffError('Invalid password. Staff password is Emperor@1');
      setTimeout(() => setIsShaking(false), 500);
    }
  };

  const handleQuickStaffUnlock = () => {
    setStaffPassword('Emperor@1');
    setManagerAuthenticated(true, 'Showroom Manager');
    setStaffError('');
  };

  const handleStaffSignOut = () => {
    setManagerAuthenticated(false);
    setStaffPassword('');
    setStaffError('');
  };

  const handleCustomerLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!customerEmail.trim()) {
      setCustomerMsg('Please enter your email');
      return;
    }
    setCustomerAuthenticated(true, 'Ayesha Khan', customerEmail);
    setCustomerMsg('Signed in successfully.');
    setTimeout(() => setCustomerMsg(''), 2500);
  };

  const handleQuickCustomerDemo = () => {
    setCustomerAuthenticated(true, 'Ayesha Khan', 'ayesha.khan@dury.pk');
  };

  const handleCustomerSignOut = () => {
    setCustomerAuthenticated(false);
    setCustomerEmail('');
    setCustomerPassword('');
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 1200 }}>
      <div
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--color-ivory)',
          borderRadius: '8px',
          border: '1px solid var(--border-champagne)',
          boxShadow: '0 24px 60px rgba(27, 43, 35, 0.28), 0 0 35px rgba(180, 154, 112, 0.15)',
          maxWidth: '460px',
          width: '100%',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* Header with dual tabs */}
        <div
          style={{
            backgroundColor: 'var(--color-forest)',
            color: 'var(--color-ivory)',
            padding: '1.5rem 1.5rem 0.5rem',
            position: 'relative',
            borderBottom: '2px solid var(--color-champagne)',
          }}
        >
          <button
            onClick={onClose}
            aria-label="Close portal"
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              color: 'rgba(245, 240, 232, 0.75)',
              padding: '0.4rem',
            }}
          >
            <X size={20} />
          </button>

          <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
            <h3
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.6rem',
                color: 'var(--color-ivory)',
                letterSpacing: '0.04em',
                margin: 0,
              }}
            >
              DURY Atelier Portal
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'rgba(245, 240, 232, 0.8)', marginTop: '0.2rem' }}>
              Select account type to sign in
            </p>
          </div>

          {/* Dual Portal Switcher Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.5rem',
              backgroundColor: 'rgba(0, 0, 0, 0.2)',
              padding: '0.3rem',
              borderRadius: '6px',
            }}
          >
            <button
              onClick={() => setActivePortal('customer')}
              style={{
                padding: '0.6rem 0.5rem',
                borderRadius: '4px',
                fontSize: '0.82rem',
                fontWeight: activePortal === 'customer' ? 600 : 400,
                backgroundColor: activePortal === 'customer' ? 'var(--color-ivory)' : 'transparent',
                color: activePortal === 'customer' ? 'var(--color-forest)' : 'rgba(245, 240, 232, 0.75)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                transition: 'all 200ms ease',
              }}
            >
              <User size={15} />
              <span>Customer</span>
              {isCustomerAuth && (
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: '#98c199',
                  }}
                />
              )}
            </button>

            <button
              onClick={() => setActivePortal('staff')}
              style={{
                padding: '0.6rem 0.5rem',
                borderRadius: '4px',
                fontSize: '0.82rem',
                fontWeight: activePortal === 'staff' ? 600 : 400,
                backgroundColor: activePortal === 'staff' ? 'var(--color-ivory)' : 'transparent',
                color: activePortal === 'staff' ? 'var(--color-forest)' : 'rgba(245, 240, 232, 0.75)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                transition: 'all 200ms ease',
              }}
            >
              <ShieldCheck size={15} />
              <span>Admin / Staff</span>
              {isManagerAuth && (
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--color-champagne)',
                  }}
                />
              )}
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '1.75rem 1.5rem' }}>
          {activePortal === 'customer' ? (
            /* ========================================================
               CUSTOMER PORTAL
               ======================================================== */
            <div>
              {isCustomerAuth ? (
                <div style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(38, 61, 50, 0.08)',
                      border: '1px solid var(--border-champagne)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 0.75rem',
                      color: 'var(--color-forest)',
                    }}
                  >
                    <User size={26} />
                  </div>
                  <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', color: 'var(--color-forest)' }}>
                    Welcome back, {customerProfile.name}
                  </h4>
                  <p style={{ fontSize: '0.82rem', color: 'var(--color-muted-text)', marginBottom: '1.25rem' }}>
                    {customerProfile.email}
                  </p>

                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '6px',
                      border: '1px solid var(--border-subtle)',
                      padding: '1rem',
                      textAlign: 'left',
                      marginBottom: '1.25rem',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div style={{ fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.4rem' }}>
                      Bespoke Tailoring Profile
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', color: 'var(--color-charcoal)' }}>
                      <div>Bust: <strong>{customerProfile.bespokeMeasurements?.bust || '36 in'}</strong></div>
                      <div>Waist: <strong>{customerProfile.bespokeMeasurements?.waist || '28 in'}</strong></div>
                      <div>Hips: <strong>{customerProfile.bespokeMeasurements?.hips || '39 in'}</strong></div>
                      <div>Length: <strong>{customerProfile.bespokeMeasurements?.length || '44 in'}</strong></div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigateTab('shop');
                      }}
                      className="btn-primary"
                      style={{ fontSize: '0.82rem', padding: '0.65rem 1.25rem' }}
                    >
                      <ShoppingBag size={15} />
                      <span>Explore Collection</span>
                    </button>
                    <button
                      onClick={handleCustomerSignOut}
                      className="btn-ghost"
                      style={{
                        fontSize: '0.82rem',
                        padding: '0.65rem 1rem',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <LogOut size={14} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCustomerLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.35rem' }}>
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="client@dury.pk"
                      style={{
                        width: '100%',
                        padding: '0.7rem 0.9rem',
                        borderRadius: '4px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: '#FFFFFF',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.35rem' }}>
                      Password
                    </label>
                    <input
                      type="password"
                      value={customerPassword}
                      onChange={(e) => setCustomerPassword(e.target.value)}
                      placeholder="••••••••"
                      style={{
                        width: '100%',
                        padding: '0.7rem 0.9rem',
                        borderRadius: '4px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: '#FFFFFF',
                      }}
                    />
                  </div>

                  {customerMsg && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-forest)', textAlign: 'center', fontWeight: 500 }}>
                      {customerMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}
                  >
                    <span>Sign In to Client Account</span>
                  </button>

                  <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={handleQuickCustomerDemo}
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--color-champagne)',
                        textDecoration: 'underline',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      Instant Demo Sign In (Ayesha Khan)
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            /* ========================================================
               ADMIN & STAFF PORTAL (Requires Password: Emperor@1)
               ======================================================== */
            <div>
              {isManagerAuth ? (
                <div style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(38, 61, 50, 0.08)',
                      border: '1px solid var(--color-champagne)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 0.75rem',
                      color: 'var(--color-forest)',
                    }}
                  >
                    <ShieldCheck size={26} color="var(--color-champagne)" />
                  </div>
                  <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', color: 'var(--color-forest)' }}>
                    Staff Session Active
                  </h4>
                  <p style={{ fontSize: '0.82rem', color: 'var(--color-muted-text)', marginBottom: '1.25rem' }}>
                    Role: {managerProfile.role || 'Showroom Lead & Manager'}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigateTab('pos');
                      }}
                      className="btn-primary"
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      <Store size={16} />
                      <span>Launch Boutique POS Register</span>
                    </button>

                    <button
                      onClick={() => {
                        onClose();
                        onNavigateTab('admin');
                      }}
                      className="btn-secondary"
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      <SlidersHorizontal size={16} />
                      <span>Clothing & Inventory Manager</span>
                    </button>
                  </div>

                  <button
                    onClick={handleStaffSignOut}
                    className="btn-ghost"
                    style={{
                      fontSize: '0.82rem',
                      color: '#a13b3b',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      textDecoration: 'underline',
                    }}
                  >
                    <LogOut size={13} />
                    <span>Lock Session / Sign Out</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleStaffLogin}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    animation: isShaking ? 'shake 0.45s ease-in-out' : 'none',
                  }}
                >
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.35rem' }}>
                      Staff & Manager Password
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showStaffPassword ? 'text' : 'password'}
                        value={staffPassword}
                        onChange={(e) => {
                          setStaffPassword(e.target.value);
                          setStaffError('');
                        }}
                        placeholder="Enter password (Emperor@1)"
                        style={{
                          width: '100%',
                          padding: '0.7rem 2.5rem 0.7rem 0.9rem',
                          borderRadius: '4px',
                          border: staffError ? '1px solid #a13b3b' : '1px solid var(--border-subtle)',
                          backgroundColor: '#FFFFFF',
                          fontSize: '0.92rem',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowStaffPassword(!showStaffPassword)}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--color-muted-text)',
                          padding: '0.2rem',
                        }}
                        aria-label="Toggle password view"
                      >
                        {showStaffPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {staffError ? (
                    <div style={{ fontSize: '0.8rem', color: '#a13b3b', fontWeight: 500, textAlign: 'center' }}>
                      {staffError}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-muted-text)', textAlign: 'center' }}>
                      Authorized showroom credentials required
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ width: '100%', justifyContent: 'center', marginTop: '0.3rem' }}
                  >
                    <Lock size={15} />
                    <span>Authorize Staff Access</span>
                  </button>

                  {/* Demo helper */}
                  <div
                    style={{
                      backgroundColor: 'rgba(180, 154, 112, 0.12)',
                      border: '1px dashed var(--color-champagne)',
                      borderRadius: '6px',
                      padding: '0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      marginTop: '0.5rem',
                    }}
                  >
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-forest)' }}>
                      Staff Password: <strong>Emperor@1</strong>
                    </div>
                    <button
                      type="button"
                      onClick={handleQuickStaffUnlock}
                      style={{
                        backgroundColor: 'var(--color-forest)',
                        color: 'var(--color-ivory)',
                        padding: '0.3rem 0.65rem',
                        borderRadius: '4px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                      }}
                    >
                      <Sparkles size={11} />
                      <span>One-Click</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
