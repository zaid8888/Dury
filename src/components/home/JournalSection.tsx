import {appPath} from '../../lib/paths'
import {useContent} from '../../lib/site'
import React, { useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';

export const JournalSection: React.FC = () => {
  const [selectedArticle, setSelectedArticle] = useState<{
    title: string;
    category: string;
    readTime: string;
    image: string;
    excerpt: string;
    fullText: string[];
  } | null>(null);

  const copy=useContent()
  const articles = copy.stories?.length?copy.stories.map(a=>({
    title:a.title,category:'Atelier journal',readTime:Math.ceil(a.body.split(/\s+/).length/200)+' min read',
    image:copy.image||'/images/products/hero-raw-silk.jpg',excerpt:a.body.slice(0,130),fullText:a.body.split('\n')
  })):[
    {
      title: 'The Art of Handmade: Why Intentional Making Matters',
      category: 'Artisanal Craft',
      readTime: '4 min read',
      image: '/images/products/hero-raw-silk.jpg',
      excerpt: 'In an era dominated by hyper-fast fashion, slowing down to honor the rhythm of human hands brings timeless grace into what we wear.',
      fullText: [
        'There is an unhurried beauty in garments touched by human hands. At DURY, we look to the historical ateliers of the subcontinent where every seam, knot, and marori cord was executed with deliberate reverence.',
        'When a craftsperson guides silk thread through delicate Swiss lawn or raw silk, the result carries subtle, organic variations that automated machines can never replicate.',
        'We believe luxury is not about loud branding or excessive embellishment. Real luxury is the feeling of pure natural fibres against your skin and the reassurance that your garment was made slowly, ethically, and thoughtfully.'
      ]
    },
    {
      title: 'Choosing the Right Fabric: Raw Silk vs. Washed Flax Linen',
      category: 'Textile Guide',
      readTime: '5 min read',
      image: '/images/products/everyday-cotton.jpg',
      excerpt: 'Understanding fabric structure transforms how garments drape, breathe, and age through the changing seasons of the year.',
      fullText: [
        'Fabric is the soul of any piece of clothing. Understanding the difference between raw silk, hand-loomed khaddar, and washed European linen allows you to curate an enduring wardrobe.',
        'Raw silk holds its architectural shape cleanly, making it ideal for structured pret kurtas and festive dinners where crisp silhouette definition is desired.',
        'Washed linen and cotton khaddar, on the other hand, soften and drape with every wear. They breathe naturally during warm afternoons, keeping you cool while retaining an understated, tactile dignity.'
      ]
    },
    {
      title: 'Styling Across Occasions: From Daytime Pret to Evening Festive',
      category: 'Editorial Style',
      readTime: '3 min read',
      image: '/images/products/pashmina-shawl.jpg',
      excerpt: 'How thoughtful silhouettes and artisanal dupattas seamlessly transition daytime modest tunics into celebratory twilight ensembles.',
      fullText: [
        'Versatility is at the heart of quiet luxury. A well-constructed monochrome kurta can serve as effortless daily wear or, with a single shift in styling, become an evening festive highlight.',
        'Pairing an ivory raw silk kurta with flat leather sandals and minimal jewelry creates a serene daytime look. Come evening, adding an artisanal sozni wool shawl or an organza dupatta with hand-corded zari borders instantly transforms the ensemble.',
        'Invest in foundational separates in neutral tones — Heritage Ivory, Botanical Forest, and Natural Sand — that interchange effortlessly throughout your wardrobe.'
      ]
    }
  ];

  return (
    <section style={{ padding: 'var(--section-space) 0', backgroundColor: 'var(--color-ivory)' }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '3rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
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
              The Atelier Journal
            </span>
            <h2 style={{ margin: 0 }}>Stories & Reflections</h2>
          </div>
          <p style={{ color: 'var(--color-muted-text)', fontSize: '0.92rem', maxWidth: '380px', margin: 0 }}>
            Essays on slow fashion, textile heritage, and the quiet beauty of intentional dressing.
          </p>
        </div>

        {/* 3 Story Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
            gap: '2rem',
          }}
        >
          {articles.map((art, idx) => (
            <article
              key={idx}
              onClick={() => setSelectedArticle(art)}
              style={{
                backgroundColor: 'var(--color-sand-light)',
                borderRadius: 'var(--card-radius)',
                overflow: 'hidden',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                cursor: 'pointer',
                transition: 'transform var(--transition-fast), box-shadow var(--transition-fast)',
              }}
              className="journal-card"
            >
              <div style={{ width: '100%', aspectRatio: '16/10', overflow: 'hidden', backgroundColor: 'var(--color-sand)' }}>
                <img
                  src={appPath(art.image)}
                  alt={art.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 380ms ease' }}
                  className="journal-img"
                />
              </div>

              <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--color-champagne)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
                  <span>{art.category}</span>
                  <span style={{ color: 'var(--color-muted-text)', textTransform: 'none' }}>{art.readTime}</span>
                </div>

                <h3
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '1.35rem',
                    color: 'var(--color-forest)',
                    lineHeight: 1.25,
                    marginBottom: '0.65rem',
                  }}
                >
                  {art.title}
                </h3>

                <p style={{ fontSize: '0.86rem', color: 'var(--color-muted-text)', lineHeight: 1.6, marginBottom: '1.25rem', flexGrow: 1 }}>
                  {art.excerpt}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--color-forest)', fontSize: '0.82rem', fontWeight: 600 }}>
                  <span>Read Article</span>
                  <ArrowUpRight size={14} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Article Detail Modal */}
      {selectedArticle && (
        <div className="modal-backdrop" onClick={() => setSelectedArticle(null)}>
          <div
            className="animate-slide-up"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--color-ivory)',
              width: '95%',
              maxWidth: '680px',
              maxHeight: '85vh',
              borderRadius: 'var(--card-radius)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 20px 50px rgba(27, 43, 35, 0.25)',
            }}
          >
            <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-champagne)', fontWeight: 600, textTransform: 'uppercase' }}>
                {selectedArticle.category} &bull; {selectedArticle.readTime}
              </span>
              <button onClick={() => setSelectedArticle(null)} style={{ color: 'var(--color-forest)' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ overflowY: 'auto', padding: '2rem' }}>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-forest)', fontSize: '2rem', lineHeight: 1.2, marginBottom: '1.25rem' }}>
                {selectedArticle.title}
              </h2>

              <img
                src={appPath(selectedArticle.image)}
                alt=""
                style={{ width: '100%', maxHeight: '320px', objectFit: 'cover', borderRadius: '4px', marginBottom: '1.5rem' }}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.95rem', lineHeight: 1.75, color: 'var(--color-charcoal)' }}>
                {selectedArticle.fullText.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>

              <div style={{ marginTop: '2rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border-subtle)', fontStyle: 'italic', fontSize: '0.85rem', color: 'var(--color-muted-text)' }}>
                Published by DURY Editorial Atelier &bull; Lahore & Worldwide
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .journal-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 28px rgba(36, 35, 33, 0.08);
        }
        .journal-card:hover .journal-img {
          transform: scale(1.04);
        }
      `}</style>
    </section>
  );
};
