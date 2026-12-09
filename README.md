# DURY — Handmade Clothing Brand & Boutique POS

> **"Handcrafted with intention."**  
> *"Timeless Pieces for Every Chapter."*

DURY is a quiet-luxury, artisanal fashion label celebrating traditional Pakistani needlecraft, slow natural fabrics (raw silk, combed Swiss lawn, Belgian flax linen, and pure Pashmina wool), and modern modest silhouettes.

This repository contains the complete responsive storefront, the curated **30 Ladies Clothes Collection**, an interactive **Admin Clothing & Inventory Manager**, and an in-store **Boutique POS (Point of Sale)** system.

---

## 🌿 Brand Palette & Design Tokens

Following the official **DURY Codex Specification**:

| Token Name | Hex Code | Purpose | Proportions |
| :--- | :--- | :--- | :--- |
| **Heritage Ivory** | `#F5F0E8` | Main site background, spacious editorial canvases | ~55% |
| **Botanical Forest** | `#263D32` | Signature actions, key headings, footer, selected states | ~15% |
| **Natural Sand** | `#E7DED1` | Product card surfaces, dividers, accent chips | ~15% |
| **Ink Charcoal** | `#242321` | High-contrast readable body text, prices, icons | ~10% |
| **Antique Champagne** | `#B49A70` | Fine rules, delicate highlights, special badges | ~5% |
| **Eucalyptus Sage** | `#A3AD98` | Muted supporting accents, subtle badges | Supporting |

- **Headings & Editorial**: Cormorant Garamond (Google Fonts)
- **Interface & Text**: DM Sans (Google Fonts)
- **Brand Logo**: Supplied authentic DURY logo preserved at `public/images/dury-logo.jpeg`

---

## ✨ Features Implemented

### 1. Storefront & Editorial Homepage
- **Quiet-Luxury Announcement Bar**: Configurable messaging with live currency toggle between **PKR (Rs.)** and **USD ($)**.
- **Brand Header**: Authentic DURY logo, desktop and mobile responsive navigation, search modal trigger, wishlist counter, and shopping bag drawer.
- **Hero Section**: Editorial photography with the headline *"Timeless Pieces for Every Chapter"* and clear call-to-actions.
- **Artisanal Hallmarks**: Handcrafted details, pure natural fibres, considered finishing, and made to be treasured.
- **Collection Category Tiles**: 5 visual category tiles linking directly to filtered views:
  - Luxury Pret (Raw Silk & Swiss Lawn)
  - Festive Occasions (Velvet Angrakhas, Organza Kalidars & Zari)
  - Modest & Kaftans (European Flax Linen & Architectural Abayas)
  - Everyday Essentials (Hand-loomed Khaddar & Relaxed Co-ords)
  - Artisanal Shawls & Dupattas (Merino Sozni & Hand-block Chiffon)
- **Featured Curated Outfits**: Curated 3:4 portrait cards with hover quick-view and color dots.
- **Artisan Narrative & Journal**: Essays on slow fashion, fabric selection, and styling across occasions with interactive full-read modals.
- **Honest Newsletter Form**: Client-side validated subscription form with clear demo state feedback.
- **Botanical Forest Footer**: Brand ethos, direct category navigation, and client care links.

### 2. The 30 Ladies Clothes Catalog (`/shop`)
- **30 Distinct Outfits**: Spanning pret, festive kalidars, modest gowns, linen co-ords, and pashmina shawls.
- **Interactive Filtering**: Filter by category, available sizes (XS, S, M, L, XL, Custom Fit), or search by fabric, name, or SKU.
- **Sorting Options**: Curated / Featured, Price: Low to High, Price: High to Low, and Newest.
- **Active Results Counter**: Real-time counter of available pieces with 1-click filter reset.

### 3. Comprehensive Product Detail Modal
- **3:4 Portrait Image Gallery**: High-resolution gallery with thumbnail switcher.
- **Full Garment Specifications**: Fabric composition, craftsmanship notes, and care instructions.
- **Dynamic Variant Pickers**: Real-time color swatches and size selector.
- **Bespoke Size Guide (Inches & CM)**: Detailed measurement chart for bust, waist, hips, kurta length, shoulder, and trouser length.
- **Quantity Selector & Add to Bag**: Validates variant selection and inventory availability.
- **Complementary Recommendations**: Related artisanal pieces within the same category.

### 4. Shopping Bag Drawer & Checkout Handoff
- **Slide-out Cart Drawer**: Displays selected sizes, colors, line subtotals, and quantity modifiers.
- **Delivery Transparency**: Clearly states domestic Pakistan courier rates and complimentary shipping thresholds.
- **Bespoke Checkout**:
  - Customer contact and delivery address across Pakistani cities or international locations.
  - Shipping tier selection (Standard vs. Express Priority).
  - Payment options: **Cash on Delivery (COD)**, **Raast / Direct Bank Transfer**, and a designated safe demo card gateway.
  - Tailoring notes for custom fit instructions.
  - Order confirmation screen with unique Order Reference ID (e.g., `DRY-ORD-892144`) and automatic stock deduction.

### 5. Clothing & Inventory Manager (Admin Panel)
- **Full CRUD Management**: Add new garments, edit existing clothes, delete garments, and adjust stock counts.
- **Comprehensive Garment Form Modal**:
  - Garment Title, SKU, Category, Collection.
  - Price (PKR), Compare Price, Stock Units.
  - Available Sizes checkboxes (XS, S, M, L, XL, Custom Fit).
  - Color swatches with live color picker and custom name.
  - Primary & Secondary image URLs with built-in curated quiet-luxury image presets.
  - Fabric, Craftsmanship, Care instructions, and Description.
- **KPI Summary Cards**: Total active garments, catalog valuation (in PKR), low-stock alerts (≤ 5 units), and sold-out items.
- **Restore Default Catalog**: 1-click reset to restore the original 30 curated pieces anytime.
- **Instant Synchronization**: Updates saved to `localStorage` immediately propagate across the storefront and POS terminal.

### 6. Boutique Point of Sale (POS) Terminal
- **Cashier Interface**: Designed for retail boutique showrooms with a live digital clock, shift register counter, and cashier identification.
- **Fast Product Finder**: Instant search by SKU, title, or barcode, accompanied by quick category filter pills.
- **Quick Variant Billing**: Select size and color directly on the card and add to the active ticket with 1 click.
- **Active Register Ticket**:
  - Customer name and mobile number input.
  - Real-time line item quantity adjustments and item deletion.
  - Configurable customer discount percentage (0%, 5%, 10%, 15%).
  - Configurable sales tax (0%, 5%, 16% GST).
- **Payment Processing**:
  - **Cash Tendered**: Preset note shortcuts (Rs. 1,000, 5,000, 10,000, 20,000, 50,000), exact total button, and automatic **Change to Return** calculation.
  - **Card Terminal**: Debit/Credit POS machine authorization demo.
  - **Raast / Bank Transfer**: Instant reference.
  - **Split Payment**: Cash + Card split.
- **Luxury Boutique Thermal Receipt**:
  - Displays DURY logo, boutique address, receipt invoice number, cashier, customer details, itemized breakdown, tax/discount, cash received, and change given.
  - Dedicated **Print Receipt** trigger (`window.print()` formatted for 80mm thermal paper) and **Download Plain Text Receipt**.
- **POS Shift & Sales History**: Full log of past sales with one-click receipt reprinting and sales analytics.

---

## 🚀 How to Run the Project

### Prerequisites
- Node.js (v18 or higher; tested on v24.18.0)
- npm (tested on v11.16.0)

### Development Server
```bash
# Install dependencies
npm install

# Start local dev server (default: http://localhost:5173/)
npm run dev
```

### Production Build & Linting
```bash
# Run TypeScript compilation and Vite build
npm run build

# Run Oxlint code analysis
npm run lint

# Preview production build locally
npm run preview
```

---

## 📦 What Remains Before Live Launch

1. **Merchant Payment Gateway Credentials**:
   - Currently, payments operate with honest demonstration handoffs for Credit/Debit cards, while supporting Cash on Delivery (COD) and Raast transfer instructions.
   - For live card processing, connect credentials to a certified payment provider (such as Safepay, PayFast, or Stripe for international orders) on a secure backend server.
2. **Custom Domain & SSL**:
   - Point your DNS records (e.g., `dury.pk` or `duryclothing.com`) to your hosting environment (Vercel, Netlify, Cloudflare Pages, or AWS).
3. **Backend Database Synchronization (Optional)**:
   - For multi-device in-store synchronization across multiple registers, connect a cloud database (such as Supabase or Firebase) using the modular data access layer defined in `src/lib/storage.ts`.
4. **Photography Assets**:
   - Replace placeholder Unsplash image URLs with original high-resolution atelier campaign photography as new seasonal collections are completed.
