import React, { useState } from 'react';
import type { Product, ProductCategory } from '../../types';
import { X, Plus, Image, Sparkles } from 'lucide-react';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (product: Product) => void;
  productToEdit?: Product | null;
}

const PRESET_IMAGES = [
  { label: 'Raw Silk Pret Ivory', url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=80' },
  { label: 'Linen Kaftan Sage', url: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=80' },
  { label: 'Festive Zardozi Organza', url: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1000&q=80' },
  { label: 'Khaddar Co-ord Forest', url: 'https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=1000&q=80' },
  { label: 'Sozni Pashmina Shawl', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1000&q=80' },
  { label: 'Swiss Lawn Chikankari', url: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1000&q=80' },
  { label: 'Belgian Linen Abaya', url: 'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=1000&q=80' },
  { label: 'Velvet Angrakha Wrap', url: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=1000&q=80' },
];

const AVAILABLE_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'Custom Fit'];

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  productToEdit,
}) => {
  const [name, setName] = useState(productToEdit?.name || '');
  const [sku, setSku] = useState(productToEdit?.sku || `DRY-L-${Math.floor(100 + Math.random() * 900)}`);
  const [subtitle, setSubtitle] = useState(productToEdit?.subtitle || '');
  const [price, setPrice] = useState<number>(productToEdit?.price || 15000);
  const [originalPrice, setOriginalPrice] = useState<number | undefined>(productToEdit?.originalPrice);
  const [category, setCategory] = useState<ProductCategory>(productToEdit?.category || 'pret');
  const [collection, setCollection] = useState(productToEdit?.collection || 'Heritage Autumn');
  const [stock, setStock] = useState<number>(productToEdit?.stock ?? 10);
  const [badge, setBadge] = useState<Product['badge']>(productToEdit?.badge || 'New Arrival');
  const [sizes, setSizes] = useState<string[]>(productToEdit?.sizes || ['XS', 'S', 'M', 'L', 'XL']);
  const [fabric, setFabric] = useState(productToEdit?.fabric || 'Pure 100% Raw Silk & Hand-spun Organza');
  const [craftsmanship, setCraftsmanship] = useState(productToEdit?.craftsmanship || 'Hand-guided resham threadwork with delicate hem stitch detail');
  const [care, setCare] = useState(productToEdit?.care || 'Dry clean only. Store wrapped in dark muslin bag.');
  const [description, setDescription] = useState(productToEdit?.description || 'Tailored with intentional ease and artisanal care, celebrating the beauty of quiet luxury.');
  const [imageUrl, setImageUrl] = useState(productToEdit?.images[0] || PRESET_IMAGES[0].url);
  const [secondaryImageUrl, setSecondaryImageUrl] = useState(productToEdit?.images[1] || '');

  const [colors, setColors] = useState<{ name: string; hex: string }[]>(
    productToEdit?.colors || [
      { name: 'Heritage Ivory', hex: '#F5F0E8' },
      { name: 'Botanical Forest', hex: '#263D32' },
    ]
  );
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#263D32');

  const toggleSize = (sz: string) => {
    if (sizes.includes(sz)) {
      if (sizes.length > 1) {
        setSizes(sizes.filter((s) => s !== sz));
      }
    } else {
      setSizes([...sizes, sz]);
    }
  };

  const handleAddColor = () => {
    if (!newColorName.trim()) return;
    setColors([...colors, { name: newColorName.trim(), hex: newColorHex }]);
    setNewColorName('');
  };

  const handleRemoveColor = (idx: number) => {
    if (colors.length > 1) {
      setColors(colors.filter((_, i) => i !== idx));
    }
  };

  const categoryLabels: Record<ProductCategory, string> = {
    pret: 'Luxury Pret',
    festive: 'Festive Collection',
    modest: 'Modest & Kaftans',
    everyday: 'Everyday Essentials',
    shawls: 'Artisanal Shawls',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price || !imageUrl) {
      alert('Please provide product name, price, and primary image.');
      return;
    }

    const images = [imageUrl];
    if (secondaryImageUrl) images.push(secondaryImageUrl);

    const product: Product = {
      id: productToEdit?.id || `dury-custom-${Date.now()}`,
      sku,
      name,
      subtitle,
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      category,
      categoryLabel: categoryLabels[category],
      collection,
      images,
      sizes,
      colors,
      fabric,
      craftsmanship,
      care,
      stock: Number(stock),
      badge: badge || undefined,
      description,
      featured: productToEdit?.featured || false,
      createdAt: productToEdit?.createdAt || new Date().toISOString(),
    };

    onSave(product);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--color-ivory)',
          width: '95%',
          maxWidth: '840px',
          maxHeight: '92vh',
          borderRadius: 'var(--card-radius)',
          boxShadow: '0 24px 60px rgba(27, 43, 35, 0.25)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--color-sand-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <Sparkles size={18} color="var(--color-forest)" />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', color: 'var(--color-forest)', margin: 0 }}>
              {productToEdit ? `Edit Garment: ${productToEdit.name}` : 'Add New Clothing Item to DURY'}
            </h3>
          </div>

          <button onClick={onClose} aria-label="Close" style={{ padding: '0.4rem', color: 'var(--color-forest)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Row 1: Title and SKU */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Garment Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Zahra Hand-Embroidered Raw Silk Tunic"
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                SKU / Code *
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
            </div>
          </div>

          {/* Subtitle */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Short Artisan Subtitle
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Hand-laid resham threadwork with sheer organza dupata"
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--button-radius)',
                backgroundColor: 'var(--color-sand-light)',
              }}
            />
          </div>

          {/* Row 2: Price, Original Price, Stock, Category */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Price (PKR Rs.) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Compare Price (Optional)
              </label>
              <input
                type="number"
                min={0}
                value={originalPrice || ''}
                onChange={(e) => setOriginalPrice(e.target.value ? Number(e.target.value) : undefined)}
                placeholder="e.g. 28000"
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Stock Units Available *
              </label>
              <input
                type="number"
                required
                min={0}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              >
                <option value="pret">Luxury Pret</option>
                <option value="festive">Festive Collection</option>
                <option value="modest">Modest & Kaftans</option>
                <option value="everyday">Everyday Essentials</option>
                <option value="shawls">Artisanal Shawls</option>
              </select>
            </div>
          </div>

          {/* Row 3: Collection and Badge */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Collection Name
              </label>
              <input
                type="text"
                value={collection}
                onChange={(e) => setCollection(e.target.value)}
                placeholder="Heritage Autumn, Solstice Silk, Atelier Lawn, Nomad Linen"
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Showcase Badge
              </label>
              <select
                value={badge || ''}
                onChange={(e) => setBadge((e.target.value as Product['badge']) || undefined)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              >
                <option value="">No Badge</option>
                <option value="New Arrival">New Arrival</option>
                <option value="Bestseller">Bestseller</option>
                <option value="Limited Edition">Limited Edition</option>
                <option value="Made to Order">Made to Order</option>
              </select>
            </div>
          </div>

          {/* Available Sizes */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Available Sizes (Check to include):
            </label>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {AVAILABLE_SIZES.map((sz) => (
                <button
                  type="button"
                  key={sz}
                  onClick={() => toggleSize(sz)}
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: '4px',
                    fontSize: '0.84rem',
                    fontWeight: sizes.includes(sz) ? 600 : 400,
                    backgroundColor: sizes.includes(sz) ? 'var(--color-forest)' : 'var(--color-sand-light)',
                    color: sizes.includes(sz) ? 'var(--color-ivory)' : 'var(--color-charcoal)',
                    border: sizes.includes(sz) ? '1px solid var(--color-forest)' : '1px solid var(--border-subtle)',
                  }}
                >
                  {sz} {sizes.includes(sz) ? '✓' : ''}
                </button>
              ))}
            </div>
          </div>

          {/* Colors */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Garment Color Variations:
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '0.5rem' }}>
              {colors.map((c, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    backgroundColor: 'var(--color-sand)',
                    padding: '0.3rem 0.6rem',
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                  }}
                >
                  <span style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: c.hex, border: '1px solid rgba(0,0,0,0.2)' }} />
                  <span>{c.name}</span>
                  <button type="button" onClick={() => handleRemoveColor(idx)} style={{ color: 'var(--color-muted-text)', padding: '0 2px' }}>
                    &times;
                  </button>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Color Name (e.g. Forest Green)"
                value={newColorName}
                onChange={(e) => setNewColorName(e.target.value)}
                style={{
                  padding: '0.45rem 0.75rem',
                  fontSize: '0.82rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
              <input
                type="color"
                value={newColorHex}
                onChange={(e) => setNewColorHex(e.target.value)}
                style={{
                  width: '38px',
                  height: '34px',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  backgroundColor: 'transparent',
                }}
              />
              <button
                type="button"
                onClick={handleAddColor}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.45rem 0.75rem',
                  fontSize: '0.82rem',
                  backgroundColor: 'var(--color-sand)',
                  borderRadius: '4px',
                }}
              >
                <Plus size={14} />
                <span>Add Color</span>
              </button>
            </div>
          </div>

          {/* Image Selection & Presets */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Primary Garment Image URL *
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.6rem' }}>
              <input
                type="url"
                required
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                style={{
                  flex: 1,
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
            </div>

            {/* Quick Presets Picker */}
            <div style={{ backgroundColor: 'var(--color-sand-light)', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-forest)', fontWeight: 600, display: 'block', marginBottom: '0.4rem' }}>
                <Image size={13} style={{ display: 'inline', marginRight: '4px' }} />
                Or Select from Curated Quiet-Luxury Image Presets:
              </span>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {PRESET_IMAGES.map((p, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => setImageUrl(p.url)}
                    style={{
                      fontSize: '0.75rem',
                      padding: '0.25rem 0.6rem',
                      borderRadius: '3px',
                      backgroundColor: imageUrl === p.url ? 'var(--color-forest)' : 'var(--color-sand)',
                      color: imageUrl === p.url ? 'var(--color-ivory)' : 'var(--color-charcoal)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Description & Details */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Fabric & Composition
              </label>
              <input
                type="text"
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Craftsmanship Detail
              </label>
              <input
                type="text"
                value={craftsmanship}
                onChange={(e) => setCraftsmanship(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Artisan Care Instructions
              </label>
              <input
                type="text"
                value={care}
                onChange={(e) => setCare(e.target.value)}
                placeholder="e.g. Dry clean only. Store draped in muslin bag."
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Secondary Angle Image URL (Optional)
              </label>
              <input
                type="url"
                value={secondaryImageUrl}
                onChange={(e) => setSecondaryImageUrl(e.target.value)}
                placeholder="https://..."
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--button-radius)',
                  backgroundColor: 'var(--color-sand-light)',
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Editorial Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--button-radius)',
                backgroundColor: 'var(--color-sand-light)',
                resize: 'vertical',
              }}
            />
          </div>

          {/* Form Actions */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '1rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {productToEdit ? 'Save Changes' : 'Publish Garment to Catalog & POS'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
