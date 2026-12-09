import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Heart,
  Search,
  Menu,
  X,
  Store,
  SlidersHorizontal,
  Sparkles,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { ProductCategory } from '../../types';

interface HeaderProps {
  activeTab: string;
  onNavigate: (tab: string, category?: ProductCategory) => void;
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenSearch: () => void;
  onOpenSizeGuide?: () => void;
  totalProductsCount: number;
  isManagerAuth: boolean;
  isCustomerAuth?: boolean;
  onOpenLogin: () => void;
  onRequestManagerAccess?: (target: 'pos' | 'admin') => void;
  onLockManagerSession?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onNavigate,
  cartCount,
  wishlistCount,
  onOpenCart,
  onOpenWishlist,
  onOpenSearch,
  totalProductsCount,
  isManagerAuth,
  isCustomerAuth = false,
  onOpenLogin,
  onLockManagerSession,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collectionsDropdown, setCollectionsDropdown] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (tab: string, category?: ProductCategory) => {
    onNavigate(tab, category);
    setMobileMenuOpen(false);
    setCollectionsDropdown(false);
  };

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 90,
        backgroundColor: 'var(--color-ivory)',
        transition: 'all 240ms ease',
        borderBottom: isScrolled
          ? '1px solid var(--border-subtle)'
          : '1px solid rgba(36, 35, 33, 0.08)',
        boxShadow: isScrolled ? '0 4px 20px rgba(38, 61, 50, 0.04)' : 'none',
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: isScrolled ? '74px' : '88px',
          transition: 'height 240ms ease',
          gap: '1rem',
        }}
      >
        {/* Left: Mobile Toggle & Classical Primary Nav */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '2rem' }}>
          <button
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open mobile menu"
            style={{
              display: 'none',
              padding: '0.4rem',
              color: 'var(--color-forest)',
            }}
            className="mobile-menu-btn"
          >
            <Menu size={24} />
          </button>

          <nav
            style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}
            className="desktop-nav"
            aria-label="Main Navigation"
          >
            <button
              onClick={() => handleNavClick('home')}
              style={{
                fontSize: '0.88rem',
                letterSpacing: '0.04em',
                fontWeight: activeTab === 'home' ? 600 : 400,
                color: activeTab === 'home' ? 'var(--color-forest)' : 'var(--color-charcoal)',
                borderBottom: activeTab === 'home' ? '2px solid var(--color-forest)' : '2px solid transparent',
                paddingBottom: '4px',
                transition: 'color var(--transition-fast), border-color var(--transition-fast)',
              }}
            >
              Home
            </button>

            <button
              onClick={() => handleNavClick('shop')}
              style={{
                fontSize: '0.88rem',
                letterSpacing: '0.04em',
                fontWeight: activeTab === 'shop' ? 600 : 400,
                color: activeTab === 'shop' ? 'var(--color-forest)' : 'var(--color-charcoal)',
                borderBottom: activeTab === 'shop' ? '2px solid var(--color-forest)' : '2px solid transparent',
                paddingBottom: '4px',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'color var(--transition-fast), border-color var(--transition-fast)',
              }}
            >
              <span>Ladies Outfits</span>
              <span
                style={{
                  fontSize: '0.72rem',
                  backgroundColor: 'var(--color-sand)',
                  color: 'var(--color-forest)',
                  padding: '0.1rem 0.45rem',
                  borderRadius: '12px',
                  fontWeight: 600,
                }}
              >
                {totalProductsCount}
              </span>
            </button>

            {/* Collections Dropdown */}
            <div
              style={{ position: 'relative' }}
              onMouseEnter={() => setCollectionsDropdown(true)}
              onMouseLeave={() => setCollectionsDropdown(false)}
            >
              <button
                onClick={() => handleNavClick('shop')}
                style={{
                  fontSize: '0.88rem',
                  letterSpacing: '0.04em',
                  fontWeight: 400,
                  color: 'var(--color-charcoal)',
                  paddingBottom: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  transition: 'color var(--transition-fast)',
                }}
              >
                <span>Collections</span>
                <span style={{ fontSize: '0.68rem', opacity: 0.7 }}>&#9662;</span>
              </button>

              {collectionsDropdown && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    backgroundColor: 'var(--color-ivory)',
                    boxShadow: '0 12px 30px rgba(36, 35, 33, 0.14)',
                    borderRadius: '4px',
                    border: '1px solid var(--border-subtle)',
                    padding: '0.65rem 0',
                    minWidth: '220px',
                    zIndex: 200,
                  }}
                >
                  <button
                    onClick={() => handleNavClick('shop', 'pret')}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.55rem 1.25rem',
                      fontSize: '0.86rem',
                      color: 'var(--color-charcoal)',
                    }}
                  >
                    Luxury Pret
                  </button>
                  <button
                    onClick={() => handleNavClick('shop', 'festive')}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.55rem 1.25rem',
                      fontSize: '0.86rem',
                      color: 'var(--color-charcoal)',
                    }}
                  >
                    Festive Occasions
                  </button>
                  <button
                    onClick={() => handleNavClick('shop', 'modest')}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.55rem 1.25rem',
                      fontSize: '0.86rem',
                      color: 'var(--color-charcoal)',
                    }}
                  >
                    Modest & Kaftans
                  </button>
                  <button
                    onClick={() => handleNavClick('shop', 'everyday')}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.55rem 1.25rem',
                      fontSize: '0.86rem',
                      color: 'var(--color-charcoal)',
                    }}
                  >
                    Everyday Essentials
                  </button>
                  <button
                    onClick={() => handleNavClick('shop', 'shawls')}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.55rem 1.25rem',
                      fontSize: '0.86rem',
                      color: 'var(--color-charcoal)',
                    }}
                  >
                    Artisanal Shawls & Dupattas
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => handleNavClick('story')}
              style={{
                fontSize: '0.88rem',
                letterSpacing: '0.04em',
                fontWeight: activeTab === 'story' ? 600 : 400,
                color: activeTab === 'story' ? 'var(--color-forest)' : 'var(--color-charcoal)',
                borderBottom: activeTab === 'story' ? '2px solid var(--color-forest)' : '2px solid transparent',
                paddingBottom: '4px',
                transition: 'color var(--transition-fast), border-color var(--transition-fast)',
              }}
            >
              Our Story
            </button>

            <button
              onClick={() => handleNavClick('journal')}
              style={{
                fontSize: '0.88rem',
                letterSpacing: '0.04em',
                fontWeight: activeTab === 'journal' ? 600 : 400,
                color: activeTab === 'journal' ? 'var(--color-forest)' : 'var(--color-charcoal)',
                borderBottom: activeTab === 'journal' ? '2px solid var(--color-forest)' : '2px solid transparent',
                paddingBottom: '4px',
                transition: 'color var(--transition-fast), border-color var(--transition-fast)',
              }}
            >
              Journal
            </button>
          </nav>
        </div>

        {/* Center: DURY Official Brand Logo with Crystal Clarity & Ambient Animation */}
        <div style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div
            id="site-logo-container"
            className={`header-logo-wrapper ${isScrolled ? 'scrolled' : ''}`}
          >
            <button
              onClick={() => handleNavClick('home')}
              className="header-logo-btn"
              aria-label="DURY Home"
            >
              <img
                src="/images/dury-logo.png"
                alt="DURY handmade clothing brand logo"
                className="header-logo-img"
              />
            </button>
          </div>
        </div>

        {/* Right: Refined Utilities & Single Top-Right Login Button */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem' }}>
          {/* Search trigger */}
          <button
            onClick={onOpenSearch}
            aria-label="Search garments"
            style={{
              color: 'var(--color-forest)',
              padding: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              borderRadius: '4px',
              transition: 'background-color var(--transition-fast)',
            }}
            title="Search Collection"
          >
            <Search size={19} />
          </button>

          {/* Wishlist trigger */}
          <button
            onClick={onOpenWishlist}
            aria-label="View Wishlist"
            style={{
              color: 'var(--color-forest)',
              padding: '0.5rem',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              borderRadius: '4px',
              transition: 'background-color var(--transition-fast)',
            }}
            title="Saved Wishlist"
          >
            <Heart size={19} />
            {wishlistCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '2px',
                  right: '2px',
                  backgroundColor: 'var(--color-champagne)',
                  color: 'white',
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  width: '17px',
                  height: '17px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Cart Bag trigger */}
          <button
            onClick={onOpenCart}
            aria-label="Open Shopping Bag"
            style={{
              backgroundColor: 'var(--color-forest)',
              color: 'var(--color-ivory)',
              padding: '0.48rem 0.85rem',
              borderRadius: 'var(--button-radius)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '0.84rem',
              fontWeight: 600,
              transition: 'background-color var(--transition-fast)',
            }}
            title="Shopping Bag"
          >
            <ShoppingBag size={17} />
            <span style={{ fontSize: '0.8rem' }}>{cartCount}</span>
          </button>

          <span style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-subtle)', margin: '0 0.15rem' }} />

          {/* Dedicated Top-Right Login / Account Button (Customer & Staff Portals) */}
          <button
            onClick={onOpenLogin}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.48rem 0.95rem',
              fontSize: '0.82rem',
              fontWeight: 500,
              color: 'var(--color-forest)',
              backgroundColor: isManagerAuth
                ? 'rgba(38, 61, 50, 0.08)'
                : isCustomerAuth
                ? 'rgba(180, 154, 112, 0.12)'
                : 'rgba(38, 61, 50, 0.05)',
              border: isManagerAuth
                ? '1px solid var(--border-forest)'
                : isCustomerAuth
                ? '1px solid var(--border-champagne)'
                : '1px solid rgba(38, 61, 50, 0.18)',
              borderRadius: 'var(--button-radius)',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)',
            }}
            title={
              isManagerAuth
                ? "Staff Session Active (Click to open POS or Manager)"
                : isCustomerAuth
                ? "Client Account Active (Click to view profile)"
                : "Sign In (Customer & Staff Portals)"
            }
          >
            {isManagerAuth ? (
              <>
                <ShieldCheck size={15} color="var(--color-champagne)" />
                <span style={{ fontWeight: 600 }}>Staff</span>
              </>
            ) : isCustomerAuth ? (
              <>
                <User size={15} color="var(--color-champagne)" />
                <span style={{ fontWeight: 600 }}>Account</span>
              </>
            ) : (
              <>
                <User size={15} />
                <span>Login</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="drawer-backdrop" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="animate-drawer-right"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              bottom: 0,
              width: '85%',
              maxWidth: '360px',
              backgroundColor: 'var(--color-ivory)',
              boxShadow: '-4px 0 24px rgba(36, 35, 33, 0.15)',
              padding: '2rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              zIndex: 1001,
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <img
                src="/images/dury-logo.png"
                alt="DURY logo"
                style={{ height: '44px', width: 'auto', objectFit: 'contain' }}
              />
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                style={{ padding: '0.5rem', color: 'var(--color-forest)' }}
              >
                <X size={24} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', fontSize: '1.1rem' }}>
              <button
                onClick={() => handleNavClick('home')}
                style={{ textAlign: 'left', fontWeight: activeTab === 'home' ? 700 : 400, color: 'var(--color-forest)' }}
              >
                Home
              </button>
              <button
                onClick={() => handleNavClick('shop')}
                style={{ textAlign: 'left', fontWeight: activeTab === 'shop' ? 700 : 400, color: 'var(--color-forest)' }}
              >
                All 30 Ladies Clothes
              </button>

              <div style={{ paddingLeft: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.92rem', color: 'var(--color-muted-text)' }}>
                <button onClick={() => handleNavClick('shop', 'pret')} style={{ textAlign: 'left' }}>• Luxury Pret</button>
                <button onClick={() => handleNavClick('shop', 'festive')} style={{ textAlign: 'left' }}>• Festive Occasions</button>
                <button onClick={() => handleNavClick('shop', 'modest')} style={{ textAlign: 'left' }}>• Modest & Kaftans</button>
                <button onClick={() => handleNavClick('shop', 'everyday')} style={{ textAlign: 'left' }}>• Everyday Essentials</button>
                <button onClick={() => handleNavClick('shop', 'shawls')} style={{ textAlign: 'left' }}>• Artisanal Shawls</button>
              </div>

              <button
                onClick={() => handleNavClick('story')}
                style={{ textAlign: 'left', fontWeight: 400, color: 'var(--color-forest)' }}
              >
                Our Story
              </button>
              <button
                onClick={() => handleNavClick('journal')}
                style={{ textAlign: 'left', fontWeight: 400, color: 'var(--color-forest)' }}
              >
                Journal & Chronicles
              </button>
            </div>

            <div style={{ marginTop: 'auto', paddingTop: '2rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {isManagerAuth && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0.75rem',
                    backgroundColor: 'rgba(38, 61, 50, 0.08)',
                    borderRadius: '4px',
                    fontSize: '0.78rem',
                    color: 'var(--color-forest)',
                    marginBottom: '0.25rem',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
                    <ShieldCheck size={14} color="var(--color-champagne)" />
                    Manager Session Active
                  </span>
                  <button
                    onClick={() => {
                      onLockManagerSession?.();
                      setMobileMenuOpen(false);
                    }}
                    style={{ color: '#a13b3b', textDecoration: 'underline', fontSize: '0.75rem' }}
                  >
                    Lock Session
                  </button>
                </div>
              )}

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <User size={17} />
                <span>{isManagerAuth ? 'Staff & Manager Portal' : isCustomerAuth ? 'Client Account & Profile' : 'Sign In (Customer & Staff)'}</span>
              </button>

              {isManagerAuth && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleNavClick('pos');
                    }}
                    className="btn-secondary"
                    style={{ fontSize: '0.78rem', padding: '0.55rem', justifyContent: 'center' }}
                  >
                    <Store size={15} />
                    <span>POS Register</span>
                  </button>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleNavClick('admin');
                    }}
                    className="btn-secondary"
                    style={{ fontSize: '0.78rem', padding: '0.55rem', justifyContent: 'center' }}
                  >
                    <SlidersHorizontal size={15} />
                    <span>Manager</span>
                  </button>
                </div>
              )}

              <div style={{ marginTop: '1rem', fontSize: '0.78rem', color: 'var(--color-muted-text)', textAlign: 'center' }}>
                <Sparkles size={12} style={{ display: 'inline', marginRight: '4px' }} />
                Handcrafted with intention &bull; Pakistan & Worldwide
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Responsive media helper CSS */}
      <style>{`
        @media (max-width: 900px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: block !important; }
          .hide-on-mobile { display: none !important; }
        }
      `}</style>
    </header>
  );
};
