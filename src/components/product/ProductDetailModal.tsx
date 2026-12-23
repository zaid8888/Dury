import {appPath} from '../../lib/paths'
import {Reviews} from './Reviews'
import { available, option } from '../../lib/commerce';
import React, { useState } from 'react';
import type { Product } from '../../types';
import {
  X,
  Heart,
  ShoppingBag,
  Ruler,
  Check,
  Truck,
  RotateCcw,
  Sparkles,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { formatPrice, type CurrencyMode } from '../../lib/storage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  currency: CurrencyMode;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, size: string, color: string, quantity: number) => boolean;
  onOpenSizeGuide: () => void;
  relatedProducts: Product[];
  onSelectRelated: (product: Product) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  currency,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onOpenSizeGuide,
  relatedProducts,
  onSelectRelated,
}) => {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(product?.options?.[0]?.size || product?.sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState<string>(product?.options?.[0]?.color || product?.colors[0]?.name || 'Natural');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'details' | 'fabric' | 'care'>('details');
  const [addSuccessMessage, setAddSuccessMessage] = useState(false);

  if (!product) return null;

  const choice=option(product,selectedSize,selectedColor)
  const gallery=choice?.photo?[choice.photo,...product.images.filter(img=>img!==choice.photo)]:product.images
  const stock = available(product,selectedSize,selectedColor);
  const isOutOfStock = stock <= 0;

  const handleAdd = () => {
    if (isOutOfStock) return;
    if (!onAddToCart({...product,price:choice?.price??product.price,images:gallery}, selectedSize, selectedColor, quantity)) return;
    setAddSuccessMessage(true);
    setTimeout(() => setAddSuccessMessage(false), 2500);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--color-ivory)',
          width: '95%',
          maxWidth: '960px',
          maxHeight: '90vh',
          borderRadius: 'var(--card-radius)',
          boxShadow: '0 20px 50px rgba(27, 43, 35, 0.25)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* Top Modal Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1rem 1.5rem',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--color-sand-light)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--color-muted-text)' }}>
            <span>{product.collection}</span>
            <ChevronRight size={14} />
            <span style={{ color: 'var(--color-forest)', fontWeight: 600 }}>{product.categoryLabel}</span>
          </div>

          <button
            onClick={onClose}
            aria-label="Close product view"
            style={{
              padding: '0.4rem',
              color: 'var(--color-forest)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body: Two-Column Layout */}
        <div
          style={{
            overflowY: 'auto',
            padding: 'clamp(1.5rem, 3vw, 2.5rem)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))',
            gap: 'clamp(1.5rem, 3vw, 3rem)',
          }}
        >
          {/* Left: Gallery */}
          <div>
            <div
              style={{
                aspectRatio: '3/4',
                backgroundColor: 'var(--color-sand)',
                borderRadius: 'var(--card-radius)',
                overflow: 'hidden',
                border: '1px solid var(--border-subtle)',
                marginBottom: '1rem',
                position: 'relative',
              }}
            >
              <img
                src={appPath(gallery[activeImageIndex] || gallery[0])}
                alt={product.name}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
              />
              {product.badge && (
                <div style={{ position: 'absolute', top: '14px', left: '14px' }}>
                  <span className="badge-tag new-arrival">{product.badge}</span>
                </div>
              )}
            </div>

            {/* Thumbnails */}
            {gallery.length > 1 && (
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                {gallery.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    style={{
                      width: '64px',
                      height: '84px',
                      borderRadius: '2px',
                      overflow: 'hidden',
                      border: activeImageIndex === idx ? '2px solid var(--color-forest)' : '1px solid var(--border-subtle)',
                      padding: 0,
                    }}
                  >
                    <img src={appPath(img)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Details & Purchase Options */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: '0.5rem', fontSize: '0.78rem', color: 'var(--color-muted-text)' }}>
              SKU: {product.sku} &bull; {product.categoryLabel}
            </div>

            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(1.8rem, 2.8vw, 2.3rem)',
                color: 'var(--color-forest)',
                lineHeight: 1.15,
                marginBottom: '0.4rem',
              }}
            >
              {product.name}
            </h2>

            <p style={{ fontSize: '0.9rem', color: 'var(--color-muted-text)', marginBottom: '1.25rem' }}>
              {product.subtitle}
            </p>
              <Reviews key={product.id} product={product.id}/>

            {/* Price Row */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '1.65rem', fontWeight: 600, color: 'var(--color-charcoal)' }}>
                {formatPrice(choice?.price??product.price, currency)}
              </span>
              {product.originalPrice && (
                <span style={{ fontSize: '1rem', textDecoration: 'line-through', color: 'var(--color-muted-text)' }}>
                  {formatPrice(product.originalPrice, currency)}
                </span>
              )}
              <span
                style={{
                  fontSize: '0.76rem',
                  color: isOutOfStock ? '#b83b3b' : '#336c4b',
                  fontWeight: 600,
                  marginLeft: 'auto',
                }}
              >
                {isOutOfStock ? 'Sold Out' : `In Stock (${stock} available)`}
              </span>
            </div>

            {/* Color Swatches */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                Color: <span style={{ fontWeight: 400, color: 'var(--color-muted-text)' }}>{selectedColor}</span>
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                {product.colors.map((c, i) => (
                  <button
                    key={i}
                    onClick={() => {setSelectedColor(c.name);setQuantity(1);setActiveImageIndex(0)}}
                    title={c.name}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.35rem 0.65rem',
                      borderRadius: '4px',
                      border: selectedColor === c.name ? '1.5px solid var(--color-forest)' : '1px solid var(--border-subtle)',
                      backgroundColor: selectedColor === c.name ? 'var(--color-sand)' : 'transparent',
                      fontSize: '0.8rem',
                    }}
                  >
                    <span
                      style={{
                        width: '14px',
                        height: '14px',
                        borderRadius: '50%',
                        backgroundColor: c.hex,
                        border: '1px solid rgba(0,0,0,0.15)',
                      }}
                    />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Size Selector */}
            <div style={{ marginBottom: '1.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                  Select Size: <span style={{ fontWeight: 400, color: 'var(--color-muted-text)' }}>{selectedSize}</span>
                </label>
                <button
                  onClick={onOpenSizeGuide}
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--color-forest)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    textDecoration: 'underline',
                    textUnderlineOffset: '2px',
                  }}
                >
                  <Ruler size={13} />
                  <span>Size Guide (Inches & CM)</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    onClick={() => {setSelectedSize(sz);setQuantity(1);setActiveImageIndex(0)}}
                    style={{
                      padding: '0.5rem 0.9rem',
                      borderRadius: 'var(--button-radius)',
                      fontSize: '0.84rem',
                      fontWeight: selectedSize === sz ? 600 : 400,
                      backgroundColor: selectedSize === sz ? 'var(--color-forest)' : 'var(--color-sand-light)',
                      color: selectedSize === sz ? 'var(--color-ivory)' : 'var(--color-charcoal)',
                      border: selectedSize === sz ? '1px solid var(--color-forest)' : '1px solid var(--border-subtle)',
                      minWidth: '44px',
                      textAlign: 'center',
                    }}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity & Add to Bag */}
            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
              {/* Qty Counter */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              >
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  style={{ padding: '0.65rem 0.9rem', fontSize: '1rem', fontWeight: 600 }}
                >
                  -
                </button>
                <span style={{ padding: '0 0.8rem', fontSize: '0.9rem', fontWeight: 600 }}>{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                  disabled={quantity >= stock || isOutOfStock}
                  style={{ padding: '0.65rem 0.9rem', fontSize: '1rem', fontWeight: 600 }}
                >
                  +
                </button>
              </div>

              {/* Add to Bag CTA */}
              <button
                onClick={handleAdd}
                disabled={isOutOfStock}
                className="btn-primary"
                style={{
                  flex: 1,
                  minWidth: '180px',
                  opacity: isOutOfStock ? 0.5 : 1,
                  cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                }}
              >
                <ShoppingBag size={17} />
                <span>{isOutOfStock ? 'Out of Stock' : 'Add to Shopping Bag'}</span>
              </button>

              {/* Wishlist Toggle */}
              <button
                onClick={() => onToggleWishlist(product.id)}
                aria-label="Wishlist toggle"
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  padding: '0.75rem 1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'var(--color-sand-light)',
                  color: isWishlisted ? '#b83b3b' : 'var(--color-forest)',
                }}
              >
                <Heart size={18} fill={isWishlisted ? '#b83b3b' : 'none'} />
              </button>
            </div>

            {/* Success Toast */}
            {addSuccessMessage && (
              <div
                className="animate-fade-in"
                style={{
                  backgroundColor: 'var(--color-forest)',
                  color: 'var(--color-ivory)',
                  padding: '0.6rem 1rem',
                  borderRadius: '4px',
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '1rem',
                }}
              >
                <Check size={16} color="var(--color-champagne)" />
                <span>Added {quantity} &times; {product.name} ({selectedSize}, {selectedColor}) to your bag.</span>
              </div>
            )}

            {/* Informational Tabs (Details, Fabric, Care) */}
            <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-subtle)', paddingTop: '1.25rem' }}>
              <div style={{ display: 'flex', gap: '1.25rem', borderBottom: '1px solid var(--border-subtle)', marginBottom: '0.85rem' }}>
                <button
                  onClick={() => setActiveTab('details')}
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: activeTab === 'details' ? 600 : 400,
                    color: activeTab === 'details' ? 'var(--color-forest)' : 'var(--color-muted-text)',
                    borderBottom: activeTab === 'details' ? '2px solid var(--color-forest)' : '2px solid transparent',
                    paddingBottom: '0.5rem',
                  }}
                >
                  Description & Craft
                </button>
                <button
                  onClick={() => setActiveTab('fabric')}
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: activeTab === 'fabric' ? 600 : 400,
                    color: activeTab === 'fabric' ? 'var(--color-forest)' : 'var(--color-muted-text)',
                    borderBottom: activeTab === 'fabric' ? '2px solid var(--color-forest)' : '2px solid transparent',
                    paddingBottom: '0.5rem',
                  }}
                >
                  Fabric Composition
                </button>
                <button
                  onClick={() => setActiveTab('care')}
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: activeTab === 'care' ? 600 : 400,
                    color: activeTab === 'care' ? 'var(--color-forest)' : 'var(--color-muted-text)',
                    borderBottom: activeTab === 'care' ? '2px solid var(--color-forest)' : '2px solid transparent',
                    paddingBottom: '0.5rem',
                  }}
                >
                  Care & Preservation
                </button>
              </div>

              <div style={{ fontSize: '0.84rem', color: 'var(--color-charcoal)', lineHeight: 1.6, minHeight: '60px' }}>
                {activeTab === 'details' && (
                  <div>
                    <p style={{ marginBottom: '0.5rem' }}>{product.description}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-forest)', fontWeight: 500, fontSize: '0.8rem' }}>
                      <Sparkles size={14} color="var(--color-champagne)" />
                      <span>{product.craftsmanship}</span>
                    </div>
                  </div>
                )}
                {activeTab === 'fabric' && (
                  <div>
                    <p style={{ fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.3rem' }}>Textile Details:</p>
                    <p>{product.fabric}</p>
                  </div>
                )}
                {activeTab === 'care' && (
                  <div>
                    <p style={{ fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.3rem' }}>Artisan Care Instruction:</p>
                    <p>{product.care}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Trust Points */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,155px),1fr))',
                gap: '0.75rem',
                backgroundColor: 'var(--color-sand-light)',
                padding: '0.85rem',
                borderRadius: '4px',
                marginTop: '1.25rem',
                fontSize: '0.76rem',
                color: 'var(--color-muted-text)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Truck size={15} color="var(--color-forest)" />
                <span>Pakistan Delivery: 3-5 working days</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <RotateCcw size={15} color="var(--color-forest)" />
                <span>7-Day Exchange & Custom Sizing</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <ShieldCheck size={15} color="var(--color-forest)" />
                <span>Honest artisan verification</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Sparkles size={15} color="var(--color-champagne)" />
                <span>POS In-store & Online sync</span>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products Bar */}
        {relatedProducts.length > 0 && (
          <div
            style={{
              padding: '1.25rem 1.5rem',
              borderTop: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--color-ivory)',
            }}
          >
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.75rem' }}>
              Complementary Artisanal Pieces:
            </div>
            <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
              {relatedProducts.map((rel) => (
                <div
                  key={rel.id}
                  onClick={() => onSelectRelated(rel)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    backgroundColor: 'var(--color-sand-light)',
                    padding: '0.4rem 0.65rem',
                    borderRadius: '4px',
                    border: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    minWidth: '220px',
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={appPath(rel.images[0])}
                    alt={rel.name}
                    style={{ width: '38px', height: '48px', objectFit: 'cover', borderRadius: '2px' }}
                  />
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-forest)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '140px' }}>
                      {rel.name}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--color-muted-text)' }}>
                      {formatPrice(rel.price, currency)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
