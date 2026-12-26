# MyPawStory domain migration

## Production hostname

The canonical origin is [www.mypawstory.app](https://www.mypawstory.app/en). Both names resolve over HTTPS. Vercel already issues a permanent redirect from the bare domain to www. Keep that direction. A redirect back to the bare domain would loop. The existing Vercel project remains `pawstory`.

```dotenv
NEXT_PUBLIC_APP_URL=https://www.mypawstory.app
```

The public origin and brand live in `lib/brand.ts`. The former staging flag `NEXT_PUBLIC_DOMAIN_VERIFIED` has no effect. The production readiness check accepts the exact old project URL or the bare domain during configuration updates. Missing and unrecognized values leave provider calls disabled. A request header, search parameter or preview URL cannot set the canonical host.

## What changed

| Files | Responsibility |
| --- | --- |
| `lib/brand.ts`, `lib/core.ts`, `lib/domain-routing.ts`, `proxy.ts`, `app/route.ts` | Fixed identity, trusted sites, public-only 308 policy, saved locale and raw attribution queries |
| `app/[locale]`, `lib/marketing`, `app/robots.ts`, `next.config.ts` | Titles, localized descriptions, social metadata, linked WebSite and publisher, private headers, precise crawler paths and static 404 handling |
| `app/globals.css`, `app/marketing.css`, `components/marketing/sample-book.tsx`, `lib/messages.ts` | Existing header footprint, narrow wordmark and breadcrumb lettering, book label and consent text |
| `lib/server`, `app/api`, `components/studio` | Verified sender mailbox, recovery and sharing, trusted checkout returns, new export names and logs |
| `public/art`, `scripts/social-cards.mjs` | Five video cards, six general cards and one paw logo from local assets |
| `tests`, `scripts/browser-check.mjs`, `scripts/check-brand.mjs` | URL, robots, provider fixture and rendered-output regression checks |

The existing sitemap, header, footer, comic compositor, preview watermark, share artwork, PDF metadata and transactional email templates consume the shared values. No content was rewritten in issued files or user records. The root keeps its language redirect. The localized homepages describe the same website at the root with one publisher ID. See [Google’s guidance on site names and redirects](https://developers.google.com/search/docs/appearance/site-names).

## Verification without a server

Use Node 22. Checks run without Docker or a listening HTTP server. The production prebuild catalog task only runs on Vercel production when Supabase credentials are present. Use a credential-free shell for offline builds.

```powershell
npm run lint
npm run typecheck
npm test
$env:NEXT_PUBLIC_APP_URL = "https://www.mypawstory.app"
npm run build
npm run test:brand
npm run test:browser
node --import tsx --conditions=react-server --test tests/domains.test.ts tests/brand-orders.test.ts
```

Set `PAWSTORY_BROWSER_PATH` if an installed Chrome is needed. Run `node scripts/check-brand.mjs --live` for read-only validation after deployment.

- The expected public map is eleven routes per language. Each set has a self-canonical, reciprocal alternatives for `en`, `de-DE`, `fr-FR`, `pt-BR`, `es-MX` and `es-ES`, plus the matching English page for x-default. Slug translations follow the existing editorial intent mapping. The Portuguese cat and dog paths and the Spanish cat path have broader local wording. The existing paths and content remain intact.
- Check HTML and XML links, private noindex rules, JSON-LD, social image dimensions and content types. Check the German dog campaign, Brazilian memorial, the comic slugs for Spain and Mexico, locale cookie, genuine missing paths, hash anchors and theme/style links. The roster includes all five policy routes per locale. The private share page remains noindex. Its image access requires a non-revoked published share and completed order.
- Before and after captures covered 360, 390, 768 and 1440 px plus edge cases at 320 and 951 px. The header uses its prior footprint. The wordmark contracts only in tight ranges and the mobile breadcrumb link uses narrower lettering to avoid wrapping. The mobile navigation is the existing native language picker and creation CTA. The captures include the focus state. Pricing pixels matched, and measured CTA, language, nav, heading and pricing geometry matched across 38 page pairs. The original artwork and 30-second recording were retained.
- The suite uses synthetic visitors, offline browser interception, in-process database tests and mocked services. It covers image preparation, preview ownership, theme and style choices, example books, comic and video generation, Stripe return targets and signatures, all 15 email combinations, recovery, private downloads and share revocation. No real payment, email, AI generation or ad is needed for this change.

## Search Console and ongoing checks

1. Run `node scripts/check-brand.mjs --live`. The www pages and [sitemap](https://www.mypawstory.app/sitemap.xml) must answer directly with HTTP 200. Check that the old Vercel hostname redirects public pages to www with the original query string. Keep legacy order, recovery, draft and webhook endpoints on their original host.
2. Open the [Sitemaps report](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Amypawstory.app) in the verified domain or www HTTPS property. Submit `https://www.mypawstory.app/sitemap.xml`. Where the www prefix is already shown, enter only `sitemap.xml`. The app generates the file from the public route list. See [Google’s submission instructions](https://support.google.com/webmasters/answer/7451001?hl=en).
3. In URL Inspection, check the homepage, a localized comic page and the video maker. Monitor the selected canonical, crawl errors and impressions after Google recrawls. Keep both sites and redirects working during the [site move](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes). The human-readable [public directory](https://www.mypawstory.app/llms.txt) is optional. Google uses the XML sitemap and the public HTML.
4. Preserve ownership records, email DNS and external provider settings. Keep the existing direct signed Stripe endpoint at `/api/webhooks/stripe` until another endpoint is tested with its matching signing secret. Avoid duplicate webhook destinations. The app uses one configured webhook signing secret.

### Existing pricing blocker

Both Basic and Premium displayed “Currently unavailable” on all five live storefronts before the rebrand. Inspect `salesAvailability` and `previewEnabled` in `lib/server/config.ts` and compare the production flags, active URL, Supabase, session and generation configuration, Stripe secret key, webhook secret, Resend key, sender and support email. Public seller details are separate from these checkout requirements. Review founder pauses and disabled tiers for order admission. The page alone cannot identify a missing setting. The storefront shows an order availability notice when both plans are offline. It links to examples and offers a free cover only if preview generation is configured. The server sends the corresponding amount and currency from `lib/core.ts` directly to Checkout.

### Intentional compatibility names

- `pawstory_locale`, `pawstory_session`, `pawstory_order_*`, `pawstory_admin_session` and `pawstory_consent` keep language, authorization and consent state. Cookie notices describe actual keys.
- `pawstory_attribution`, `pawstory:cookie-preferences`, `pawstory.video`, `x-pawstory-video` and `x-pawstory-next` retain campaign data, the consent event, IndexedDB drafts and signed scene retrieval.
- `pawstory-private`, SQL history, historical theme references, project and order IDs, storage paths and issued files stay compatible. Stripe’s `pawstory-checkout-` prefix and Resend’s `pawstory/` prefix retain retry deduplication.
- The Vercel project, Git repository, package and lockfile IDs, former hostname, isolated test hosts, `PAWSTORY_BROWSER_PATH` and local screenshot filenames remain technical references. Tests and documentation also name the former brand or origin when checking migration behavior.

Cookies and IndexedDB are origin-bound. Finish or download old drafts first. After the move, reopen an old draft on the original host with `/en/pet-video-maker?resume=1` in the original browser. Old preview IDs, orders, recovery fragments and share URLs continue on their original paths. A checkout that started on the former host returns there for its session. Use email recovery to open an order in a fresh browser. No cookie or token is copied through a redirect. Reconfirm consent and sign in separately on the new host.

## Rollback

If needed, promote the last working www deployment while retaining both domains and the previous handlers. A pre-cutover deployment would point canonicals at Vercel and restore noindex on www. Verify the live sitemap, robots headers, language redirect, recovery and checkout returns after any rollback. Permanent redirects can remain cached, so keep routing in one direction. No database changes are required.
