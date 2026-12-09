# DURY --- Handmade Clothing Brand Website

## Complete Brand, Design System, UX, and Codex Implementation Brief

**Purpose:** Give this document to OpenAI Codex as the primary
specification for designing and implementing the DURY clothing-brand
website.

**Brand:** DURY\
**Business:** Handmade clothing with a mix of traditional, contemporary,
modest, and everyday styles\
**Brand personality:** Quiet luxury, timeless, natural, refined,
artisanal\
**Audience:** Pakistan and international customers\
**Brand line:** "Handcrafted with intention."\
**Suggested hero line:** "Timeless Pieces for Every Chapter."

------------------------------------------------------------------------

# 1. Instructions to Codex

Act as a senior product designer and experienced full-stack developer.
Build a polished, production-minded e-commerce website for **DURY**, a
premium handmade clothing brand.

## First steps

1.  Inspect the existing repository, framework, package manager, and
    conventions before changing anything.
2.  Reuse the existing stack and working components if a project already
    exists. Do not replace the framework or rebuild unrelated parts
    without a clear reason.
3.  If the repository is empty, choose a modern, maintainable stack
    suitable for an e-commerce storefront and explain the choice in the
    final summary.
4.  Locate the supplied DURY logo. If it is available outside the
    project, copy it into the project assets, preferably
    `public/images/dury-logo.jpeg` (or the framework's equivalent).
    Preserve the original artwork and aspect ratio. Do not redraw,
    distort, recolor, or replace the logo.
5.  Implement the website, not merely a static design mockup.
    Navigation, product filters, variants, cart interactions, mobile
    menu, and forms should work to the extent supported by the
    repository.
6.  Do not invent live payment, shipping, inventory, customer-review, or
    account integrations. If credentials/services are not configured,
    create clearly separated integration points and a safe demo
    experience; document what is needed to enable production use.
7.  Before finishing, run available linting, type checks, tests, and
    build commands. Fix issues introduced by the implementation.
8.  In the final response, summarize what was built, list key files,
    state the commands run and their results, and clearly identify any
    unfinished integration or setup.

## Quality bar

The result should look like a considered boutique fashion label, not a
generic template. Prioritize strong photography, restrained color,
generous whitespace, excellent typography, thoughtful product cards,
clear shopping paths, and a responsive mobile experience. Avoid visual
clutter, excessive animations, giant rounded cards, loud gradients, and
overuse of gold.

------------------------------------------------------------------------

# 2. Brand strategy and art direction

DURY's supplied logo features a dark serif letter **D** with botanical
branches and a refined wordmark. The website should complement its
organic, elegant, crafted character.

### Brand attributes

-   Quiet luxury rather than flashy luxury.
-   Natural, warm, and tactile.
-   Artisanal and human.
-   Timeless, with a balance of heritage and modernity.
-   Premium but welcoming.
-   Suitable for a mixed clothing collection rather than only one
    garment category.

### Visual principles

-   Use warm ivory as the main canvas.
-   Use deep forest green for signature actions and selected sections.
-   Use charcoal for readable text and icons.
-   Use sage and sand for subtle supporting surfaces.
-   Use champagne gold sparingly.
-   Use editorial photography and genuine garment details as the main
    visual interest.
-   Keep layouts calm and spacious, with strong alignment and consistent
    spacing.
-   Let the actual products provide color; the UI should not compete
    with clothing.
-   Use fine rules and restrained borders rather than heavy shadows.
-   Do not add botanical illustrations everywhere. The logo already
    provides a botanical motif; use any additional plant detail
    sparingly.

### Brand voice

Use concise, warm, confident language. Avoid exaggerated claims such as
"the world's best," "100% sustainable," "ethical," or "artisan-made"
unless the business can substantiate them.

Suggested copy: - "Handcrafted with intention." - "Timeless Pieces for
Every Chapter." - "Made slowly. Worn thoughtfully." - "Rooted in
tradition. Designed for today." - "Discover the art of handmade." -
"Thoughtfully made, with details worth noticing."

Treat these as proposed copy, not verified claims about manufacturing
practices. Adjust wording to match the actual business.

------------------------------------------------------------------------

# 3. Color system

Use these exact HEX values consistently through CSS variables, design
tokens, or the existing design-system mechanism.

  -----------------------------------------------------------------------
  Token                   HEX                     Purpose
  ----------------------- ----------------------- -----------------------
  Heritage Ivory          `#F5F0E8`               Main site background,
                                                  spacious sections

  Botanical Forest        `#263D32`               Primary buttons, key
                                                  headings, footer,
                                                  selected states

  Ink Charcoal            `#242321`               Body text, logo where
                                                  appropriate, icons,
                                                  prices

  Eucalyptus Sage         `#A3AD98`               Muted accents,
                                                  secondary sections,
                                                  subtle labels

  Antique Champagne       `#B49A70`               Fine rules, limited
                                                  highlights, special
                                                  details

  Natural Sand            `#E7DED1`               Product surfaces, card
                                                  backgrounds, dividers

  White                   `#FFFFFF`               Selected content
                                                  surfaces and contrast
                                                  where useful

  Muted Text              `#736A5E`               Secondary copy, helper
                                                  text, metadata (check
                                                  contrast)
  -----------------------------------------------------------------------

### Suggested starting proportions

-   55% Heritage Ivory
-   15% Natural Sand
-   15% Botanical Forest
-   10% Ink Charcoal
-   5% Antique Champagne

These are visual guidance, not rigid requirements. Product photography
will add natural color.

### Color usage rules

-   Main page background: `#F5F0E8`.
-   Primary body text: `#242321`.
-   Main headings: usually `#263D32`.
-   Primary CTA: forest background with white or ivory text.
-   Secondary CTA: ivory/transparent background with forest border and
    text.
-   Footer: forest background with ivory text.
-   Product card surfaces: ivory or sand.
-   Champagne is an accent, never a large page background or the default
    button color.
-   Sage is for muted supporting areas, not small text unless contrast
    is verified.
-   Never use pale text on a pale background.
-   Check all text and interactive states for WCAG AA contrast where
    applicable. If a proposed color pairing fails, adjust the
    foreground/background pairing without changing the core brand
    palette unnecessarily.
-   Provide visible focus outlines and clear hover/active/disabled
    states.

### Suggested CSS tokens

``` css
:root {
  --color-ivory: #F5F0E8;
  --color-forest: #263D32;
  --color-charcoal: #242321;
  --color-sage: #A3AD98;
  --color-champagne: #B49A70;
  --color-sand: #E7DED1;
  --color-white: #FFFFFF;
  --color-muted-text: #736A5E;

  --font-heading: "Cormorant Garamond", Georgia, serif;
  --font-body: "DM Sans", Arial, sans-serif;

  --content-width: 1440px;
  --page-gutter: clamp(20px, 5vw, 80px);
  --section-space: clamp(56px, 8vw, 104px);
  --card-radius: 4px;
  --button-radius: 4px;
  --transition-fast: 180ms ease;
}
```

------------------------------------------------------------------------

# 4. Typography

### Headings and editorial text

**Cormorant Garamond** --- elegant, editorial, refined serif.

Use for: - Homepage hero heading - Section headings - Editorial story
titles - Collection titles - Select product headings where appropriate

Suggested weights: 400--500. Use italics selectively, not everywhere.

### Body and interface

**DM Sans** --- clean, legible sans-serif.

Use for: - Navigation - Product descriptions - Prices and labels - Forms
and checkout - Buttons - Size selectors and filter controls

Suggested weights: 400--600.

### Type scale starting points

-   Desktop hero: 56--68 px; responsive down to approximately 38--46 px
    on mobile.
-   Section headings: 34--42 px desktop; 28--34 px mobile.
-   Product name: 15--18 px.
-   Body: 14--16 px.
-   Navigation: 12--14 px.
-   Small labels: 10--12 px with modest letter spacing.

Load fonts reliably (for example, a trusted font provider or self-hosted
font files with suitable licensing). Include sensible fallback fonts and
avoid layout shifts while fonts load.

------------------------------------------------------------------------

# 5. Logo and brand assets

-   Use the supplied DURY logo as the official brand mark.
-   Preserve its proportions and legibility.
-   Prefer the full logo in the footer and on suitable brand/story
    pages.
-   In the desktop header, use a size that feels refined and does not
    overpower navigation. A compact wordmark or supplied full mark can
    be used depending on the asset's legibility.
-   For mobile, use a smaller logo with adequate clear space.
-   Do not stretch the image, add effects, change its colors, or put it
    over a busy image.
-   Use a transparent logo variant only if one is supplied or can be
    safely created from the original with approval; do not assume the
    current image has transparency.
-   Add useful alt text, e.g. `DURY handmade clothing brand logo`.
-   Set a favicon only if a suitable icon asset can be created without
    damaging the original mark.
-   Keep asset files in a clear location such as `public/images/` or the
    project's established asset folder.

------------------------------------------------------------------------

# 6. Information architecture and required pages

Build the following pages/routes where appropriate to the current stack:

1.  **Home**
2.  **Shop / All Products**
3.  **Collection pages**
4.  **Product detail page**
5.  **Our Story**
6.  **Craftsmanship / Materials** (only make factual claims the business
    can support)
7.  **Journal / Stories** (can be a well-designed initial section if no
    content system exists)
8.  **Search results**
9.  **Shopping bag / Cart**
10. **Checkout handoff or checkout integration point**
11. **Size Guide**
12. **Shipping & Delivery**
13. **Returns & Exchanges**
14. **Contact**
15. **FAQ**
16. **Privacy Policy and Terms** placeholders requiring business/legal
    review before launch
17. **404 / not-found page**

### Collection categories

Use categories that fit the actual inventory, for example: - Women -
Men - Modest Wear - Everyday Essentials - Accessories - New Arrivals -
Bestsellers

These are suggestions. Do not show empty categories as if they contain
products. If the real inventory differs, adapt the category structure.

### Global header

-   Optional announcement bar with a truthful message about shipping or
    craftsmanship.
-   Main navigation on ivory.
-   DURY logo.
-   Shop / Collections / Our Story / Journal links as relevant.
-   Search, account, and shopping bag icons if supported.
-   Mobile menu that opens and closes correctly.
-   Clear focus indicators and accessible labels for icon-only buttons.
-   Header may become sticky if this does not obstruct content or hurt
    mobile usability.

### Footer

-   DURY logo and concise brand statement.
-   Shop links and collection links.
-   Customer care: Contact, Size Guide, Shipping, Returns, FAQ.
-   Newsletter form only if a real subscription destination or safe demo
    state is implemented.
-   Social links only when actual URLs are available.
-   Country/currency controls only when they work.
-   Privacy and terms links.
-   Copyright line with the current year generated dynamically if
    practical.

------------------------------------------------------------------------

# 7. Homepage layout and content brief

Implement a visually polished homepage in this order, adapting as needed
for the existing project.

## Section 1: Announcement bar

A slim forest-green strip with ivory text. Use a real, configurable
message, such as: - "Thoughtfully made, with care." - "Explore the
latest collection."

Only advertise free shipping, shipping thresholds, or delivery promises
after the business confirms them.

## Section 2: Navigation

Ivory background, charcoal text, restrained spacing. Keep the logo
prominent but not oversized.

## Section 3: Hero

-   Large editorial fashion image with warm natural light.
-   Ensure the garment is visible and the image crop is intentional on
    mobile.
-   Use a subtle dark overlay only when required for text legibility.
-   Avoid placing text over a face or key garment detail.
-   Headline: **"Timeless Pieces for Every Chapter."**
-   Supporting copy: "Thoughtfully handcrafted garments, inspired by
    nature, culture, and you."
-   Primary CTA: **"Explore the Collection"**
-   Secondary text link, optional: **"Our Story"**
-   Make CTAs navigate to real destinations.

## Section 4: Craftsmanship promises

A restrained row of three or four small features, with simple line icons
if appropriate: - Handmade details - Thoughtfully selected fabrics -
Considered finishing - Made to be treasured

Use only claims that accurately describe DURY's actual process. Do not
assert sustainability, local sourcing, artisan employment, or ethical
certifications without evidence.

## Section 5: Shop by collection

Use 3--5 visual category tiles with consistent image treatment and
simple labels. Examples: - Women - Men - Modest Wear - Everyday
Essentials - Accessories

Only render categories that match the products available. Each tile
should link to its collection.

## Section 6: Featured products

-   Show a curated 4--8 products on desktop and a usable mobile layout.
-   Add "View All" or "Explore the Collection".
-   Product cards should use consistent image ratios.
-   Display product name, price, and optional variant swatches.
-   Add quick-add only when variant selection and stock behavior can be
    handled correctly.

## Section 7: Brand story / craft

Use a split editorial layout: - One large image of the making process,
material, or garment detail. - Heading: **"Rooted in Tradition. Designed
for Today."** - Brief brand story. - CTA: **"Discover Our Story"** - Use
authentic brand information when supplied. Otherwise, write neutral
placeholder copy that can be replaced and do not invent founder history.

## Section 8: Natural materials or design philosophy

A large image and short editorial copy on ivory or muted sand. Explain
fabric, comfort, care, or design inspiration only when supported by
actual product information.

## Section 9: Journal / editorial stories

Three story cards, for example: - "The Art of Handmade" - "Choosing the
Right Fabric" - "Styling Across Occasions"

Use as proposed topics. Do not create fake authors, dates, customer
testimonials, or factual claims. If the journal is not functional yet,
label the content appropriately and make the structure easy to connect
to a CMS later.

## Section 10: Newsletter

A small, elegant subscription form. Validate email and show
success/error feedback. If no backend/email service exists, implement a
clearly identified demo interaction or leave a documented integration
point. Never imply an address has been subscribed when it has not.

## Section 11: Footer

Forest background, ivory text, clear customer-service links, and
restrained visual hierarchy.

------------------------------------------------------------------------

# 8. Product cards

### Visual treatment

-   Portrait image ratio: 3:4.
-   Warm neutral background.
-   No heavy shadows.
-   Very subtle border if necessary.
-   Product image is the main visual focus.
-   On hover, optionally show a second image or a very subtle zoom.
-   Respect reduced-motion preferences.
-   Use consistent image dimensions to avoid layout shifts.

### Product card content

-   Product image.
-   Optional small badge: New, Bestseller, Limited, or Made to Order ---
    only when accurate.
-   Wishlist control only if its behavior is implemented.
-   Product name.
-   Price and currency.
-   Optional color swatches.
-   Optional quick-add.
-   Clear out-of-stock state.

### Example placeholder product data

These are illustrative examples only; prices and stock must not be
represented as real inventory without confirmation.

-   Ivory Embroidered Suit
-   Forest Green Kurta
-   Cotton Dress with Floral Details
-   Wool Blend Shawl

For Pakistani customers, prices may be shown in PKR if that matches the
actual business. International pricing must be configured deliberately;
do not simply relabel a PKR amount as USD, GBP, or EUR.

### Product imagery

Prefer original DURY photography. If unavailable, use tasteful, properly
licensed placeholders and keep image assets easy to replace. Do not
hotlink random images from search results in production. Avoid
inconsistent photography styles and artificial-looking stock imagery.

------------------------------------------------------------------------

# 9. Product detail page

The product page must help customers make an informed purchase.

Include: - Product title. - Correct price and currency. - Product image
gallery with thumbnails and accessible controls. - Product
description. - Fabric composition, if known. - Handmade/craft details,
if verified. - Color/variant selector. - Size selector. - Link to size
guide. - Quantity selector. - Stock or availability status. - Add to Bag
button. - Shipping and delivery information. - Returns/exchanges
information. - Care instructions. - Related products. - Reviews only if
a real review source exists.

### Variant and stock behavior

-   A customer should not be able to add a product without selecting
    required options.
-   Clearly show selected variants.
-   Disable unavailable options appropriately.
-   Validate quantities and stock if the data source supports it.
-   Do not imply real inventory or real stock levels if the store is
    running on sample data.
-   For made-to-order products, show a configurable lead-time message
    only after the business confirms the timing.

### Image gallery

Use several views when available: 1. Full garment / model view 2. Front
or back view 3. Embroidery or stitching close-up 4. Fabric texture 5.
Styling or detail image

Add meaningful alt text. Support keyboard navigation where practical.

------------------------------------------------------------------------

# 10. Cart and checkout

Implement a usable cart flow: - Add and remove items. - Change
quantity. - Preserve selected variants. - Calculate line totals and
subtotal correctly. - Show an empty-cart state. - Provide a clear
continue-shopping link. - Display currency consistently. - Do not invent
tax, shipping, discount, or final total amounts. - If shipping/tax
cannot yet be calculated, clearly state that it will be determined at
checkout. - Persist cart state across navigation and refresh using the
project's appropriate mechanism where practical. - Provide clear
feedback when an item is added.

### Payment integration

Do not fake successful payments. If no payment provider is configured: -
Build the cart and checkout handoff UI. - Isolate payment logic behind a
provider/service interface. - Document environment variables and
configuration required. - Keep secret keys on the server; never expose
them in client code. - Clearly label any mock checkout as a demo. - Do
not collect or store card details yourself.

### Pakistan and international support

-   Design for customers in Pakistan and abroad.
-   Provide a configurable country/region field where needed.
-   Support inch and centimetre measurements in the size guide.
-   Show delivery information by region when configured.
-   Payment options must depend on the selected provider and supported
    country.
-   Explain that international customers may be responsible for import
    duties/taxes if that is the business policy; confirm policy before
    publishing it.
-   Do not promise COD, worldwide shipping, free shipping, or specific
    delivery dates without confirmation.

------------------------------------------------------------------------

# 11. Search, filters, sorting, and navigation behavior

Where products are available, implement: - Search by product name and
relevant category. - Filter by category, size, color, price, and
availability where data supports it. - Sort by featured, newest, price
low-to-high, and price high-to-low. - Clear-all-filters action. -
Empty-result state with a reset option. - URL query parameters for
filters when appropriate. - Breadcrumbs on collection and product
pages. - Back-to-shopping path from cart and empty states.

Do not display filters that cannot actually filter the current product
data.

------------------------------------------------------------------------

# 12. Responsive design

Build mobile-first and test at common widths.

### Mobile

-   Compact header and accessible menu.
-   Hero image and headline stack cleanly.
-   Primary CTA is easy to tap.
-   Product grid generally uses two columns when cards remain readable;
    use one column when the design or viewport requires it.
-   Product image crops must preserve garment details.
-   Filters open in a usable drawer or panel.
-   Variant and size controls have adequate touch targets.
-   Cart and checkout remain usable on small screens.
-   Avoid horizontal overflow and tiny text.

### Tablet

-   Adjust navigation and grid density.
-   Keep readable line lengths.
-   Ensure image/text layouts do not become cramped.

### Desktop

-   Use a centered max-width content container.
-   Keep generous whitespace.
-   Product grids typically use 3--4 columns depending on page width.
-   Use a balanced hero split or image-led layout.
-   Avoid stretching text to the full viewport width.

### Motion

-   Use short, restrained transitions.
-   Avoid excessive parallax and distracting animations.
-   Respect `prefers-reduced-motion`.
-   Keep core content and controls usable if animations are disabled.

------------------------------------------------------------------------

# 13. Accessibility, usability, and trust

Implement: - Semantic HTML landmarks and heading hierarchy. -
Keyboard-accessible navigation, dialogs, filters, galleries, and
forms. - Visible focus indicators. - Accessible names for icon-only
controls. - Correct labels and helpful validation for form fields. -
Appropriate alt text for meaningful images; empty alt text for purely
decorative images. - Sufficient color contrast. - Status messages
announced appropriately to assistive technology. - No interaction
available only through hover. - Reduced-motion support. - Clear error,
empty, loading, and success states.

Trust-building content: - Accurate contact details. - Transparent
shipping and returns policy. - Clear size and fit information. - Genuine
product photos. - Authentic reviews only. - No invented awards,
certifications, testimonials, press logos, or customer counts.

------------------------------------------------------------------------

# 14. SEO and performance

Implement: - Unique page title and meta description per page. - Sensible
canonical URL handling when applicable. - Open Graph metadata. -
Semantic product and breadcrumb structured data only when the data is
accurate. - Descriptive URL slugs. - Useful image alt text. - Optimized
images and responsive image sizes. - Lazy-load below-the-fold images. -
Prioritize the main hero image appropriately. - Avoid unnecessary
JavaScript and dependencies. - Avoid layout shifts by reserving image
dimensions. - Provide a custom not-found page. - Generate sitemap and
robots directives if appropriate to the framework and deployment. - Do
not index private or unfinished checkout/account routes where that would
be inappropriate.

------------------------------------------------------------------------

# 15. Technical implementation guidance

The existing repository determines the exact stack. Inspect it first.

### Component ideas

Use the project's conventions, but keep responsibilities separated.
Possible components: - `AnnouncementBar` - `SiteHeader` - `MobileMenu` -
`SiteFooter` - `HeroSection` - `CollectionTile` - `ProductCard` -
`ProductGrid` - `ProductGallery` - `VariantSelector` - `SizeSelector` -
`QuantitySelector` - `AddToCartButton` - `CartDrawer` or `CartPage` -
`SearchDialog` - `FilterPanel` - `NewsletterForm` - `Breadcrumbs` -
`EditorialStorySection`

### Data model suggestions

Use typed or well-validated product data. A product may include: -
`id` - `slug` - `name` - `description` - `price` - `currency` -
`category` - `images` - `colors` - `sizes` - `variants` -
`availability` - `fabric` - `careInstructions` - `featured` -
`createdAt`

Only include fields the application actually uses. Keep sample data
clearly separated from real catalog data. Do not hard-code the same
product details in multiple UI components.

### State and architecture

-   Use the existing state-management pattern if present.
-   Keep cart calculations in one reusable place.
-   Validate data at appropriate boundaries.
-   Handle loading, error, empty, and unavailable states.
-   Avoid unnecessary global state.
-   Keep secrets and private credentials server-side.
-   Provide `.env.example` with placeholder names only if environment
    variables are needed; never commit secrets.
-   Document setup and run commands in the project's README.

### If the repository has no stack

Choose a widely supported, maintainable modern web stack with responsive
styling and clear component boundaries. Do not add a database or payment
service unless the task or repository calls for it. First deliver a
polished storefront with clearly separated sample data and documented
integration points.

------------------------------------------------------------------------

# 16. Suggested folder structure

Adapt to the current framework rather than forcing this exact structure.

``` text
public/
  images/
    dury-logo.jpeg
    products/
    editorial/
src/
  components/
    layout/
    home/
    product/
    cart/
    forms/
  pages-or-app/
  data/
    products
    collections
  lib/
    cart
    currency
    validation
  styles/
    tokens
    global
```

Do not create empty folders or unnecessary abstractions. Use the
existing project's conventions where possible.

------------------------------------------------------------------------

# 17. Content and data honesty rules

Until the owner supplies real details: - Use clearly identified sample
products. - Do not claim that sample prices are actual prices. - Do not
claim that the store has inventory, shipping coverage, free shipping,
COD, or payment options that have not been configured. - Do not invent
the founder's story, artisan identities, factory details,
certifications, sourcing practices, sustainability credentials, customer
reviews, or sales statistics. - Use editable placeholder copy where
business-specific details are needed. - Make it easy for the owner to
replace sample products and images. - Do not represent a demo newsletter
submission as a real subscription. - Do not represent a demo order or
checkout as a real purchase.

------------------------------------------------------------------------

# 18. Design details and interaction polish

-   Use a consistent spacing scale, for example 4, 8, 12, 16, 24, 32,
    48, 64, and 88 px.
-   Keep corners mostly square or subtly rounded; use approximately 4 px
    rather than pill-shaped buttons everywhere.
-   Use thin neutral borders for separation.
-   Use iconography from one consistent icon set if the project includes
    one.
-   Avoid mixing multiple unrelated font families.
-   Keep the logo clear and do not compete with it using decorative
    type.
-   Use real whitespace and strong composition rather than card borders
    around every section.
-   Add tasteful hover and focus states.
-   Ensure links, buttons, filters, search, and product options have
    actual behavior.
-   Add polished empty states and error feedback.
-   Use skeleton loading only when real asynchronous loading exists.
-   Ensure mobile menu, search, and cart do not overlap or trap the user
    incorrectly.

------------------------------------------------------------------------

# 19. Implementation plan for Codex

Work through these stages:

1.  **Audit:** Inspect files, stack, current functionality, and assets.
2.  **Foundation:** Establish theme tokens, typography, responsive
    container, global styles, and reusable buttons.
3.  **Layout:** Build announcement bar, header, mobile menu, footer, and
    page container.
4.  **Homepage:** Implement hero, craftsmanship, collections, featured
    products, story, journal, and footer.
5.  **Catalog:** Build product data, collection grid, cards,
    search/filter/sort behavior where supported.
6.  **Product page:** Gallery, variants, size guide, quantity, product
    details, and add-to-cart behavior.
7.  **Cart:** Correct totals, variant display, quantity edits, remove
    action, empty state, and persistence.
8.  **Supporting pages:** Our Story, policies, FAQ, Contact, and
    not-found page.
9.  **Responsive/accessibility pass:** Check mobile, keyboard
    navigation, contrast, labels, focus, and reduced motion.
10. **SEO/performance pass:** Metadata, image optimization, semantic
    structure, and loading behavior.
11. **Verification:** Run available tests, lint, type checks, and
    production build; fix introduced problems.
12. **Handoff:** Document run commands, configuration, sample data,
    asset locations, and integrations still required.

If time or context is limited, prioritize a complete, cohesive homepage
and working product listing/product detail/cart flow over many
unfinished pages.

------------------------------------------------------------------------

# 20. Definition of done

The implementation is ready for review when: - The DURY logo is
correctly displayed and not distorted. - The palette and fonts are
consistent across pages. - The homepage looks premium and matches the
quiet-luxury art direction. - The layout works on mobile, tablet, and
desktop. - Navigation and collection links work. - Product cards use
consistent imagery and show clear product information. - Product
variants are validated before adding to cart. - Cart quantity, removal,
and totals work correctly. - Empty, loading, and error states are
considered. - Forms provide validation and honest feedback. - No fake
payment, inventory, reviews, subscriptions, or shipping claims are
presented as real. - Accessibility basics and SEO metadata are
implemented. - Build/lint/tests available in the project have been run
and any introduced errors addressed. - Setup instructions and remaining
production integrations are documented.

------------------------------------------------------------------------

# 21. Final instruction to Codex

**Use this document as the design and implementation specification.
Begin by inspecting the repository, then implement the DURY website in
the existing stack. Make good design decisions without repeatedly asking
for approval on minor details. Preserve the supplied logo, use the exact
brand palette, prioritize craftsmanship-led editorial photography and
excellent shopping usability, and do not fabricate business facts or
production integrations. Finish by verifying the app and summarizing the
implementation and any remaining setup needed.**
