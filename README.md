# DURY — Handmade Clothing Brand & Boutique POS

> **"Handcrafted with intention."**  
> *"Timeless Pieces for Every Chapter."*

DURY is a quiet-luxury, artisanal fashion label celebrating traditional Pakistani needlecraft, slow natural fabrics (raw silk, combed Swiss lawn, Belgian flax linen, and pure Pashmina wool), and modern modest silhouettes.

This repository contains the complete responsive storefront, the curated **30 Ladies Clothes Collection**, an interactive **Admin Clothing & Inventory Manager**, and an in-store **Boutique POS (Point of Sale)** system.

---

## Live storefront

[DURY](https://www.dury.store/) · [Admin](https://www.dury.store/admin/) · [POS](https://www.dury.store/pos/)

Vercel serves the custom domain with the same demo catalog as GitHub Pages. Use sample details for test orders. See the [release guide](RELEASE.md) to check each deployment.

## GitHub Pages demo

[Open DURY](https://zaid8888.github.io/Dury/) · [Admin](https://zaid8888.github.io/Dury/admin/) · [POS](https://zaid8888.github.io/Dury/pos/) · [Workflow runs](https://github.com/zaid8888/Dury/actions/workflows/pages.yml)

Use sample customer details. Prices, availability and reservations come from the hosted demo catalog. Payments, courier entries and refunds are simulated or manually recorded. Campaigns are drafts. See [test coverage](TESTING.md) and [deployment instructions](RELEASE.md).

## Storefront, analytics and release

- Open `/admin/content` to edit the announcement, homepage, category and collection presentation, navigation labels, journal, policies and search metadata. Save drafts before publishing. Category links follow the published catalog. Use `/product/{id}`, `/category/{id}` and `/collection/{name}` for direct links.
- At `/admin/analytics` compare delivered merchandise with the preceding period in Pakistan time. Returns update the original period. Matched profit excludes unmatched batch costs and ambiguous returns or exchanges. The 30-day forecast uses a constant daily sales rate. The supplier view groups purchase orders by placement date.
- At `/admin/settings` the owner can pause online orders, change the pending order cap and set up an authenticator. Each staff member can also enroll through Account security. See [release and recovery instructions](RELEASE.md) for the demo build, smoke test, hosting and backup steps.

## Phase 8 · Customers, loyalty and marketing

Open `/admin/marketing` as owner or manager to review member segments, prepare drafts and moderate verified reviews with publish permission. Owners can create or disable checkout coupons and issue gift cards. Copy gift codes immediately. Only a digest is stored. Each code converts once into in-store credit through a verified customer account.

Signed-in online purchases earn one point per full Rs. 100 of delivered merchandise per order after discounts and excluding shipping. Each point converts to Rs. 1 of in-store credit. Silver starts at Rs. 15,000 net spend and Gold at Rs. 50,000. These tiers are labels. Enter a friend's referral code before the first online order to earn 25 points each on the first qualifying delivery. Refunds reverse earnings. Already spent points are offset against future earnings. Existing orders and guest purchases are excluded.

One coupon per web order applies to merchandise. Standard shipping eligibility uses the pre-discount subtotal. Pending orders count toward the usage limit until cancelled or expired. Customers can review delivered items from their account. New and edited reviews require moderation.

Storefront newsletter requests need confirmation under Account → Rewards. Subscribers can opt out there. Draft audiences include verified opt-ins only. New means no qualifying purchases, Repeat means at least two. Abandoned means a saved nonempty bag unchanged for 24 hours with no later web order. Campaigns and reminders are drafts only. No delivery provider is connected.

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
- **Honest Newsletter Form**: Requests are recorded in Supabase. Confirm newsletter consent in the verified account.
- **Botanical Forest Footer**: Brand ethos, direct category navigation, and client care links.

### 2. Published catalog
- The original 30 draft garments span pret, festive kalidars, modest gowns, linen co-ords, and pashmina shawls.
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
  - Order confirmation screen with unique Order Reference ID (e.g., `DRY-ORD-892144`) and a stock reservation until shipment or cancellation.

### 5. Clothing & Inventory Manager (Admin Panel)

Open /admin directly or sign in, open Account and select **Manage inventory**. Use /pos for the register. The storefront header stays the same for all signed-in accounts. Admin sections have individual URLs such as /admin/inventory and /admin/orders. Configure production hosting to serve index.html for application paths so bookmarks and refreshes work. The overview includes archived stock in on-hand totals and retail value. Low-stock and sold-out alerts count non-archived products.

1. Open **Inventory** and expand a product’s variant count to review current quantities.
2. Select **Count → Assign existing units** to distribute the product’s existing units by color and size. Enter the desired quantities, add a reason and save. Reducing assigned quantities returns units to the unallocated balance.
3. Use **Correct stock count** for stock receipts, losses or corrections. Check the new total before saving. Each entry is a final quantity, not a change amount.
4. Review the changes in **History**. The CSV export uses the current search and filters. Refresh to see other staff members’ updates.


- Owners and managers can create, edit, archive and restore Supabase drafts. Owners, managers and inventory staff can assign units by size and color, correct physical counts and review movement history.
- **Comprehensive Garment Form Modal**:
  - Garment Title, SKU, Category, Collection.
  - Price (PKR), Compare Price, Stock Units.
  - Available Sizes checkboxes (XS, S, M, L, XL, Custom Fit).
  - Color swatches with live color picker and custom name.
  - Primary & Secondary image URLs with built-in curated quiet-luxury image presets.
  - Fabric, Craftsmanship, Care instructions, and Description.
- **KPI Summary Cards**: Total active garments, catalog valuation (in PKR), low-stock alerts (≤ 5 units), and sold-out items.
- In Products, use Publish for a garment with assigned units. Unpublish before editing details. The storefront and POS share the published catalog.

Products can be sorted and paged in the admin list. Duplicate opens an unsaved copy with shared image URLs, a new suggested SKU, zero stock and no publication. Update the SKU if needed before saving.

### Team and alerts

Use /admin/team as an owner. Reserve access for a verified email and copy the invitation. Share a reachable site address with the employee. A localhost link works only on the device running the app. Invitations expire after seven days. If an invitation expires, cancel it before reserving the address again.

Managers can access the catalog, customer records, sales and register. Inventory staff can access stock. Cashiers can sell and manage their own register receipts. Use a role template to copy a base role and restrictions into an assignment. Removing the template leaves existing assignments unchanged. Only owners can manage staff. Deactivate before removing a staff membership. Customer records are preserved.

Staff sessions record first access and last activity. Revoke blocks staff functions for that session. The employee may sign in again unless deactivated. Staff activity shows the latest 200 recorded events. Refresh /admin/alerts for low stock, unallocated items, fulfillment and return requests. Alerts are calculated on load and refresh.

### Locations, batches and stock controls

Open /admin/locations to select a warehouse, the main boutique or damaged quarantine. Only the main boutique supplies checkout and POS. Assign unallocated garments to a size and color in Inventory before transferring. A transfer moves free units immediately, retaining batch cost and receipt date. Choose a batch or use oldest first. A manager can move repaired stock out of quarantine.

Select a variant to set minimum and target quantities. Alerts show reorder suggestions when free units reach the minimum. Review the quantities before purchasing. Dead stock candidates have aging batches and no recent retained sales for the variant. Opening dates use the earliest recorded positive movement, so they are estimates. Known stock cost excludes units without a cost. Managers can set a missing cost once for a whole batch across locations.

Physical counts that differ from the ledger need approval from another manager or owner under Reviews. Reject and repeat a stale count. A matching count records the check immediately. Owners can still correct main boutique inventory directly. Quarantine keeps damaged stock separate from sellable units. A damaged customer return already excluded from inventory should not be deducted again.

### Online orders and tracking

Owners set shipping rates under /admin/orders. A city overrides its country default. Pakistan starts at Rs. 250 standard or Rs. 450 express. Standard delivery in Pakistan is free from Rs. 20,000. Other destinations require an explicit rate. Checkout recalculates prices and delivery in the database.

Guests should save their reference and private code on the confirmation screen. Use both at /track. Customers who signed in before ordering can use Account instead. Tracking shows order progress and the manually entered courier number. It does not query courier systems.

Unpaid web orders still pending after 24 hours are cancelled by the scheduled release job, which runs every five minutes in batches of 100. Paid or confirmed orders are excluded. In Orders, confirm and pack the order, verify a bank transfer before shipping, enter the courier and waybill, then mark delivery. Reconcile COD after delivery. Use the payment filters to find outstanding refunds. Payment verification, settlement and refund entries are manual demo records. No funds move.

Print shipping labels from the order. The email and WhatsApp buttons copy drafts only. Check the tracking URL before sharing since localhost links only work on the same device.

### Suppliers and purchasing

Owners and managers can create supplier records under /admin/suppliers, including contact details and payment terms. Open /admin/purchases to order variants at a unit cost in whole PKR. Purchase orders can include up to 100 distinct variants. Creating an order does not change inventory. Cancel before attaching an invoice or receiving goods.

Receive each delivery against the relevant size and color at the main boutique. Received units for published variants can sell immediately. Supplier returns reduce available units and cannot consume stock reserved for customers. Stock-count restrictions also block receiving and supplier returns.

Attach one invoice number, issue date and due date per order. The payable amount is the cost of received goods less returns and payments. Before invoicing, goods received are shown separately from payables. A return after payment can create a credit. Record the supplier refund against that order. These entries do not transfer money. Staff restricted from adjusting balances cannot post payments or refunds. Review the transaction history before retrying an interrupted submission.

### Studio, accounts and reporting

Owners and managers can edit draft variants in Studio. Generate SKUs, save, then select the garment again to print Code 128 labels. Set a price or photo per variant. A blank price uses the garment price. Excel import accepts up to 500 rows with the displayed headers and one size and color per new draft. Assign stock before publishing.

Signed-in customers can store addresses and measurements, request returns on their own delivered web purchases, and see manual points and credit adjustments. The bag and wishlist load on sign-in and save after edits. Concurrent sessions can overwrite each other's changes. Reports use the first recorded stock increase for age, so replenishment does not reset the age. Choose Print / Save PDF to export from the browser.

### 6. Boutique Point of Sale (POS) Terminal

Press Enter after typing an exact SKU to add the selected variant. Confirm the size and color for products with multiple options. Find by phone looks up an exact digit match. Held tickets persist in this browser for the same staff account. They do not reserve inventory. Resume them with an empty ticket and recheck the amount before taking payment.

Open a shift before billing. Record cash added to or removed from the drawer and drawer expenses under Cash drawer entry. Expected cash includes the opening float, cash collected, and those movements. Settle exchange differences and non-credit refunds separately. Owners and managers can review shift variances and enter expenses paid outside the drawer under /admin/finance. Record each expense only once.

For offline reload use a production build on localhost or HTTPS. Run npm run build and npm run preview, sign in at /pos and wait for Offline reload ready. Stay in the same tab and staff session. Cached availability is provisional. Completed offline bills remain in browser storage and retry on reconnection and every 30 seconds while POS is open. The server rechecks prices, stock and staff permissions. Review rejected bills before closing a shift. Pending bills may contain customer details. Clearing browser data loses unsynced work. Local storage and sign-ins are separate across ports.

Store credit requires an online register. Customers generate a one-use code for the exact bill total from Account. It expires after five minutes. A new code replaces the previous one. Reducing the order balance restores the corresponding redeemed credit. Other payment methods remain demo records.

Owners can set the cashier discount ceiling, fixed POS tax or manual selection, receipt heading and footer, and 58 or 80 mm paper width in Finance. Match the printer driver to the receipt size. A keyboard-style scanner should send the variant SKU followed by Enter with the search input focused.

Finance reports use Pakistan dates. Profit and cash flow are estimates based on original order dates, current refunds, known batch costs and payment records. Profit displays as incomplete if costs are missing. These reports do not reconcile to bank statements.

Returns can restore a sellable unit or record a damaged unit without restocking. Credits are records only. Search returns by reason or filter by activity. Reports group delivered net sales by original order date in Pakistan time and payment method. Split is a separate method. Customer summaries include delivered net, returned units, cancellations and previous orders.

- **Cashier Interface**: Designed for retail boutique showrooms with a live digital clock, shift register counter, and cashier identification.
- **Fast Product Finder**: Instant search by SKU, title, or category, accompanied by quick category filter pills.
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
  - **Split Payment**: Enter the cash amount. The remaining card amount appears on the original receipt.
- **Luxury Boutique Thermal Receipt**:
  - Displays DURY logo, boutique address, receipt invoice number, cashier, customer details, itemized breakdown, tax/discount, cash received, and change given.
  - Dedicated **Print Receipt** trigger (`window.print()` formatted for 80mm thermal paper) and **Download Plain Text Receipt**.
- **POS Shift & Sales History**: Full log of past sales with one-click receipt reprinting and sales analytics.

---

## 🚀 How to Run the Project

### Prerequisites
- Node.js 24 or newer
- Copy `.env.example` to `.env.local` and configure the public Supabase URL, publishable key and Cloudinary cloud name. See [database setup](supabase/README.md).
- npm (tested on v11.16.0)

### Development Server
```bash
# Install locked dependencies
npm ci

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
3. Before live sales, reconcile demo stock, add guest checkout abuse controls and monitor reservation expiry.
4. **Photography Assets**:
   - Replace placeholder Unsplash image URLs with original high-resolution atelier campaign photography as new seasonal collections are completed.
