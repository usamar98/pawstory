# Comic offer launch checklist

Start with the [German superhero offer](https://www.mypawstory.app/de/haustier-superheld-comic), [cat offer](https://www.mypawstory.app/de/personalisierter-katzen-comic) and [dog offer](https://www.mypawstory.app/de/personalisierter-hunde-comic). The same templates apply to English, French, Brazilian Portuguese and Mexican Spanish. Prices come from the same minor units as Checkout.

| Market | Basic, one pet and six pages | Premium, up to two pets and twelve pages |
| --- | ---: | ---: |
| English | USD 19.99 | USD 39.99 |
| German and French | EUR 19.99 | EUR 39.99 |
| Brazilian Portuguese | BRL 59 | BRL 119 |
| Mexican Spanish | MXN 249 | MXN 499 |

All offers are digital. Both include the PDF and online reader. The package comparison uses the width of the exported comic pages. The free cover and teaser already come from the same generation job. The browser can preview the visitor's own dedication. No paid pages are generated speculatively.

## Before buying traffic

1. Check the seller identity on the contact page and the order form. Configure verified public `MERCHANT_NAME`, `MERCHANT_ADDRESS`, applicable `MERCHANT_DETAILS` and a monitored `SUPPORT_EMAIL` in the deployment environment. The German footer exposes the Impressum link when both name and address are set. Confirm the seller, final total, applicable taxes, digital consent, support and refund wording in the actual checkout.
2. Check the creative matches the offer. The cat story is about a secret life and does not guarantee a detective plot. Superhero supports cats and dogs. General dog visitors choose their own story. The Milo assets are fictional examples. There is one sample spread. The cat page uses a labeled illustration until a verified photo and consecutive cat comic pages exist. Only register a matching localized spread in `components/marketing/illustration-sample.tsx`. Do not represent the examples as customer orders.
3. Use a separate test deployment, Stripe test keys, an isolated database, a test email inbox and the Meta Test Events tool. Check the worker schedule and webhook in this environment before enabling reporting. Do not use customer media for testing.

## Measurement

The integration is off by default. No database change is needed. Configure these values on the server and rebuild after changing settings. Keep the access token private. The pixel ID is public.

| Variable | Test environment | Production |
| --- | --- | --- |
| `NEXT_PUBLIC_META_PIXEL_ID` | Numeric test dataset ID | Numeric production dataset ID |
| `META_ACCESS_TOKEN` | Server token for the test dataset | Server token for the production dataset |
| `META_EVENTS_MODE` | `test` | `live` on Vercel production with a live Stripe key |
| `META_TEST_EVENT_CODE` | Code from Test Events | Leave empty |

Essential-only visitors have no optional analytics or advertising. Analytics consent permits first-party diagnostics only. Marketing consent allows the optional events below. The verified payment ledger operates independently of marketing. The server accepts neither purchase amounts nor payment confirmation from browser analytics.

| Event | Trigger | Channel |
| --- | --- | --- |
| ViewContent | A comic offer is viewed with consent | Image pixel in production with the clean public URL. Server test event in test mode |
| PhotoAdded | The browser successfully processes the selected images | Conversions API |
| CoverReady | The cover image loads and the server verifies the owned preview | Conversions API, once per preview |
| InitiateCheckout | Stripe returns a usable hosted checkout link | Conversions API |
| Purchase | The worker finds a consented order with a server-confirmed payment | Conversions API with actual total and ISO currency |

There is no browser Purchase tag. Do not install a second pixel or partner Purchase integration. The [Meta event parameters](https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/v25.0) are built from an allowlist. Browser and click identifiers and the browser user agent are used for matching. Customer emails, images, names, story content, private URLs and access tokens are excluded from event payloads. The visitor can change consent on the cookies page.

The existing cron job looks for matching paid orders, claims a receipt once, and retries failed deliveries after the ten-minute lease. It reuses an opaque event ID derived from the order. Successful delivery clears the matching data. Pending receipts expire after six days and the cron job cleans them up. Keep the cron running. Check for repeated marketing warnings and confirm the events in the account before relying on attribution.

## Verification

- Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run test:brand` and `npm run test:browser`. The browser checks use the built files with intercepted requests. Exercise the full purchase flow with previews and checkout enabled in the fixture build.
- On physical iPhones and Android phones, open each ad in Facebook and Instagram. Try the camera and gallery, a rotated photo, HEIC, a large upload, a slow connection, retry and Back. Unsupported HEIC should explain how to export a JPEG. Verify the price and preview action remain accessible while the cookie choices are open.
- Try declining and accepting marketing. Verify the selected offer, language and tier through upload, preview, checkout and cancellation. Confirm the actual story, illustrated lettering, dedication, delivery email, PDF, reader and recovery link in every language.
- In the sandbox, complete one authorized purchase, refresh, and resend the signed webhook. Expect one paid order and one attributed purchase after cron. Cancel a separate checkout and confirm zero purchases. Confirm admin generation and essential-only visits send no ad events. Test the free video flow separately.

The automated tests use local database fixtures, synthetic Stripe events and intercepted provider responses. They cannot establish real ad attribution, native device behavior, legal compliance, or the quality of actual generated artwork and translations.
