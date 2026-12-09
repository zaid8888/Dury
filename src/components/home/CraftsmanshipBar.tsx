import React from 'react';
import { Scissors, Feather, Sparkles, HeartHandshake } from 'lucide-react';

export const CraftsmanshipBar: React.FC = () => {
  const hallmarks = [
    {
      icon: <Scissors size={22} color="var(--color-forest)" />,
      title: 'Handmade Details',
      desc: 'Hand-guided resham embroidery, sozni needlepoint, and hand-finished hems.',
    },
    {
      icon: <Feather size={22} color="var(--color-forest)" />,
      title: 'Natural Pure Fibres',
      desc: 'Pure mulberry silk, breathable Swiss combed lawn, and washed European linen.',
    },
    {
      icon: <Sparkles size={22} color="var(--color-forest)" />,
      title: 'Considered Finishing',
      desc: 'French seam construction, clean bindings, and river-shell buttons.',
    },
    {
      icon: <HeartHandshake size={22} color="var(--color-forest)" />,
      title: 'Made to be Treasured',
      desc: 'Small, thoughtful batches crafted with longevity and timeless grace in mind.',
    },
  ];

  return (
    <section
      style={{
        backgroundColor: 'var(--color-sand-light)',
        borderBottom: '1px solid var(--border-subtle)',
        padding: 'clamp(36px, 4.5vw, 60px) 0',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '2rem',
          }}
        >
          {hallmarks.map((h, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '1rem',
              }}
            >
              <div
                style={{
                  backgroundColor: 'var(--color-ivory)',
                  padding: '0.75rem',
                  borderRadius: '4px',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {h.icon}
              </div>
              <div>
                <h4
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '1.2rem',
                    color: 'var(--color-forest)',
                    marginBottom: '0.25rem',
                    fontWeight: 600,
                  }}
                >
                  {h.title}
                </h4>
                <p
                  style={{
                    fontSize: '0.84rem',
                    color: 'var(--color-muted-text)',
                    lineHeight: 1.5,
                  }}
                >
                  {h.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
