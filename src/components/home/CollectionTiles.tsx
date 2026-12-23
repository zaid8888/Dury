import {appPath} from '../../lib/paths'
import React from 'react';
import type { ProductCategory } from '../../types';
import { ArrowUpRight } from 'lucide-react';

interface CollectionTilesProps {
  products: {category:ProductCategory}[];
  onSelectCategory: (cat: ProductCategory) => void;
}

export const CollectionTiles: React.FC<CollectionTilesProps> = ({ onSelectCategory, products }) => {
  const collections: {
    category: ProductCategory;
    name: string;
    subtitle: string;
    image: string;
  }[] = [
    {
      category: 'pret',
      name: 'Luxury Pret',
      subtitle: 'Raw Silk, Swiss Lawn & Shadow Chikankari',
      image: '/images/products/hero-raw-silk.jpg',
    },
    {
      category: 'festive',
      name: 'Festive Occasions',
      subtitle: 'Royal Emerald Kalidars & Zardozi Organza',
      image: '/images/products/festive-kalidar.jpg',
    },
    {
      category: 'modest',
      name: 'Modest & Kaftans',
      subtitle: 'Embroidered Silk Kaftans & Abayas',
      image: '/images/products/modest-kaftan.jpg',
    },
    {
      category: 'everyday',
      name: 'Everyday Essentials',
      subtitle: 'Hand-loomed Khaddar & Pure Cotton Kurtas',
      image: '/images/products/everyday-cotton.jpg',
    },
    {
      category: 'shawls',
      name: 'Artisanal Shawls',
      subtitle: 'Kashmiri Pashmina & Velvet Dupattas',
      image: '/images/products/pashmina-shawl.jpg',
    },
  ];

  return (
    <section style={{ padding: 'var(--section-space) 0', backgroundColor: 'var(--color-ivory)' }}>
      <div className="container">
        <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 3rem auto' }}>
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 600,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'var(--color-champagne)',
              display: 'block',
              marginBottom: '0.5rem',
            }}
          >
            Curated Categories
          </span>
          <h2 style={{ marginBottom: '0.75rem' }}>Shop by Collection</h2>
          <p style={{ color: 'var(--color-muted-text)', fontSize: '0.98rem' }}>
            Each garment is cut and assembled in measured batches, honoring time-tested craftsmanship and effortless modern wearability.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1.5rem',
          }}
        >
          {collections.map((c) => (
            <div
              key={c.category}
              onClick={() => onSelectCategory(c.category)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') onSelectCategory(c.category); }}
              style={{
                position: 'relative',
                borderRadius: 'var(--card-radius)',
                overflow: 'hidden',
                backgroundColor: 'var(--color-sand)',
                border: '1px solid var(--border-subtle)',
                aspectRatio: '3/4',
                cursor: 'pointer',
                transition: 'transform var(--transition-normal), box-shadow var(--transition-normal)',
              }}
              className="collection-tile-card"
            >
              <img
                src={appPath(c.image)}
                alt={c.name}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transition: 'transform 450ms ease',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(to top, rgba(27, 43, 35, 0.88) 0%, rgba(27, 43, 35, 0.2) 55%, transparent 100%)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  padding: '1.5rem',
                  color: 'var(--color-ivory)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.74rem', color: 'var(--color-champagne-light)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {products.filter(p=>p.category===c.category).length} available to view
                  </span>
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(255, 255, 255, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ArrowUpRight size={16} />
                  </div>
                </div>

                <h3
                  style={{
                    color: 'var(--color-ivory)',
                    fontFamily: 'var(--font-heading)',
                    fontSize: '1.5rem',
                    fontWeight: 500,
                    marginBottom: '0.2rem',
                  }}
                >
                  {c.name}
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'rgba(245, 240, 232, 0.8)' }}>
                  {c.subtitle}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .collection-tile-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 28px rgba(36, 35, 33, 0.15);
        }
        .collection-tile-card:hover img {
          transform: scale(1.05);
        }
      `}</style>
    </section>
  );
};
