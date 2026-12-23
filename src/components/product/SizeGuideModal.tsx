import React, { useState } from 'react';
import { X, Ruler, Sparkles } from 'lucide-react';

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({ isOpen, onClose }) => {
  const [unit, setUnit] = useState<'inches' | 'cm'>('inches');

  if (!isOpen) return null;

  // Measurement charts
  const measurementsInches = [
    { size: 'XS', bust: '34"', waist: '28"', hips: '38"', length: '40"', shoulder: '14.0"', trouserLength: '37"' },
    { size: 'S', bust: '36"', waist: '30"', hips: '40"', length: '41"', shoulder: '14.5"', trouserLength: '38"' },
    { size: 'M', bust: '39"', waist: '33"', hips: '43"', length: '42"', shoulder: '15.0"', trouserLength: '39"' },
    { size: 'L', bust: '42"', waist: '36"', hips: '46"', length: '43"', shoulder: '15.5"', trouserLength: '39"' },
    { size: 'XL', bust: '45"', waist: '39"', hips: '49"', length: '44"', shoulder: '16.0"', trouserLength: '40"' },
    { size: 'Custom Fit', bust: 'Bespoke', waist: 'Bespoke', hips: 'Bespoke', length: 'Bespoke', shoulder: 'Bespoke', trouserLength: 'Bespoke' },
  ];

  const measurementsCm = [
    { size: 'XS', bust: '86 cm', waist: '71 cm', hips: '96 cm', length: '101 cm', shoulder: '35.5 cm', trouserLength: '94 cm' },
    { size: 'S', bust: '91 cm', waist: '76 cm', hips: '101 cm', length: '104 cm', shoulder: '37 cm', trouserLength: '96.5 cm' },
    { size: 'M', bust: '99 cm', waist: '84 cm', hips: '109 cm', length: '107 cm', shoulder: '38 cm', trouserLength: '99 cm' },
    { size: 'L', bust: '107 cm', waist: '91 cm', hips: '117 cm', length: '109 cm', shoulder: '39.5 cm', trouserLength: '99 cm' },
    { size: 'XL', bust: '114 cm', waist: '99 cm', hips: '124 cm', length: '112 cm', shoulder: '40.5 cm', trouserLength: '101 cm' },
    { size: 'Custom Fit', bust: 'Bespoke', waist: 'Bespoke', hips: 'Bespoke', length: 'Bespoke', shoulder: 'Bespoke', trouserLength: 'Bespoke' },
  ];

  const activeChart = unit === 'inches' ? measurementsInches : measurementsCm;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--color-ivory)',
          width: '95%',
          maxWidth: '720px',
          maxHeight: '90vh',
          borderRadius: 'var(--card-radius)',
          boxShadow: '0 20px 50px rgba(27, 43, 35, 0.25)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--color-sand-light)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <Ruler size={20} color="var(--color-forest)" />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.45rem', color: 'var(--color-forest)', margin: 0 }}>
              DURY Garment Sizing & Fit Guide
            </h3>
          </div>

          <button onClick={onClose} aria-label="Close size guide" style={{ padding: '0.4rem', color: 'var(--color-forest)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div style={{ overflowY: 'auto', padding: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap:'wrap',gap:'1rem', alignItems: 'center', marginBottom: '1.25rem' }}>
            <p style={{ fontSize: '0.86rem', color: 'var(--color-muted-text)', margin: 0 }}>
              Standard finished garment measurements. For loose/relaxed fit kurtas, choose your true size.
            </p>

            {/* Toggle Unit */}
            <div
              style={{
                display: 'inline-flex',
                backgroundColor: 'var(--color-sand)',
                padding: '3px',
                borderRadius: '4px',
                fontSize: '0.78rem',
              }}
            >
              <button
                onClick={() => setUnit('inches')}
                style={{
                  padding: '0.3rem 0.75rem',
                  borderRadius: '3px',
                  fontWeight: unit === 'inches' ? 700 : 400,
                  backgroundColor: unit === 'inches' ? 'var(--color-forest)' : 'transparent',
                  color: unit === 'inches' ? 'var(--color-ivory)' : 'var(--color-charcoal)',
                }}
              >
                Inches (&Prime;)
              </button>
              <button
                onClick={() => setUnit('cm')}
                style={{
                  padding: '0.3rem 0.75rem',
                  borderRadius: '3px',
                  fontWeight: unit === 'cm' ? 700 : 400,
                  backgroundColor: unit === 'cm' ? 'var(--color-forest)' : 'transparent',
                  color: unit === 'cm' ? 'var(--color-ivory)' : 'var(--color-charcoal)',
                }}
              >
                Centimetres (cm)
              </button>
            </div>
          </div>

          {/* Table */}
          <div style={{ overflowX: 'auto', marginBottom: '1.75rem', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--color-sand)', color: 'var(--color-forest)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Size</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Bust</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Waist</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Hips</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Kurta Length</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Shoulder</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Trouser Length</th>
                </tr>
              </thead>
              <tbody>
                {activeChart.map((row, idx) => (
                  <tr
                    key={idx}
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      backgroundColor: idx % 2 === 0 ? 'var(--color-ivory)' : 'var(--color-sand-light)',
                    }}
                  >
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 600, color: 'var(--color-forest)' }}>{row.size}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{row.bust}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{row.waist}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{row.hips}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{row.length}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{row.shoulder}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>{row.trouserLength}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Custom Fit Note */}
          <div
            style={{
              backgroundColor: 'var(--color-sand-light)',
              padding: '1.25rem',
              borderRadius: '4px',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              gap: '0.75rem',
              alignItems: 'flex-start',
            }}
          >
            <Sparkles size={20} color="var(--color-champagne)" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', color: 'var(--color-forest)', marginBottom: '0.2rem' }}>
                Need Bespoke Custom Stitching?
              </h4>
              <p style={{ fontSize: '0.82rem', color: 'var(--color-muted-text)', lineHeight: 1.5, margin: 0 }}>
                Select &ldquo;Custom Fit&rdquo; during checkout or order placement. Our atelier team will contact you directly on WhatsApp or email to note your exact shoulder, sleeve length, and desired shirt length at no extra charge.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
