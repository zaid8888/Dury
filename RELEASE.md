# DURY demo release

[Storefront](https://zaid8888.github.io/Dury/) · [Admin](https://zaid8888.github.io/Dury/admin/) · [POS](https://zaid8888.github.io/Dury/pos/) · [Deployments](https://github.com/zaid8888/Dury/actions/workflows/pages.yml)

## Custom domain on Vercel

[DURY](https://www.dury.store/) · [Admin](https://www.dury.store/admin/) · [POS](https://www.dury.store/pos/)

Vercel builds the root site from `main` separately from GitHub Pages. Keep the application routes in `vercel.json` in sync with the frontend so opening a link directly or refreshing works. Static files and the service worker use their original URLs.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` together to override the browser settings. With both absent, a production bundle on `dury.store` or `www.dury.store` uses the [public client settings](src/lib/storefrontConfig.ts). Update these when rotating the publishable key. Previews and development require explicit settings. Keep database and Cloudinary secrets server-side.

After Vercel publishes, set `$env:DURY_SITE_URL='https://www.dury.store/'` and run `npm run check:release`. Check the redirect from `https://dury.store/` as well. Confirm the custom domain is in the Supabase redirect allowlist before testing email sign-in or recovery.

## GitHub Pages

The [Pages workflow](.github/workflows/pages.yml) runs on pushes to `main` and manual dispatches on that branch. It checks the code, database migrations, upload handling, browser journeys and public catalog before deploying the tested `dist-pages` artifact. A failed build leaves the previous release online. The standalone `gh-pages` branch contains the earlier release for rollback.

- Set the repository Actions variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_CLOUDINARY_CLOUD_NAME`. They are public browser configuration. Never put service-role keys or Cloudinary signing credentials into Vite.
- GitHub Pages uses GitHub Actions as its source. Allow deployments from `main` in the `github-pages` environment. The build has read-only repository access. The separate publishing job receives the Pages and identity-token permissions.
- Database changes and Edge Function deployments are separate from Pages. Review and test them before updating Supabase. This workflow neither applies migrations to the hosted project nor deploys functions.
- To roll back, revert the relevant source change on `main` and let the workflow publish a tested build. The previous static demo can also be served by switching the Pages source back to the root of `gh-pages`.
- Use sample data only. The demo includes no live card processing. Keep commercial checkout on a host that supports it. Supabase email confirmations and password reset links depend on the project's redirect allowlist, including the trailing slash on the Pages origin.

## Local checks

Use Node 24 or later, Chrome and `npm ci`. Copy `.env.example` to `.env.local` and supply only the public settings. See [test coverage](TESTING.md).

1. Run `npm test` for the default root deployment. This tests against isolated data. Use `npm run check:release` to read the public catalog and published content with the local build. Keep at least one published demo product for this check.
2. Run `npm run build:pages` to compile for `/Dury/` with links from the published Supabase catalog. It requires network access. Rerun the workflow after publishing new product or collection URLs to generate direct entry files. A fallback handles links created in between.
3. In PowerShell set `$env:DURY_PAGES='1'`. Run `node scripts/test-account.mjs`, `node scripts/test-shopper.mjs` and `npm run check:release`. Remove the variable when switching to the root build.
4. After deployment set `$env:DURY_SITE_URL='https://zaid8888.github.io/Dury/'` and run `npm run check:release` again. This uses the public URL without placing orders. Clear this variable for local previews.

The [earlier Sites demo](https://dury-boutique-demo.normallace512.chatgpt.site) is independent of Pages. Its root-path release uses `dist`. Pushes to GitHub do not update it.

## Access and recovery

The owner can set the maximum pending web orders per phone number in Settings. The initial limit is five. This does not prevent abuse across different numbers. Apply host and API rate controls before accepting real orders. Staff can enroll an authenticator from Account security. Keep a separate recovery path to the Supabase project and test with a second staff account before enrolling the only owner. Verify enrollment with a six-digit code. Staff access then requires a verified second factor.

Use an encrypted, access-restricted folder outside this project for backups. On Windows, run `./scripts/backup.ps1 -Destination <existing-private-folder>` with an authenticated Supabase CLI and its dump dependencies. Check the linked project first because the script selects it with `--remote`. The export includes sensitive application records. Keep the matching migrations with it. This is a data-only supplement. It excludes Auth identities, hosted settings, uploaded images and secrets. Confirm independent provider backups for those resources and test a restore in an isolated project before relying on recovery. Never restore over the live project as a test.

## Launch dependencies

Confirm the demo site and account, configure redirects and monitoring, and rehearse recovery. Keep card checkout in demo mode and courier tracking manual until vendors are connected. Review policy copy, consent handling, stock and cost data before accepting real customer orders. Marketing drafts do not send messages.
