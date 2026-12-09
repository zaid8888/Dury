import type { Product } from '../types';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'dury-01',
    sku: 'DRY-LP-001',
    name: 'Zahra Embroidered Raw Silk 3-Piece',
    subtitle: 'Hand-laid resham threadwork with sheer organza dupatta',
    price: 32500,
    originalPrice: 36000,
    category: 'pret',
    categoryLabel: 'Luxury Pret',
    collection: 'Heritage Autumn',
    images: [
      '/images/products/hero-raw-silk.jpg',
      '/images/products/festive-kalidar.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'Custom Fit'],
    colors: [
      { name: 'Heritage Ivory', hex: '#F5F0E8' },
      { name: 'Botanical Forest', hex: '#263D32' },
      { name: 'Antique Sand', hex: '#E7DED1' }
    ],
    fabric: 'Pure 80g Raw Silk Kurta & Pants with Hand-spun Organza Dupatta',
    craftsmanship: 'Hand-guided resham embroidery across the collar, hemline slits, and cuff details with delicate thread tassels.',
    care: 'Dry clean only. Store draped in cotton garment bag. Cool steam iron only.',
    stock: 9,
    badge: 'Bestseller',
    description: 'A tribute to artisanal restraint. The Zahra ensemble balances structured raw silk tailoring with diaphanous organza, framed by subtle hand-stitched floral borders.',
    featured: true,
    createdAt: '2026-09-15'
  },
  {
    id: 'dury-02',
    sku: 'DRY-MD-002',
    name: 'Suraya Fluted Linen Kaftan',
    subtitle: 'Full-length modest silhouette with subtle pintuck pleating',
    price: 19800,
    category: 'modest',
    categoryLabel: 'Modest & Kaftans',
    collection: 'Nomad Linen',
    images: [
      '/images/products/modest-kaftan.jpg',
      '/images/products/everyday-cotton.jpg'
    ],
    sizes: ['Free Size', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Eucalyptus Sage', hex: '#A3AD98' },
      { name: 'Desert Sand', hex: '#E7DED1' },
      { name: 'Ink Charcoal', hex: '#242321' }
    ],
    fabric: '100% Pre-washed European Flax Linen & Silk',
    craftsmanship: 'Hand-pressed pin-tucks on the yoke, finished with handmade loop-button closure and side slip pockets.',
    care: 'Gentle hand wash in cold water or dry clean. Hang dry in shade. Warm iron on damp fabric.',
    stock: 14,
    badge: 'New Arrival',
    description: 'Effortless modesty meets architectural drape. Crafted from breathable natural flax, the Suraya Kaftan offers unhurried elegance for slow mornings and quiet evenings.',
    featured: true,
    createdAt: '2026-10-01'
  },
  {
    id: 'dury-03',
    sku: 'DRY-FS-003',
    name: 'Nour Zardozi Organza Festive Tunic',
    subtitle: 'Muted champagne metallic work on gossamer organza',
    price: 38500,
    category: 'festive',
    categoryLabel: 'Festive Collection',
    collection: 'Solstice Silk',
    images: [
      '/images/products/festive-kalidar.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'Custom Fit'],
    colors: [
      { name: 'Antique Champagne', hex: '#B49A70' },
      { name: 'Heritage Ivory', hex: '#F5F0E8' }
    ],
    fabric: 'Pure Silk Organza overlay with pure viscose-habotai slip',
    craftsmanship: 'Delicate hand-laid zardozi and marori cord needlework with miniature seed pearls along neckline and sleeve hems.',
    care: 'Dry clean only by luxury garment specialist. Keep away from perfumes and liquids.',
    stock: 5,
    badge: 'Limited Edition',
    description: 'Designed for intimate celebratory occasions. Muted metallic motifs shimmer softly under evening light without ostentation.',
    featured: true,
    createdAt: '2026-09-20'
  },
  {
    id: 'dury-04',
    sku: 'DRY-EV-004',
    name: 'Layla Handwoven Khaddar Co-ord',
    subtitle: 'Relaxed two-piece tunic and straight trouser set',
    price: 14500,
    category: 'everyday',
    categoryLabel: 'Everyday Essentials',
    collection: 'Heritage Autumn',
    images: [
      '/images/products/everyday-cotton.jpg',
      '/images/products/modest-kaftan.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Botanical Forest', hex: '#263D32' },
      { name: 'Natural Sand', hex: '#E7DED1' }
    ],
    fabric: 'Hand-loomed Organic Cotton Khaddar',
    craftsmanship: 'Crafted on village pit-looms with uneven yarn texture, detailed with wooden carved buttons.',
    care: 'Machine wash on delicate cold cycle with mild detergent. Do not bleach.',
    stock: 18,
    badge: 'Bestseller',
    description: 'Tactile, grounded, and inherently comfortable. The Layla co-ord features a structured stand collar, dropped shoulders, and tailored cigarette trousers.',
    featured: true,
    createdAt: '2026-09-10'
  },
  {
    id: 'dury-05',
    sku: 'DRY-SH-005',
    name: 'Kashmir Sozni Wool Shawl',
    subtitle: 'Fine needlepoint embroidery on pure featherweight wool',
    price: 26000,
    category: 'shawls',
    categoryLabel: 'Artisanal Shawls',
    collection: 'Solstice Silk',
    images: [
      '/images/products/pashmina-shawl.jpg',
      '/images/products/festive-kalidar.jpg'
    ],
    sizes: ['One Size (100 x 200 cm)'],
    colors: [
      { name: 'Ink Charcoal', hex: '#242321' },
      { name: 'Heritage Ivory', hex: '#F5F0E8' },
      { name: 'Botanical Forest', hex: '#263D32' }
    ],
    fabric: '100% Fine Merino Wool & Cashmere Blend',
    craftsmanship: 'Hand-executed sozni needlepoint across the border edges taking over 40 hours of master artisan work.',
    care: 'Dry clean only. Wrap in unbleached cotton when not in use.',
    stock: 7,
    badge: 'Limited Edition',
    description: 'An heirloom accessory for cooler days. Subtle tone-on-tone needlework enriches an ultra-lightweight wrap that drapes naturally.',
    featured: true,
    createdAt: '2026-08-30'
  },
  {
    id: 'dury-06',
    sku: 'DRY-LP-006',
    name: 'Ayla Chikankari Lawn 2-Piece',
    subtitle: 'Delicate shadow-work on crisp luxury lawn',
    price: 18500,
    category: 'pret',
    categoryLabel: 'Luxury Pret',
    collection: 'Atelier Lawn',
    images: [
      '/images/products/hero-raw-silk.jpg',
      '/images/products/everyday-cotton.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Heritage Ivory', hex: '#F5F0E8' },
      { name: 'Eucalyptus Sage', hex: '#A3AD98' }
    ],
    fabric: '100% Superfine Combed Swiss Lawn',
    craftsmanship: 'Hand-stitched shadow embroidery (bakhia) with authentic crochet lace inserts along the sleeve hems.',
    care: 'Hand wash cold or gentle machine cycle. Iron inside out while damp.',
    stock: 12,
    badge: 'New Arrival',
    description: 'Ethereal yet resilient. Breathable lawn paired with intricate monochrome needlepoint designed for warm tropical days.',
    featured: false,
    createdAt: '2026-10-05'
  },
  {
    id: 'dury-07',
    sku: 'DRY-MD-007',
    name: 'Maryam Open-Front Linen Abaya',
    subtitle: 'Tailored kimono sleeves with raw edge fringe finish',
    price: 24500,
    category: 'modest',
    categoryLabel: 'Modest & Kaftans',
    collection: 'Nomad Linen',
    images: [
      '/images/products/modest-kaftan.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['S (52")', 'M (54")', 'L (56")', 'XL (58")'],
    colors: [
      { name: 'Botanical Forest', hex: '#263D32' },
      { name: 'Ink Charcoal', hex: '#242321' }
    ],
    fabric: 'Heavyweight Washed Belgian Linen',
    craftsmanship: 'French seam construction with invisible hand-tacked hems and detachable matching linen belt.',
    care: 'Dry clean recommended. Low steam finish.',
    stock: 11,
    badge: 'Made to Order',
    description: 'A sovereign outer layer. Its generous silhouette falls with intentional weight, providing modest coverage with a contemporary drape.',
    featured: false,
    createdAt: '2026-09-12'
  },
  {
    id: 'dury-08',
    sku: 'DRY-FS-008',
    name: 'Roshan Silk Velvet Angrakha',
    subtitle: 'Classic wrap silhouette with antique bullion tassels',
    price: 42000,
    category: 'festive',
    categoryLabel: 'Festive Collection',
    collection: 'Solstice Silk',
    images: [
      '/images/products/festive-kalidar.jpg',
      '/images/products/pashmina-shawl.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'Custom Fit'],
    colors: [
      { name: 'Botanical Forest', hex: '#263D32' },
      { name: 'Ink Charcoal', hex: '#242321' }
    ],
    fabric: 'Micro-velvet with pure habotai silk lining',
    craftsmanship: 'Handcrafted zari cords with hand-knotted antique metallic thread tassels and marori neckline borders.',
    care: 'Professional dry clean only. Do not iron directly on pile.',
    stock: 4,
    badge: 'Limited Edition',
    description: 'Inspired by traditional royal courts, reimagined for the modern Pakistani wardrobe with clean lines and deep jewel depth.',
    featured: true,
    createdAt: '2026-09-25'
  },
  {
    id: 'dury-09',
    sku: 'DRY-EV-009',
    name: 'Zoya Hand-Pleated Cotton Tunic',
    subtitle: 'Architectural box pleats with mother-of-pearl buttons',
    price: 11500,
    category: 'everyday',
    categoryLabel: 'Everyday Essentials',
    collection: 'Nomad Linen',
    images: [
      '/images/products/everyday-cotton.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Heritage Ivory', hex: '#F5F0E8' },
      { name: 'Natural Sand', hex: '#E7DED1' }
    ],
    fabric: '100% Ring-Spun Pure Cotton',
    craftsmanship: 'Hand-measured front box pleats and genuine river-shell buttons sourced from coastal artisans.',
    care: 'Machine wash gentle cold. Iron at medium heat.',
    stock: 22,
    badge: 'Bestseller',
    description: 'An everyday staple that transitions seamlessly from casual desk hours to informal tea gatherings.',
    featured: false,
    createdAt: '2026-08-18'
  },
  {
    id: 'dury-10',
    sku: 'DRY-SH-010',
    name: 'Kalamkari Hand-Block Chiffon Dupatta',
    subtitle: 'Vegetable-dyed botanical block motifs with zari edges',
    price: 13500,
    category: 'shawls',
    categoryLabel: 'Artisanal Shawls',
    collection: 'Heritage Autumn',
    images: [
      '/images/products/pashmina-shawl.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['One Size (2.75 meters)'],
    colors: [
      { name: 'Eucalyptus Sage', hex: '#A3AD98' },
      { name: 'Natural Sand', hex: '#E7DED1' }
    ],
    fabric: 'Pure Silk Chiffon with fine gold lurex border',
    craftsmanship: 'Hand block-printed by traditional woodblock craftsmen using natural indigo and madder root extracts.',
    care: 'Dry clean only to preserve natural dye luster.',
    stock: 10,
    badge: 'New Arrival',
    description: 'An artistic focal point. Hand-stamped floral flourishes honor centuries of heritage textile printing.',
    featured: false,
    createdAt: '2026-10-02'
  },
  {
    id: 'dury-11',
    sku: 'DRY-LP-011',
    name: 'Daria Smocked Silk Kurti',
    subtitle: 'Elasticated smocked yoke with flared bell sleeves',
    price: 16800,
    category: 'pret',
    categoryLabel: 'Luxury Pret',
    collection: 'Solstice Silk',
    images: [
      '/images/products/hero-raw-silk.jpg',
      '/images/products/festive-kalidar.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [
      { name: 'Eucalyptus Sage', hex: '#A3AD98' },
      { name: 'Antique Champagne', hex: '#B49A70' }
    ],
    fabric: 'Pure Tussar Silk blend',
    craftsmanship: 'Hand-honeycomb smocking across the bodice with tiny French knot highlights.',
    care: 'Dry clean only. Steam softly.',
    stock: 8,
    badge: 'New Arrival',
    description: 'A contemporary silhouette enriched with old-world smocking, designed to pair effortlessly with tailored trousers or culottes.',
    featured: false,
    createdAt: '2026-09-28'
  },
  {
    id: 'dury-12',
    sku: 'DRY-MD-012',
    name: 'Halia Textured Batwing Modest Gown',
    subtitle: 'Flowing floor-length dress with gathered cuffs',
    price: 21500,
    category: 'modest',
    categoryLabel: 'Modest & Kaftans',
    collection: 'Nomad Linen',
    images: [
      '/images/products/modest-kaftan.jpg',
      '/images/products/everyday-cotton.jpg'
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Ink Charcoal', hex: '#242321' },
      { name: 'Botanical Forest', hex: '#263D32' }
    ],
    fabric: 'Breathable Viscose Crepe with subtle slub texture',
    craftsmanship: 'Internal waist drawstring for adjustable silhouette and hand-gathered sleeve cuffs.',
    care: 'Gentle hand wash cold. Dry flat in shade.',
    stock: 15,
    badge: 'Bestseller',
    description: 'The epitome of modest grace. Batwing cut provides maximum room and breezy elegance throughout the seasons.',
    featured: false,
    createdAt: '2026-09-08'
  },
  {
    id: 'dury-13',
    sku: 'DRY-FS-013',
    name: 'Parisa Embroidered Chanderi Kalidar',
    subtitle: 'Twelve-panel flared frock with metallic gota patti',
    price: 35000,
    category: 'festive',
    categoryLabel: 'Festive Collection',
    collection: 'Heritage Autumn',
    images: [
      '/images/products/festive-kalidar.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'Custom Fit'],
    colors: [
      { name: 'Heritage Ivory', hex: '#F5F0E8' },
      { name: 'Antique Champagne', hex: '#B49A70' }
    ],
    fabric: 'Handwoven Chanderi Silk with Cotton Mulmul lining',
    craftsmanship: 'Fine metallic ribbon (gota patti) appliquéd along each kalidar flare with delicate hand hem-stitching.',
    care: 'Dry clean only. Store wrapped in muslin cloth.',
    stock: 6,
    badge: 'Made to Order',
    description: 'Twirling 12-kali silhouette that captures movement gracefully, rendered in natural ivory chanderi with muted champagne borders.',
    featured: false,
    createdAt: '2026-09-18'
  },
  {
    id: 'dury-14',
    sku: 'DRY-EV-014',
    name: 'Sana Relaxed Slub Cotton Kurta',
    subtitle: 'Straight cut with utilitarian side slit pockets',
    price: 9500,
    category: 'everyday',
    categoryLabel: 'Everyday Essentials',
    collection: 'Atelier Lawn',
    images: [
      '/images/products/everyday-cotton.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Natural Sand', hex: '#E7DED1' },
      { name: 'Eucalyptus Sage', hex: '#A3AD98' }
    ],
    fabric: '100% Handloom Slub Cotton',
    craftsmanship: 'Clean flat-felled seam finish, reinforced side slits, and banded Mandarin collar.',
    care: 'Machine wash 30°C. Medium iron.',
    stock: 25,
    badge: 'Bestseller',
    description: 'An honest, unfussy kurta designed for daily living. The textured yarn breathes freely during warm weather.',
    featured: false,
    createdAt: '2026-08-22'
  },
  {
    id: 'dury-15',
    sku: 'DRY-SH-015',
    name: 'Almas Embroidered Pashmina Stole',
    subtitle: 'Narrow artisanal wrap with botanical needlework',
    price: 22000,
    category: 'shawls',
    categoryLabel: 'Artisanal Shawls',
    collection: 'Heritage Autumn',
    images: [
      '/images/products/pashmina-shawl.jpg',
      '/images/products/everyday-cotton.jpg'
    ],
    sizes: ['One Size (70 x 200 cm)'],
    colors: [
      { name: 'Botanical Forest', hex: '#263D32' },
      { name: 'Antique Sand', hex: '#E7DED1' }
    ],
    fabric: 'Pure Cashmere Wool',
    craftsmanship: 'Hand-twisted eyelash fringes and needlepoint botanical vine embroidery along the borders.',
    care: 'Dry clean only. Fold gently.',
    stock: 9,
    badge: 'Limited Edition',
    description: 'Exquisitely soft to the touch. Easily draped over kurtas, dresses, or outerwear for understated warmth.',
    featured: false,
    createdAt: '2026-09-02'
  },
  {
    id: 'dury-16',
    sku: 'DRY-LP-016',
    name: 'Bina Pintucked Silk Co-ord Set',
    subtitle: 'Matching tunic and cigarette trousers in textured raw silk',
    price: 28000,
    category: 'pret',
    categoryLabel: 'Luxury Pret',
    collection: 'Solstice Silk',
    images: [
      '/images/products/hero-raw-silk.jpg',
      '/images/products/festive-kalidar.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Botanical Forest', hex: '#263D32' },
      { name: 'Heritage Ivory', hex: '#F5F0E8' }
    ],
    fabric: 'Raw Silk & Fine Cotton blend',
    craftsmanship: 'Hand-pressed micro-pintucks running horizontally along sleeves and cuffs.',
    care: 'Dry clean only. Cool iron on reverse side.',
    stock: 7,
    badge: 'New Arrival',
    description: 'Sharp tailoring meets tactile warmth. Designed as a unified two-piece statement in DURY signature Botanical Forest.',
    featured: false,
    createdAt: '2026-10-08'
  },
  {
    id: 'dury-17',
    sku: 'DRY-MD-017',
    name: 'Khadija Tiered Modest Maxi',
    subtitle: 'Gathered tiers with high band collar and puff shoulders',
    price: 17500,
    category: 'modest',
    categoryLabel: 'Modest & Kaftans',
    collection: 'Nomad Linen',
    images: [
      '/images/products/modest-kaftan.jpg',
      '/images/products/everyday-cotton.jpg'
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Desert Sand', hex: '#E7DED1' },
      { name: 'Ink Charcoal', hex: '#242321' }
    ],
    fabric: 'Cotton-Tencel blend for breathable drape',
    craftsmanship: 'Triple-gathered skirt tiers and concealed zip back with self-tie waist sash.',
    care: 'Hand wash cold. Line dry in shade.',
    stock: 13,
    badge: 'Bestseller',
    description: 'A modest silhouette with romantic volume. The cotton-tencel weave stays smooth and cool throughout wear.',
    featured: false,
    createdAt: '2026-09-14'
  },
  {
    id: 'dury-18',
    sku: 'DRY-FS-018',
    name: 'Meena Resham Embroidered Chiffon 3-Piece',
    subtitle: 'Heavy festive front with pure silk dupatta and slip',
    price: 36000,
    category: 'festive',
    categoryLabel: 'Festive Collection',
    collection: 'Solstice Silk',
    images: [
      '/images/products/festive-kalidar.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'Custom Fit'],
    colors: [
      { name: 'Antique Champagne', hex: '#B49A70' },
      { name: 'Eucalyptus Sage', hex: '#A3AD98' }
    ],
    fabric: 'Pure Bamberg Chiffon with Mulberry Silk Pants',
    craftsmanship: 'Traditional resham thread embroidery entwined with champagne sequin highlights.',
    care: 'Specialist dry clean only.',
    stock: 5,
    badge: 'Limited Edition',
    description: 'A celebration of Pakistani needlecraft. Graceful resham flowers meander across fine chiffon with quiet grandeur.',
    featured: false,
    createdAt: '2026-09-22'
  },
  {
    id: 'dury-19',
    sku: 'DRY-EV-019',
    name: 'Mira Handloom Khadi Tunic',
    subtitle: 'Hand-spun yarn with natural uneven slubs',
    price: 10500,
    category: 'everyday',
    categoryLabel: 'Everyday Essentials',
    collection: 'Atelier Lawn',
    images: [
      '/images/products/everyday-cotton.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Heritage Ivory', hex: '#F5F0E8' },
      { name: 'Botanical Forest', hex: '#263D32' }
    ],
    fabric: '100% Hand-spun Khadi Cotton',
    craftsmanship: 'Woven on indigenous wooden charkha looms, finished with subtle contrast side-slit bar-tacking.',
    care: 'Hand wash with neutral soap. Do not wring.',
    stock: 20,
    badge: 'Bestseller',
    description: 'Pure tactile delight. Softens with every wash, representing the soul of slow, honest textile making.',
    featured: false,
    createdAt: '2026-08-25'
  },
  {
    id: 'dury-20',
    sku: 'DRY-SH-020',
    name: 'Nilofer Zari Woven Silk Organza Dupatta',
    subtitle: 'Metallic champagne checks with tasseled corners',
    price: 15500,
    category: 'shawls',
    categoryLabel: 'Artisanal Shawls',
    collection: 'Heritage Autumn',
    images: [
      '/images/products/pashmina-shawl.jpg',
      '/images/products/festive-kalidar.jpg'
    ],
    sizes: ['One Size (2.5 meters)'],
    colors: [
      { name: 'Antique Champagne', hex: '#B49A70' },
      { name: 'Heritage Ivory', hex: '#F5F0E8' }
    ],
    fabric: 'Pure Silk Organza with real zari warp',
    craftsmanship: 'Hand-woven grid pattern with hand-plaited bullion tassels at each corner.',
    care: 'Dry clean only.',
    stock: 12,
    badge: 'New Arrival',
    description: 'Elevates any monochrome kurta into an occasion ensemble. The sheer organza holds its crisp shape impeccably.',
    featured: false,
    createdAt: '2026-10-04'
  },
  {
    id: 'dury-21',
    sku: 'DRY-LP-021',
    name: 'Samiya Block-Printed Raw Silk Tunic',
    subtitle: 'Vegetable-based indigo stamping on ivory silk',
    price: 23500,
    category: 'pret',
    categoryLabel: 'Luxury Pret',
    collection: 'Heritage Autumn',
    images: [
      '/images/products/hero-raw-silk.jpg',
      '/images/products/everyday-cotton.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Heritage Ivory', hex: '#F5F0E8' },
      { name: 'Natural Sand', hex: '#E7DED1' }
    ],
    fabric: '100% Pure Raw Silk',
    craftsmanship: 'Two-stage block stamping with natural dyes, framed by hand-stitched running kantha details.',
    care: 'Dry clean only.',
    stock: 8,
    badge: 'Made to Order',
    description: 'A study in organic balance. Hand-placed wooden block motifs honor ancient Indus Valley textile motifs.',
    featured: false,
    createdAt: '2026-09-19'
  },
  {
    id: 'dury-22',
    sku: 'DRY-MD-022',
    name: 'Zahabia Kimono Linen Kaftan',
    subtitle: 'Oversized draped fit with contrast selvedge edges',
    price: 18900,
    category: 'modest',
    categoryLabel: 'Modest & Kaftans',
    collection: 'Nomad Linen',
    images: [
      '/images/products/modest-kaftan.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['Free Size'],
    colors: [
      { name: 'Eucalyptus Sage', hex: '#A3AD98' },
      { name: 'Heritage Ivory', hex: '#F5F0E8' }
    ],
    fabric: 'Pre-washed Mid-weight Linen',
    craftsmanship: 'Seamless raglan cut with raw selvedge edge showcase along the cuffs and bottom hem.',
    care: 'Gentle hand wash. Line dry in shade.',
    stock: 16,
    badge: 'Bestseller',
    description: 'Generous, breezy volume that falls gracefully around the body without hugging, tailored for sublime comfort.',
    featured: false,
    createdAt: '2026-09-05'
  },
  {
    id: 'dury-23',
    sku: 'DRY-FS-023',
    name: 'Fariha Mirror-Work Kalidar Suit',
    subtitle: 'Hand-set real glass mirrors with cotton mulmul dupatta',
    price: 39500,
    category: 'festive',
    categoryLabel: 'Festive Collection',
    collection: 'Solstice Silk',
    images: [
      '/images/products/festive-kalidar.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'Custom Fit'],
    colors: [
      { name: 'Heritage Ivory', hex: '#F5F0E8' },
      { name: 'Botanical Forest', hex: '#263D32' }
    ],
    fabric: 'Pure Georgette with fine silk mulmul lining',
    craftsmanship: 'Traditional shisha mirrorwork enclosed with hand-twisted silk thread cages.',
    care: 'Dry clean only.',
    stock: 4,
    badge: 'Limited Edition',
    description: 'Intricately captured light. Authentic handcrafted mirrors are individually secured by master craftswomen.',
    featured: false,
    createdAt: '2026-09-29'
  },
  {
    id: 'dury-24',
    sku: 'DRY-EV-024',
    name: 'Noorain Mandarin Collar Kurta',
    subtitle: 'Classic tailored silhouette with stitch-down collar',
    price: 8900,
    category: 'everyday',
    categoryLabel: 'Everyday Essentials',
    collection: 'Atelier Lawn',
    images: [
      '/images/products/everyday-cotton.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Ink Charcoal', hex: '#242321' },
      { name: 'Natural Sand', hex: '#E7DED1' }
    ],
    fabric: '100% Breathable Combed Cotton',
    craftsmanship: 'Tailored shoulder yoke and discrete side slit pockets.',
    care: 'Machine wash 40°C. Easy iron.',
    stock: 30,
    badge: 'Bestseller',
    description: 'An understated wardrobe cornerstone. Clean lines, immaculate stitching, and a comfortable regular fit.',
    featured: false,
    createdAt: '2026-08-15'
  },
  {
    id: 'dury-25',
    sku: 'DRY-SH-025',
    name: 'Reem Velvet Bordered Silk Shawl',
    subtitle: 'Heavy organza body with rich velvet border applique',
    price: 24000,
    category: 'shawls',
    categoryLabel: 'Artisanal Shawls',
    collection: 'Heritage Autumn',
    images: [
      '/images/products/pashmina-shawl.jpg',
      '/images/products/festive-kalidar.jpg'
    ],
    sizes: ['One Size (110 x 220 cm)'],
    colors: [
      { name: 'Botanical Forest', hex: '#263D32' },
      { name: 'Ink Charcoal', hex: '#242321' }
    ],
    fabric: 'Silk Organza body with Micro-Velvet embroidered borders',
    craftsmanship: 'Hand-appliquéd border with antique zari thread motifs.',
    care: 'Dry clean only.',
    stock: 6,
    badge: 'Limited Edition',
    description: 'A striking interplay between the transparency of silk organza and the regal weight of velvet borders.',
    featured: false,
    createdAt: '2026-09-17'
  },
  {
    id: 'dury-26',
    sku: 'DRY-LP-026',
    name: 'Tasneem Cutwork Embroidered Kurta',
    subtitle: 'Lattice cutwork on collar and cuffs with organza inserts',
    price: 21000,
    category: 'pret',
    categoryLabel: 'Luxury Pret',
    collection: 'Atelier Lawn',
    images: [
      '/images/products/hero-raw-silk.jpg',
      '/images/products/everyday-cotton.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Eucalyptus Sage', hex: '#A3AD98' },
      { name: 'Heritage Ivory', hex: '#F5F0E8' }
    ],
    fabric: 'Mercerized Egyptian Cotton Lawn',
    craftsmanship: 'Artisan hand-cut embroidery lattice (jaali work) on sleeve cuffs and front placket.',
    care: 'Hand wash cold or dry clean.',
    stock: 10,
    badge: 'New Arrival',
    description: 'Geometric delicacy. Hand-carved cutwork allows soft air passage while framing a refined silhouette.',
    featured: false,
    createdAt: '2026-10-06'
  },
  {
    id: 'dury-27',
    sku: 'DRY-MD-027',
    name: 'Ruqayya Pleated Modest Tunic & Culotte',
    subtitle: 'Longline tunic with wide-leg cropped culottes',
    price: 22500,
    category: 'modest',
    categoryLabel: 'Modest & Kaftans',
    collection: 'Nomad Linen',
    images: [
      '/images/products/modest-kaftan.jpg',
      '/images/products/everyday-cotton.jpg'
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Natural Sand', hex: '#E7DED1' },
      { name: 'Botanical Forest', hex: '#263D32' }
    ],
    fabric: 'Fine Drape Rayon-Linen blend',
    craftsmanship: 'Continuous inverted box pleats along back and elasticated back waistband for comfort.',
    care: 'Hand wash cold. Line dry in shade.',
    stock: 14,
    badge: 'Bestseller',
    description: 'Modern modest wear reimagined with clean Japanese lines and generous movement.',
    featured: false,
    createdAt: '2026-09-04'
  },
  {
    id: 'dury-28',
    sku: 'DRY-FS-028',
    name: 'Anum Banarasi Jacquard Peshwas',
    subtitle: 'Woven metallic gold bootis on pure silk base',
    price: 44000,
    category: 'festive',
    categoryLabel: 'Festive Collection',
    collection: 'Solstice Silk',
    images: [
      '/images/products/festive-kalidar.jpg',
      '/images/products/pashmina-shawl.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'Custom Fit'],
    colors: [
      { name: 'Antique Champagne', hex: '#B49A70' },
      { name: 'Botanical Forest', hex: '#263D32' }
    ],
    fabric: 'Pure Silk Banarasi Jacquard with cotton silk inner lining',
    craftsmanship: 'Traditional kadwa weaving technique where each metallic motif is individually locked by hand.',
    care: 'Specialist dry clean only. Wrap in dark muslin.',
    stock: 3,
    badge: 'Limited Edition',
    description: 'An artisanal crowning piece. Kadwa motifs woven directly into pure silk yield an unmatched heirloom aura.',
    featured: false,
    createdAt: '2026-09-24'
  },
  {
    id: 'dury-29',
    sku: 'DRY-EV-029',
    name: 'Kinza Slit-Hem Linen Pants Set',
    subtitle: 'Minimalist tunic with cropped ankle slit trousers',
    price: 13800,
    category: 'everyday',
    categoryLabel: 'Everyday Essentials',
    collection: 'Nomad Linen',
    images: [
      '/images/products/everyday-cotton.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Heritage Ivory', hex: '#F5F0E8' },
      { name: 'Eucalyptus Sage', hex: '#A3AD98' }
    ],
    fabric: '100% Washed Slub Linen',
    craftsmanship: 'Single needle topstitching and shell-button sleeve tabs for roll-up versatility.',
    care: 'Machine wash delicate cold. Hang dry.',
    stock: 19,
    badge: 'Bestseller',
    description: 'The definitive daily luxury uniform. Lightweight and effortless for warm city afternoons.',
    featured: false,
    createdAt: '2026-08-28'
  },
  {
    id: 'dury-30',
    sku: 'DRY-SH-030',
    name: 'Sahar Organza Wrap with Marori Finish',
    subtitle: 'Featherlight evening wrap with hand-corded borders',
    price: 14800,
    category: 'shawls',
    categoryLabel: 'Artisanal Shawls',
    collection: 'Heritage Autumn',
    images: [
      '/images/products/pashmina-shawl.jpg',
      '/images/products/hero-raw-silk.jpg'
    ],
    sizes: ['One Size (90 x 225 cm)'],
    colors: [
      { name: 'Heritage Ivory', hex: '#F5F0E8' },
      { name: 'Antique Champagne', hex: '#B49A70' }
    ],
    fabric: '100% Pure Silk Organza',
    craftsmanship: 'Traditional marori cordwork couched along all four borders with subtle scalloped corners.',
    care: 'Dry clean only.',
    stock: 8,
    badge: 'New Arrival',
    description: 'Refined restraint. A translucent veil of pure silk organza framed by meticulous metallic cord-work.',
    featured: false,
    createdAt: '2026-10-09'
  }
];
