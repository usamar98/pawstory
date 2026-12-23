# Comic offer launch checklist

Start with the [German superhero offer](https://www.mypawstory.app/de/haustier-superheld-comic), [cat offer](https://www.mypawstory.app/de/personalisierter-katzen-comic) and [dog offer](https://www.mypawstory.app/de/personalisierter-hunde-comic). The same templates apply to English, French, Brazilian Portuguese and Mexican Spanish. Prices come from the same minor units as Checkout.

| Offer | USD in all languages | Pages | Video | Pets |
| --- | ---: | ---: | --- | ---: |
| Comic only | 19.99 | 18 | — | 1 |
| Video only | 19.99 | — | 1 minute | 1 |
| Comic + video | 29.99 | 18 | 1 minute | 1–2 |
| Premium | 39.99 | 24 | 2 minutes | 1–5 |

All offers are digital. Comic orders include PDF, EPUB and the online reader. Both bundles animate the full group from the preview illustration when two or more pets are selected. The package comparison uses the width of the exported comic pages. The free cover and teaser already come from the same generation job. The browser can preview the visitor's own dedication. No paid pages are generated speculatively.

## Before buying traffic

1. Check the seller identity on the contact page and the order form. Configure verified public `MERCHANT_NAME`, `MERCHANT_ADDRESS`, applicable `MERCHANT_DETAILS` and a monitored `SUPPORT_EMAIL` in the deployment environment. The German footer exposes the Impressum link when both name and address are set. Confirm the seller, final total, applicable taxes, digital consent, support and refund wording in the actual checkout.
2. Check the creative matches the offer. The cat story is about a secret life and does not guarantee a detective plot. Superhero supports cats and dogs. General dog visitors choose their own story. The Milo assets are fictional examples. There is one sample spread. The cat page uses a labeled illustration until a verified photo and consecutive cat comic pages exist. Only register a matching localized spread in `components/marketing/illustration-sample.tsx`. Do not represent the examples as customer orders.
3. Use a separate test deployment, Stripe test keys, an isolated database, a test email inbox and the Meta Test Events tool. Check the worker schedule and webhook in this environment before enabling reporting. Do not use customer media for testing.

## Measurement

The production site uses Pixel `29475574262107860` after marketing consent. A blank mode enables browser events alone. Set `META_EVENTS_MODE=off` to disable both channels. Test and preview builds never send live browser events. Rebuild after changing settings. The Conversions API requires the additional server settings below. Keep the access token private.

| Variable | Test environment | Production |
| --- | --- | --- |
| `NEXT_PUBLIC_META_PIXEL_ID` | Numeric test dataset ID | Optional override for the public Pixel ID |
| `META_ACCESS_TOKEN` | Server token for the test dataset | Server token for the production dataset |
| `META_EVENTS_MODE` | `test` | `live` on Vercel production with a live Stripe key |
| `META_TEST_EVENT_CODE` | Code from Test Events | Leave empty |

Essential-only visitors have no optional analytics or advertising. Analytics consent permits first-party diagnostics only. Marketing consent allows the optional events below. The verified payment ledger operates independently of marketing. The server accepts neither purchase amounts nor payment confirmation from browser analytics.

| Event | Trigger | Channel |
| --- | --- | --- |
| PageView | A visitor opens a page or navigates to another page | Production browser Pixel only. The admin dashboard is excluded |
| ViewContent | A comic offer is viewed with consent | Browser Pixel in production. Server test event in test mode |
| PhotoAdded | The browser successfully processes the selected images | Conversions API |
| CoverReady | The cover image loads and the server verifies the owned preview | Conversions API, once per preview |
| InitiateCheckout | Stripe returns a usable hosted checkout link | Conversions API |
| Purchase | The worker finds a consented order with a server-confirmed payment | Conversions API with actual total and ISO currency |

There is no browser Purchase tag. Do not install a second pixel or partner Purchase integration. The [Meta event parameters](https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/v25.0) are built from an allowlist. Browser and click identifiers and the browser user agent are used for matching. Customer emails, images, names, story content, private URLs and access tokens are excluded from event payloads. The visitor can change consent on the cookies page.

The shared head initializes the browser script on public pages after consent. Creators, orders, recovery, sharing and URLs with unrecognized query strings use an image pixel with a generic page path and no referrer. With JavaScript disabled, a first-party endpoint checks the consent cookie before redirecting the image to a site-level PageView.

The existing cron job looks for matching paid orders, claims a receipt once, and retries failed deliveries after the ten-minute lease. It reuses an opaque event ID derived from the order. Successful delivery clears the matching data. Pending receipts expire after six days and the cron job cleans them up. Keep the cron running. Check for repeated marketing warnings and confirm the events in the account before relying on attribution.

## Verification

- Sign in at `/{locale}/admin#meta-pixel` to see the browser Pixel configuration and Conversions API mode separately. The dashboard excludes its own visits. To check delivery, open Test Events in Meta Events Manager, visit the public site in a fresh browser profile and choose the marketing consent option. Check for one PageView, then visit a comic offer and check for ViewContent.
- Run `npm run test:brand:live` to check the expected public Pixel ID on every deployed language variant and verify consent redirects. Run `npm run test:pixel:live` to check the browser event queue, consent withdrawal and private links. Both commands stop requests before they reach Meta. A build on disk can omit the Pixel even when production has it enabled.
- Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run test:brand` and `npm run test:browser`. The browser checks use the built files with intercepted requests. Exercise the full purchase flow with previews and checkout enabled in the fixture build.
- On physical iPhones and Android phones, open each ad in Facebook and Instagram. Try the camera and gallery, a rotated photo, HEIC, a large upload, a slow connection, retry and Back. Unsupported HEIC should explain how to export a JPEG. Verify the price and preview action remain accessible while the cookie choices are open.
- Try declining and accepting marketing. Verify the selected offer, language and tier through upload, preview, checkout and cancellation. Confirm the actual story, illustrated lettering, dedication, delivery email, PDF, reader and recovery link in every language.
- In the sandbox, complete one authorized purchase, refresh, and resend the signed webhook. Expect one paid order and one attributed purchase after cron. Cancel a separate checkout and confirm zero purchases. Confirm admin generation and essential-only visits send no ad events. Test the free video flow separately.

The automated tests use local database fixtures, synthetic Stripe events and intercepted provider responses. They cannot establish real ad attribution, native device behavior, legal compliance, or the quality of actual generated artwork and translations.
