# Supabase

## Phase 8 marketing

Migration 20261222000300 adds private rewards, campaigns, subscriptions, coupons, gifts and reviews. Public calls to dury_marketing are limited to newsletter requests, coupon quotes and approved reviews. Account operations require a verified user. The checkout transaction validates the coupon again under lock. Run npm run test:db and npm run test:account before further changes.

## DURY catalog foundation

Use Node 24 or newer and run `npm run test:db` from the repository root. The test uses an ephemeral PGlite database with mock Supabase roles. It never connects to the hosted database.

The first two migrations create a read-only catalog and private inventory. The opening snapshot contains the bundled products only. The seed generator in scripts/catalog-seed.mjs was used once to freeze that snapshot. Add new migrations for future changes.

The storefront and POS read published products from Supabase. The cart, wishlist and currency remain local. Existing browser transactions are excluded from reports.

The client factory in src/lib/supabase.ts uses the public settings listed in .env.example. Keep privileged keys and Cloudinary signing secrets out of Vite. Migration 003 adds three authenticated RPCs. dury_role consumes a matching pending_staff entry for a confirmed email and binds access to the user ID. Staff assignments are managed privately by a database administrator. Set active to false to suspend a staff account. Never use editable profile metadata for permissions.

Owners and managers can edit, archive and restore drafts. Inventory staff can view drafts and adjust unallocated quantities. All adjustments require a reason and record the acting user. Cashiers can submit POS sales and read their own receipts. Managers and owners can access all receipts and the sales workspace.

Run npm run test:account with Google Chrome installed and the public environment variables configured. This tests the built UI with simulated network responses.

## Variant counts

Migration 004 adds dury_inventory and dury_count for owners, managers and inventory staff. The snapshot includes the main boutique’s full movement history. Products retain their unallocated quantity in stock. The admin derives total on hand from that quantity plus the variant counts. Allocation transfers units between these balances using a product lock and a revision check. Recounts can change physical totals. Both operations record nonzero movements and preserve reserved units. A variant with recorded stock history cannot be removed from its product.

## Shared sales

Migration 005 connects both channels to the main location. The storefront and register refresh on focus, after their own transactions and every 30 seconds while visible. The database checks publication, prices, staff access, available units and totals on submission. Identical retries using the same ticket ID return the original reference.

Guest orders reserve units until staff cancel or ship. The scheduled job dury-expire-web-orders checks every five minutes and releases unpaid, unconfirmed web reservations after 24 hours. POS sales deduct stock immediately. Use Orders to confirm, pack, ship and deliver web orders. Record payment separately. Returns restore one sellable unit at a time. Exchanges use a stocked, published variant and record price differences. Merchandise credits include prorated discounts and taxes. Shipping is excluded from return credits. Payment and refund entries are demo records only.

Customers are grouped by phone digits. Verify shared numbers before editing a contact. Reports use the original order date in Pakistan time and the latest credits. The original POS receipt remains unchanged after a return. Load tests, checkout rate limiting, real payment reconciliation and historical browser imports remain outside the demo.

## Product photographs

The product-image Edge Function expects CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in Supabase secrets. The cloud name matches VITE_CLOUDINARY_CLOUD_NAME. Keep the API credentials exclusively on the server. The function authorizes each upload through dury_role using the caller's bearer token. This check must run before reading the photo or calling Cloudinary.

Managers and owners can upload one primary and one secondary photo, each up to 5 MB. Supported formats are JPEG, PNG and WebP. Uploaded photos are public on Cloudinary even before saving a draft. Removing a photo from a draft or canceling an edit leaves the asset in Cloudinary. Review unused assets in the Cloudinary console before deleting anything.

Run `npm run test:upload` for local permission, file validation and signing checks. The tests use simulated responses and never upload a real file.

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.
