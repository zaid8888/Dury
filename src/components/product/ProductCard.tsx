import {appPath} from '../../lib/paths'
import React from 'react';
import type { Product } from '../../types';
import { Heart, Eye, ShoppingBag } from 'lucide-react';
import { formatPrice, type CurrencyMode } from '../../lib/storage';

interface ProductCardProps {
  product: Product;
  currency: CurrencyMode;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  currency,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}) => {
  const isOutOfStock = product.stock <= 0;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        backgroundColor: 'var(--color-ivory)',
        borderRadius: 'var(--card-radius)',
        border: '1px solid var(--border-subtle)',
        overflow: 'hidden',
        transition: 'transform var(--transition-fast), box-shadow var(--transition-fast)',
      }}
      className="dury-product-card"
    >
      {/* Top Image Container (3:4 ratio) */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '3/4',
          backgroundColor: 'var(--color-sand)',
          overflow: 'hidden',
          cursor: 'pointer',
        }}
        onClick={() => onSelectProduct(product)}
      >
        <img
          src={appPath(product.images[0])}
          alt={product.name}
          loading="lazy"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transition: 'transform 380ms ease',
          }}
          className="product-main-img"
        />

        {/* Badge */}
        {product.badge && (
          <div style={{ position: 'absolute', top: '12px', left: '12px', zIndex: 2 }}>
            <span
              className={`badge-tag ${
                product.badge === 'New Arrival'
                  ? 'new-arrival'
                  : product.badge === 'Bestseller'
                  ? 'bestseller'
                  : product.badge === 'Limited Edition'
                  ? 'limited'
                  : 'made-to-order'
              }`}
            >
              {product.badge}
            </span>
          </div>
        )}

        {/* Out of Stock Overlay */}
        {isOutOfStock && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(36, 35, 33, 0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-ivory)',
              fontWeight: 600,
              fontSize: '0.85rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              zIndex: 3,
            }}
          >
            Sold Out
          </div>
        )}

        {/* Wishlist Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            width: '34px',
            height: '34px',
            borderRadius: '50%',
            backgroundColor: 'rgba(245, 240, 232, 0.9)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isWishlisted ? '#b83b3b' : 'var(--color-forest)',
            zIndex: 4,
            border: 'none',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
          }}
        >
          <Heart size={16} fill={isWishlisted ? '#b83b3b' : 'none'} />
        </button>

        {/* Quick View Hover Bar */}
        <div
          className="quick-action-bar"
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '0.75rem',
            background: 'linear-gradient(to top, rgba(38, 61, 50, 0.85), transparent)',
            display: 'flex',
            justifyContent: 'center',
            gap: '0.5rem',
            opacity: 0,
            transform: 'translateY(8px)',
            transition: 'all 240ms ease',
            zIndex: 4,
          }}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelectProduct(product);
            }}
            style={{
              backgroundColor: 'var(--color-ivory)',
              color: 'var(--color-forest)',
              padding: '0.5rem 0.9rem',
              borderRadius: 'var(--button-radius)',
              fontSize: '0.78rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <Eye size={14} />
            <span>View Details</span>
          </button>

          {onQuickAdd && !isOutOfStock && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(product);
              }}
              style={{
                backgroundColor: 'var(--color-forest)',
                color: 'var(--color-ivory)',
                padding: '0.5rem 0.9rem',
                borderRadius: 'var(--button-radius)',
                fontSize: '0.78rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <ShoppingBag size={14} />
              <span>Select Size</span>
            </button>
          )}
        </div>
      </div>

      {/* Product Details Section */}
      <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        {/* Category & Collection */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
          <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-champagne)', fontWeight: 600 }}>
            {product.categoryLabel}
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--color-muted-text)' }}>
            SKU: {product.sku}
          </span>
        </div>

        {/* Product Title */}
        <h4
          onClick={() => onSelectProduct(product)}
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '1.25rem',
            fontWeight: 500,
            color: 'var(--color-forest)',
            lineHeight: 1.25,
            marginBottom: '0.3rem',
            cursor: 'pointer',
          }}
        >
          {product.name}
        </h4>

        {/* Short Subtitle */}
        <p
          style={{
            fontSize: '0.8rem',
            color: 'var(--color-muted-text)',
            lineHeight: 1.4,
            marginBottom: '0.75rem',
            flexGrow: 1,
          }}
        >
          {product.subtitle}
        </p>

        {/* Bottom row: Color Swatches & Price */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '0.65rem',
            borderTop: '1px solid var(--border-subtle)',
            marginTop: 'auto',
          }}
        >
          {/* Color Dots */}
          <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
            {product.colors.map((c, i) => (
              <span
                key={i}
                title={c.name}
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: c.hex,
                  border: '1px solid rgba(0, 0, 0, 0.15)',
                  display: 'inline-block',
                }}
              />
            ))}
          </div>

          {/* Price */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
            {product.originalPrice && (
              <span
                style={{
                  fontSize: '0.8rem',
                  textDecoration: 'line-through',
                  color: 'var(--color-muted-text)',
                }}
              >
                {formatPrice(product.originalPrice, currency)}
              </span>
            )}
            <span
              style={{
                fontSize: '1.05rem',
                fontWeight: 600,
                color: 'var(--color-charcoal)',
                fontFamily: 'var(--font-body)',
              }}
            >
              {formatPrice(product.price, currency)}
            </span>
          </div>
        </div>
      </div>

      <style>{`
        .dury-product-card:hover {
          box-shadow: 0 10px 24px rgba(36, 35, 33, 0.08);
          transform: translateY(-3px);
        }
        .dury-product-card:hover .quick-action-bar {
          opacity: 1;
          transform: translateY(0);
        }
        .dury-product-card:hover .product-main-img {
          transform: scale(1.03);
        }
      `}</style>
    </div>
  );
};
