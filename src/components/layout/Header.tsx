import {appPath} from '../../lib/paths'
import {useContent} from '../../lib/site'
import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Heart,
  Search,
  Menu,
  X,
  Sparkles,
  User,
} from 'lucide-react';
import type { ProductCategory } from '../../types';

interface HeaderProps {
  categories:[string,string][];
  activeTab: string;
  onNavigate: (tab: string, category?: ProductCategory) => void;
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenSearch: () => void;
  onOpenSizeGuide?: () => void;
  totalProductsCount: number;
  signedIn?: boolean;
  onOpenLogin: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  categories,activeTab,
  onNavigate,
  cartCount,
  wishlistCount,
  onOpenCart,
  onOpenWishlist,
  onOpenSearch,
  totalProductsCount,
  signedIn = false,
  onOpenLogin,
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

  const copy=useContent()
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
        className="container store-header"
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
              {copy.home||'Home'}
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
              <span>{copy.shop||'Ladies Outfits'}</span>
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
                <span>{copy.collections||'Collections'}</span>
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
                  {categories.map(([id,label])=><button key={id} onClick={()=>handleNavClick('shop',id)}
                    style={{display:'block',width:'100%',textAlign:'left',padding:'0.55rem 1.25rem',fontSize:'0.86rem'}}>{label}</button>)}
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
              {copy.story||'Our Story'}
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
              {copy.journal||'Journal'}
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
                src={appPath('/images/dury-logo.png')}
                alt="DURY handmade clothing brand logo"
                className="header-logo-img"
              />
            </button>
          </div>
        </div>

        {/* Right: Refined Utilities & Single Top-Right Login Button */}
        <div className="store-actions" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem' }}>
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
            <span style={{ fontSize: '0.8rem' }}>{cartCount>99?'99+':cartCount}</span>
          </button>

          <span style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-subtle)', margin: '0 0.15rem' }} />

          {/* Account */}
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
              backgroundColor: signedIn
                ? 'rgba(180, 154, 112, 0.12)'
                : 'rgba(38, 61, 50, 0.05)',
              border: signedIn
                ? '1px solid var(--border-champagne)'
                : '1px solid rgba(38, 61, 50, 0.18)',
              borderRadius: 'var(--button-radius)',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)',
            }}
            title={signedIn ? 'Your account' : 'Sign In'}
          >
            {signedIn ? (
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
                src={appPath('/images/dury-logo.png')}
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
                {copy.home||'Home'}
              </button>
              <button
                onClick={() => handleNavClick('shop')}
                style={{ textAlign: 'left', fontWeight: activeTab === 'shop' ? 700 : 400, color: 'var(--color-forest)' }}
              >
                {copy.shop||'Shop all'}
              </button>

              <div style={{ paddingLeft: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.92rem', color: 'var(--color-muted-text)' }}>
                {categories.map(([id,label])=><button key={id} onClick={()=>handleNavClick('shop',id)} style={{textAlign:'left'}}>{label}</button>)}
              </div>

              <button
                onClick={() => handleNavClick('story')}
                style={{ textAlign: 'left', fontWeight: 400, color: 'var(--color-forest)' }}
              >
                {copy.story||'Our Story'}
              </button>
              <button
                onClick={() => handleNavClick('journal')}
                style={{ textAlign: 'left', fontWeight: 400, color: 'var(--color-forest)' }}
              >
                {copy.journal||'Journal & Chronicles'}
              </button>
            </div>

            <div style={{ marginTop: 'auto', paddingTop: '2rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <User size={17} />
                <span>{signedIn ? 'Account' : 'Sign In'}</span>
              </button>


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
        @media (max-width: 1100px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn {
            display: grid !important;
            place-items: center;
            width: 44px;
            height: 44px;
          }
        }
        @media (max-width: 900px) {
          .hide-on-mobile { display: none !important; }
        }
        @media (max-width: 600px) {
          .container.store-header {
            display: grid !important;
            grid-template-columns: 44px 52px 1fr;
            gap: 0 !important;
            --page-gutter: clamp(8px, 3vw, 16px);
            height: 72px !important;
          }
          .store-header .header-logo-img { width: 52px; height: 52px; }
          .store-actions { gap: 4px !important; }
          .store-actions > span { display: none; }
          .store-actions > button {
            justify-content: center;
            min-width: 44px;
            min-height: 44px;
            flex-shrink: 0;
            transition-property: color, background-color !important;
            padding: 0 6px !important;
            gap: 4px !important;
          }
          .store-actions > button:last-child { margin-left: 4px; }
        }
        @media (max-width: 374px) {
          .container.store-header { grid-template-columns: 44px 44px 1fr; --page-gutter: 6px; }
          .store-header .header-logo-img { width: 44px; height: 44px; }
          .store-actions { gap: 2px !important; }
          .store-actions > button:last-child svg { display: none; }
        }
      `}</style>
    </header>
  );
};
