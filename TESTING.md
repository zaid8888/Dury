# DURY test coverage

Run `npm ci` with Node 24 or newer. Install Google Chrome and configure the public values from `.env.example` in `.env.local`. Run `npm test` to run lint, the database and upload tests, the TypeScript and Vite build, and both Chrome suites. See [the release guide](RELEASE.md) for the GitHub Pages build.

## What the tests exercise

| Area | Checks | Evidence |
| --- | --- | --- |
| Customer shopping | Guest search, product selection, size guide, checkout confirmation, empty bag after ordering, unavailable product | [Shopper journey](scripts/test-shopper.mjs) |
| Mobile and desktop | Header button visibility and touch targets, drawer and dialog overflow, admin navigation, checkout and printable receipts | [Browser roles](scripts/test-account.mjs), [shopper journey](scripts/test-shopper.mjs) |
| Search, wishlist and bag | No matches, SKU lookup, persistence after reload, stock cap, quantity changes and recovery from invalid saved data | [Shopper journey](scripts/test-shopper.mjs) |
| Checkout, coupons and tracking | Invalid and valid codes, express shipping, demo payment total, reservations, wrong and correct tracking codes, expiry and repeat submissions | [Shopper journey](scripts/test-shopper.mjs), [delivery](scripts/test-delivery.mjs) |
| Login and staff | Signed-out access, customer, cashier, inventory, manager and owner flows, invitations, revoked sessions and second-factor checks | [Browser roles](scripts/test-account.mjs), [team](scripts/test-team.mjs), [site](scripts/test-site.mjs) |
| Products and inventory | Drafts, publication, size and color allocation, stock corrections, batch transfers, quarantine, approvals and image upload validation | [Catalog](scripts/test-db.mjs), [locations](scripts/test-locations.mjs), [uploads](scripts/test-upload.mjs) |
| POS and offline sales | SKU entry, hold and resume, split payments, offline queue, reload and synchronization, cash drawer and credit | [Browser roles](scripts/test-account.mjs), [finance](scripts/test-finance.mjs) |
| Orders, returns and refunds | Confirmation through delivery, manual payment records, partial and damaged returns, exchanges, refund limits and restocking | [Sales](scripts/test-sales.mjs), [delivery](scripts/test-delivery.mjs) |
| Purchasing and suppliers | Purchase orders, receiving, invoices, payments, supplier returns and credits | [Purchasing](scripts/test-purchasing.mjs), [browser roles](scripts/test-account.mjs) |
| Loyalty and marketing | Gift and coupon reuse, consent, referrals, points, reversals, reviews, abandoned cart eligibility and campaign drafts | [Marketing](scripts/test-marketing.mjs) |
| Reports and analytics | Register reports, sales and staff totals, unknown batch costs and report access | [Finance](scripts/test-finance.mjs), [site](scripts/test-site.mjs) |
| Database permissions | Anonymous and authenticated read restrictions, role limitations, private drafts, staff revocation and audit events | [Database](scripts/test-db.mjs), [team](scripts/test-team.mjs), [site](scripts/test-site.mjs) |

## Limits

The tests create a temporary database from the migrations using PGlite and simulated Supabase identities. Chrome tests use isolated data and simulated network responses. The upload checks use a simulated Cloudinary response. A pass covers the paths above. It does not certify real email delivery, live payment or refund settlement, courier APIs, physical hardware, every browser, load capacity or security under attack.

`npm run check:release` reads the published catalog and content, checks direct navigation, staff sign-in screens and offline POS reload. Set `DURY_SITE_URL` to check a deployed site. The check submits no orders. Use practice data for any manual demo orders, which can reserve actual demo stock.

Before commercial launch, test real email confirmation and recovery redirects, reconcile returned items and payouts against a payment provider sandbox, verify backup restoration on a separate project, and rehearse concurrent sales of the last available unit on staging.
