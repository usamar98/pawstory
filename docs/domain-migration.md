# MyPawStory domain migration

## Staged release

The display name is fixed in `lib/brand.ts`. An obsolete `NEXT_PUBLIC_BRAND_NAME` override has no effect. The existing Vercel project remains `pawstory`. The rebrand can ship before a domain move.

At the December 20, 2026 preflight, both proposed names returned DNS lookup failures. The connected Vercel team could not read the production project's domain settings. No DNS records, certificates, Vercel aliases, provider settings or Search Console properties were changed. Do not activate the switch on that evidence.

Keep these production settings while verifying ownership and HTTPS. A missing verification flag is equivalent to false.

```dotenv
NEXT_PUBLIC_APP_URL=https://pawstory-eosin.vercel.app
NEXT_PUBLIC_DOMAIN_VERIFIED=false
```

The exact HTTPS apex and a true flag must both be present to activate the new origin. The public fallback is the existing deployment. An invalid or mismatched configured URL fails the generation and sales availability checks. Use one coherent pair per build. The site never constructs its canonical origin from a request header, return parameter or preview hostname.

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
$env:NEXT_PUBLIC_APP_URL = "https://mypawstory.app"
$env:NEXT_PUBLIC_DOMAIN_VERIFIED = "true"
npm run build
node scripts/check-brand.mjs --apex
npm run test:browser
node --import tsx --conditions=react-server --test tests/domains.test.ts tests/brand-orders.test.ts
```

Set `PAWSTORY_BROWSER_PATH` if an installed Chrome is needed. For the staged build, set the first pair of variables, build again and run `node scripts/check-brand.mjs`. Each build should pass against its own expected origin. Add `--live` to that script for read-only validation after deployment. Run it against the new domain only after the switch.

- The expected public map is eleven routes per language. Each set has a self-canonical, reciprocal alternatives for `en`, `de-DE`, `fr-FR`, `pt-BR` and `es-MX`, plus the matching English page for x-default. Slug translations follow the existing editorial intent mapping. The Portuguese cat and dog paths and the Spanish cat path have broader local wording. The existing paths and content remain intact.
- Check HTML and XML links, private noindex rules, JSON-LD, social image dimensions and content types. Check the German dog campaign, Brazilian memorial, both Spanish comic slugs, locale cookie, genuine missing paths, hash anchors and theme/style links. The roster includes all five policy routes per locale. The private share page remains noindex. Its image access requires a non-revoked published share and completed order.
- Before and after captures covered 360, 390, 768 and 1440 px plus edge cases at 320 and 951 px. The header uses its prior footprint. The wordmark contracts only in tight ranges and the mobile breadcrumb link uses narrower lettering to avoid wrapping. The mobile navigation is the existing native language picker and creation CTA. The captures include the focus state. Pricing pixels matched, and measured CTA, language, nav, heading and pricing geometry matched across 38 page pairs. The original artwork and 30-second recording were retained.
- The suite uses synthetic visitors, offline browser interception, in-process database tests and mocked services. It covers image preparation, preview ownership, theme and style choices, example books, comic and video generation, Stripe return targets and signatures, all 15 email combinations, recovery, private downloads and share revocation. No real payment, email, AI generation or ad is needed for this change.

## Production cutover

1. Verify registrar control and access to the production Vercel team. Inspect the existing project’s Domains tab. Add `mypawstory.app` and `www.mypawstory.app` to production without a second redirect rule. Copy only the exact A, CNAME or ownership TXT values shown for that project to the authoritative DNS provider. Preserve MX, SPF, DKIM, DMARC and unrelated records. Follow [Vercel's custom-domain setup](https://vercel.com/docs/domains/set-up-custom-domain). Wait for both names to resolve and show verified status and valid certificates. Confirm HTTPS for each name returns the expected deployment and keeps indexing disabled on inactive aliases.
2. Record the current deployment ID and settings. Verify the old URL-prefix property and the new domain and HTTPS prefix in Google Search Console and Bing Webmaster Tools. Keep existing verification records. Confirm any external allowlists for authentication, Stripe, Resend, Supabase, analytics and ad destinations. No app-level OAuth handler, service worker, manifest, tracking pixel, CAPI sender, feed or additional verification file was found. The first-party event names and attribution fields remain stable. Check any settings configured outside Git separately.
3. Leave the direct, signed Stripe endpoint at `/api/webhooks/stripe` reachable on the existing host. Test a new endpoint with its own matching signing secret in a separate Stripe test environment before changing production. The app accepts one configured webhook signing secret. Avoid duplicate live destinations. Do not forward POSTs through a redirect. Keep the existing verified `EMAIL_FROM`, support and merchant details. The app supplies the sender display name and retains the mailbox. Review external Stripe product labels and receipt branding in the provider dashboard.
4. Only after all checks pass, change both production settings together, rebuild and promote the existing project.

```dotenv
NEXT_PUBLIC_APP_URL=https://mypawstory.app
NEXT_PUBLIC_DOMAIN_VERIFIED=true
```

5. Check both former and www hosts with GET and HEAD. Expect one 308 from `https://pawstory-eosin.vercel.app/de/personalisierter-hunde-comic?utm_source=meta&fbclid=test` to `https://mypawstory.app/de/personalisierter-hunde-comic?utm_source=meta&fbclid=test`, then 200 and the canonical without the query. Check `/pt-br/livro-de-memorias-do-pet`, `/es/comic-personalizado-mascota`, `/es/comic-superheroe-mascota` and `/en/pet-video-maker`. Run `node scripts/check-brand.mjs --apex --live`. Verify private pages, legacy retrieval and checkout in isolated provider test mode. Preview hosts must remain noindex. Check public preview cards in the relevant Facebook, Instagram, WhatsApp and X clients before a campaign. Their caches are external.
6. Submit `https://mypawstory.app/sitemap.xml` to the verified new properties. Use Search Console Change of Address where eligible, inspect samples on each host and monitor errors, selected canonicals, conversions and indexing. Follow [Google’s site move checklist](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes). Keep the old hostname and compatible redirects working for at least a year where feasible.

### Existing pricing blocker

Both Basic and Premium displayed “Currently unavailable” on all five live storefronts before the rebrand. Inspect `salesAvailability` and `previewEnabled` in `lib/server/config.ts` and compare the production flags, active URL, Supabase, session and generation configuration, Stripe keys, webhook secret, currency-specific price IDs, Resend key, sender, support and merchant details. Review founder pauses and disabled tiers for order admission. The page alone cannot identify a missing setting. No price, availability gate, payment mode or entitlement was changed.

### Intentional compatibility names

- `pawstory_locale`, `pawstory_session`, `pawstory_order_*`, `pawstory_admin_session` and `pawstory_consent` keep language, authorization and consent state. Cookie notices describe actual keys.
- `pawstory_attribution`, `pawstory:cookie-preferences`, `pawstory.video`, `x-pawstory-video` and `x-pawstory-next` retain campaign data, the consent event, IndexedDB drafts and signed scene retrieval.
- `pawstory-private`, SQL history, historical theme references, project and order IDs, storage paths and issued files stay compatible. Stripe’s `pawstory-checkout-` prefix and Resend’s `pawstory/` prefix retain retry deduplication.
- The Vercel project, Git repository, package and lockfile IDs, former hostname, isolated test hosts, `PAWSTORY_BROWSER_PATH` and local screenshot filenames remain technical references. Tests and documentation also name the former brand or origin when checking migration behavior.

Cookies and IndexedDB are origin-bound. Finish or download old drafts first. After the move, reopen an old draft on the original host with `/en/pet-video-maker?resume=1` in the original browser. Old preview IDs, orders, recovery fragments and share URLs continue on their original paths. A checkout that started on the former host returns there for its session. Use email recovery to open an order in a fresh browser. No cookie or token is copied through a redirect. Reconfirm consent and sign in separately on the new host.

## Rollback

Restore the staged setting pair and rebuild, or promote the last working staged deployment with its matching build settings. Keep both domains, DNS, certificates, previous handlers and direct webhook registrations intact. Verify old-host 200 responses, the language redirect, email recovery, sitemap and checkout returns. Permanent redirects can remain cached in browsers. Avoid a reverse redirect loop and keep the new hostname serving while caches settle. If a search-engine move was filed, review cancellation or reversal in the verified properties. No SQL rollback is required.
