import React, { useState } from 'react';
import type { Product } from '../../types';
import {
  Plus,
  Search,
  RotateCcw,
  Edit2,
  Trash2,
  Package,
  AlertTriangle,
  TrendingUp,
  Tag,
  ArrowLeft,
  Check,
  Lock,
} from 'lucide-react';
import { ProductFormModal } from './ProductFormModal';
import { formatPrice, resetToDefaultCatalog, type CurrencyMode } from '../../lib/storage';

interface AdminClothingManagerProps {
  products: Product[];
  currency: CurrencyMode;
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onBackToStore: () => void;
  onLockSession?: () => void;
}

export const AdminClothingManager: React.FC<AdminClothingManagerProps> = ({
  products,
  currency,
  onSaveProduct,
  onDeleteProduct,
  onBackToStore,
  onLockSession,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // Compute metrics
  const totalValuation = products.reduce((acc, p) => acc + p.price * p.stock, 0);
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleOpenAdd = () => {
    setProductToEdit(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setProductToEdit(p);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove "${name}" from DURY catalog?`)) {
      onDeleteProduct(id);
      showNotification(`"${name}" removed successfully.`);
    }
  };

  const handleResetCatalog = () => {
    if (window.confirm('Restore original curated 30 ladies clothes dataset? Any newly added custom items will be reset.')) {
      resetToDefaultCatalog();
      showNotification('Catalog restored to default 30 curated ladies clothes.');
    }
  };

  const handleSaveForm = (product: Product) => {
    onSaveProduct(product);
    setIsFormOpen(false);
    showNotification(`Garment "${product.name}" saved successfully.`);
  };

  const handleQuickStockUpdate = (product: Product, delta: number) => {
    const updated: Product = {
      ...product,
      stock: Math.max(0, product.stock + delta),
    };
    onSaveProduct(updated);
  };

  // Filter products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.categoryLabel.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;

    let matchesStock = true;
    if (stockFilter === 'in_stock') matchesStock = p.stock > 5;
    if (stockFilter === 'low_stock') matchesStock = p.stock > 0 && p.stock <= 5;
    if (stockFilter === 'out_of_stock') matchesStock = p.stock <= 0;

    return matchesSearch && matchesCategory && matchesStock;
  });

  return (
    <div style={{ backgroundColor: 'var(--color-ivory)', minHeight: '85vh', padding: 'clamp(24px, 4vw, 48px) 0' }}>
      <div className="container">
        {/* Top Header & Actions */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '2rem',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: '1.25rem',
          }}
        >
          <div>
            <button
              onClick={onBackToStore}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.84rem',
                color: 'var(--color-forest)',
                marginBottom: '0.5rem',
                fontWeight: 500,
              }}
            >
              <ArrowLeft size={16} />
              <span>Back to Storefront</span>
            </button>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(2rem, 3.5vw, 2.8rem)', color: 'var(--color-forest)', margin: 0 }}>
              DURY Clothing & Inventory Manager
            </h1>
            <p style={{ fontSize: '0.88rem', color: 'var(--color-muted-text)', marginTop: '0.25rem' }}>
              Add, update, or remove ladies garments. Changes sync instantly across the boutique storefront and POS terminal.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {onLockSession && (
              <button
                onClick={onLockSession}
                className="btn-ghost"
                style={{
                  fontSize: '0.82rem',
                  padding: '0.65rem 1rem',
                  border: '1px solid rgba(161, 59, 59, 0.35)',
                  color: '#a13b3b',
                  backgroundColor: 'rgba(161, 59, 59, 0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
                title="Lock Manager Session"
              >
                <Lock size={14} />
                <span>Lock Session</span>
              </button>
            )}

            <button
              onClick={handleResetCatalog}
              className="btn-secondary"
              style={{ fontSize: '0.82rem', padding: '0.65rem 1.1rem' }}
              title="Reload initial 30 curated pieces"
            >
              <RotateCcw size={15} />
              <span>Reset to 30 Defaults</span>
            </button>

            <button
              onClick={handleOpenAdd}
              className="btn-primary"
              style={{ fontSize: '0.82rem', padding: '0.65rem 1.25rem' }}
            >
              <Plus size={16} />
              <span>Add New Clothing Item</span>
            </button>
          </div>
        </div>

        {/* Live Notification Banner */}
        {notification && (
          <div
            className="animate-fade-in"
            style={{
              backgroundColor: 'var(--color-forest)',
              color: 'var(--color-ivory)',
              padding: '0.75rem 1.25rem',
              borderRadius: '4px',
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1.5rem',
              boxShadow: '0 4px 12px rgba(36, 35, 33, 0.1)',
            }}
          >
            <Check size={18} color="var(--color-champagne)" />
            <span>{notification}</span>
          </div>
        )}

        {/* KPI Summary Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1rem',
            marginBottom: '2rem',
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--color-sand-light)',
              padding: '1.25rem',
              borderRadius: 'var(--card-radius)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-forest)', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Total Garments</span>
              <Package size={18} />
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>{products.length}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-muted-text)', marginTop: '0.2rem' }}>Active catalog pieces</div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--color-sand-light)',
              padding: '1.25rem',
              borderRadius: 'var(--card-radius)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-forest)', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Catalog Valuation</span>
              <TrendingUp size={18} />
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>
              {formatPrice(totalValuation, currency)}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-muted-text)', marginTop: '0.2rem' }}>Total retail stock value</div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--color-sand-light)',
              padding: '1.25rem',
              borderRadius: 'var(--card-radius)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#b83b3b', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Low Stock Alert</span>
              <AlertTriangle size={18} />
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 700, color: '#b83b3b' }}>{lowStockCount}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-muted-text)', marginTop: '0.2rem' }}>5 or fewer pieces remaining</div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--color-sand-light)',
              padding: '1.25rem',
              borderRadius: 'var(--card-radius)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-forest)', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Sold Out Pieces</span>
              <Tag size={18} />
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--color-charcoal)' }}>{outOfStockCount}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-muted-text)', marginTop: '0.2rem' }}>Awaiting restock</div>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div
          style={{
            backgroundColor: 'var(--color-sand-light)',
            padding: '1rem',
            borderRadius: 'var(--card-radius)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.85rem',
            alignItems: 'center',
            marginBottom: '1.5rem',
          }}
        >
          {/* Search Box */}
          <div style={{ flex: '1 1 260px', position: 'relative' }}>
            <Search size={16} color="var(--color-muted-text)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search by title, SKU, or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem 0.55rem 2.25rem',
                fontSize: '0.86rem',
                border: '1px solid var(--border-subtle)',
                borderRadius: '4px',
                backgroundColor: 'var(--color-ivory)',
              }}
            />
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            style={{
              padding: '0.55rem 0.85rem',
              fontSize: '0.84rem',
              border: '1px solid var(--border-subtle)',
              borderRadius: '4px',
              backgroundColor: 'var(--color-ivory)',
            }}
          >
            <option value="all">All Categories</option>
            <option value="pret">Luxury Pret</option>
            <option value="festive">Festive Collection</option>
            <option value="modest">Modest & Kaftans</option>
            <option value="everyday">Everyday Essentials</option>
            <option value="shawls">Artisanal Shawls</option>
          </select>

          {/* Stock Filter */}
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as any)}
            style={{
              padding: '0.55rem 0.85rem',
              fontSize: '0.84rem',
              border: '1px solid var(--border-subtle)',
              borderRadius: '4px',
              backgroundColor: 'var(--color-ivory)',
            }}
          >
            <option value="all">All Stock Statuses</option>
            <option value="in_stock">In Stock (&gt; 5)</option>
            <option value="low_stock">Low Stock (&le; 5)</option>
            <option value="out_of_stock">Out of Stock (0)</option>
          </select>

          <span style={{ fontSize: '0.82rem', color: 'var(--color-muted-text)', marginLeft: 'auto' }}>
            Showing <strong>{filteredProducts.length}</strong> of {products.length} garments
          </span>
        </div>

        {/* Clothes Inventory Table */}
        <div
          style={{
            backgroundColor: 'var(--color-ivory)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--card-radius)',
            overflowX: 'auto',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--color-sand)', color: 'var(--color-forest)', borderBottom: '1px solid var(--border-subtle)' }}>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>Garment</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>SKU</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>Category</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>Price</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>Stock Units</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>Sizes</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>Badge</th>
                <th style={{ padding: '0.85rem 1rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-muted-text)' }}>
                    No clothing items match your search. Try resetting filters or add a new piece.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p, idx) => (
                  <tr
                    key={p.id}
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      backgroundColor: idx % 2 === 0 ? 'var(--color-ivory)' : 'var(--color-sand-light)',
                    }}
                  >
                    {/* Item info */}
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          style={{ width: '42px', height: '54px', objectFit: 'cover', borderRadius: '3px', flexShrink: 0 }}
                        />
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--color-forest)', fontSize: '0.92rem' }}>
                            {p.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-muted-text)', maxWidth: '240px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.subtitle}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* SKU */}
                    <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                      {p.sku}
                    </td>

                    {/* Category */}
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--color-charcoal)' }}>{p.categoryLabel}</span>
                    </td>

                    {/* Price */}
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>
                      {formatPrice(p.price, currency)}
                    </td>

                    {/* Stock modifier */}
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <button
                          onClick={() => handleQuickStockUpdate(p, -1)}
                          disabled={p.stock <= 0}
                          title="Decrease stock by 1"
                          style={{
                            width: '24px',
                            height: '24px',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: '3px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.8rem',
                            backgroundColor: 'var(--color-sand)',
                          }}
                        >
                          -
                        </button>
                        <span
                          style={{
                            fontWeight: 700,
                            minWidth: '24px',
                            textAlign: 'center',
                            color: p.stock <= 0 ? '#b83b3b' : p.stock <= 5 ? '#a8621e' : 'var(--color-forest)',
                          }}
                        >
                          {p.stock}
                        </span>
                        <button
                          onClick={() => handleQuickStockUpdate(p, 1)}
                          title="Increase stock by 1"
                          style={{
                            width: '24px',
                            height: '24px',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: '3px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.8rem',
                            backgroundColor: 'var(--color-sand)',
                          }}
                        >
                          +
                        </button>
                      </div>
                    </td>

                    {/* Sizes */}
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <span style={{ fontSize: '0.76rem', color: 'var(--color-muted-text)' }}>
                        {p.sizes.join(', ')}
                      </span>
                    </td>

                    {/* Badge */}
                    <td style={{ padding: '0.75rem 1rem' }}>
                      {p.badge ? (
                        <span
                          className={`badge-tag ${
                            p.badge === 'New Arrival'
                              ? 'new-arrival'
                              : p.badge === 'Bestseller'
                              ? 'bestseller'
                              : p.badge === 'Limited Edition'
                              ? 'limited'
                              : 'made-to-order'
                          }`}
                        >
                          {p.badge}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--color-muted-text)', fontSize: '0.76rem' }}>—</span>
                      )}
                    </td>

                    {/* Action buttons */}
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.45rem' }}>
                        <button
                          onClick={() => handleOpenEdit(p)}
                          title="Edit clothing item"
                          style={{
                            padding: '0.35rem 0.6rem',
                            borderRadius: '3px',
                            backgroundColor: 'var(--color-sand)',
                            color: 'var(--color-forest)',
                            fontSize: '0.78rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                          }}
                        >
                          <Edit2 size={13} />
                          <span>Edit</span>
                        </button>

                        <button
                          onClick={() => handleDelete(p.id, p.name)}
                          title="Delete clothing item"
                          style={{
                            padding: '0.35rem 0.55rem',
                            borderRadius: '3px',
                            backgroundColor: 'rgba(184, 59, 59, 0.1)',
                            color: '#b83b3b',
                            fontSize: '0.78rem',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Form Modal */}
      <ProductFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSaveForm}
        productToEdit={productToEdit}
      />
    </div>
  );
};
