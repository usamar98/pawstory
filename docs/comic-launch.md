# Comic offer launch checklist

Start with the [German superhero offer](https://www.mypawstory.app/de/haustier-superheld-comic), [cat offer](https://www.mypawstory.app/de/personalisierter-katzen-comic) and [dog offer](https://www.mypawstory.app/de/personalisierter-hunde-comic). The same templates apply to English, French, Brazilian Portuguese and Mexican Spanish. Prices come from the same minor units as Checkout.

| Offer | USD in all languages | Pages | Video | Pets |
| --- | ---: | ---: | --- | ---: |
| Comic only | 19.99 | 18 | — | 1 |
| Mini movie | 19.00 | — | 30 seconds | 1 |
| Standard movie | 29.00 | — | 1 minute | 1 |
| Premium movie | 49.00 | — | 2 minutes | 1–5 |
| Comic + video | 29.99 | 18 | 1 minute | 1–2 |
| Premium bundle | 39.99 | 24 | 2 minutes | 1–5 |

All offers are digital. Comic orders include PDF, EPUB and the online reader. Both bundles animate the full group from the preview illustration when two or more pets are selected. The package comparison uses the width of the exported comic pages. The free cover and teaser already come from the same generation job. The browser can preview the visitor's own dedication. No paid pages are generated speculatively.

## Before buying traffic

1. Check the seller identity on the contact page and the order form. Configure verified public `MERCHANT_NAME`, `MERCHANT_ADDRESS`, applicable `MERCHANT_DETAILS` and a monitored `SUPPORT_EMAIL` in the deployment environment. The German footer exposes the Impressum link when both name and address are set. Confirm the seller, final total, applicable taxes, digital consent, support and refund wording in the actual checkout.
2. Check the creative matches the offer. The cat story is about a secret life and does not guarantee a detective plot. Superhero supports cats and dogs. General dog visitors choose their own story. The Milo assets are fictional examples. There is one sample spread. The cat page uses a labeled illustration until a verified photo and consecutive cat comic pages exist. Only register a matching localized spread in `components/marketing/illustration-sample.tsx`. Do not represent the examples as customer orders.
3. Use a separate test deployment, Stripe test keys, an isolated database, a test email inbox and the Meta Test Events tool. Check the worker schedule and webhook in this environment before enabling reporting. Do not use customer media for testing.

## Measurement

See the [cover and conversion release report](cover-and-meta-release.md) for the audit, event triggers, consent rules, configuration, test results and exact dashboard checks. Production uses one Pixel, `29475574262107860`. The browser and Conversions API share event IDs for eligible PageView, ViewContent, PhotoAdded, CoverReady and InitiateCheckout events. Only verified paid orders qualify for the server-side Purchase event.

Set `META_EVENTS_MODE=live` for both channels on Vercel production with the matching server token and live Stripe keys. Keep `META_TEST_EVENT_CODE` unset there. An empty mode enables only the production browser Pixel. Use `off` to disable both. Use `test` only with a separate dataset, token, test event code, test Stripe credentials and isolated database outside production. Rebuild after configuration changes.

Essential-only visits and administrator sessions do not send Meta events. Analytics-only consent permits first-party measurement. Marketing enables Meta events. The expanded matching fields require agreement to the updated notice. Withdrawal on the cookies page clears local identifiers and requests removal of pending marketing receipts for the current session. Payment processing and order fulfillment work independently of tracking.

## Verification

- Sign in at `/{locale}/admin#meta-pixel` to see the browser Pixel configuration and Conversions API mode separately. The dashboard excludes its own visits. To check delivery, open Test Events in Meta Events Manager, visit the public site in a fresh browser profile and choose the marketing consent option. Check for one PageView, then visit a comic offer and check for ViewContent.
- Run `npm run test:brand:live` to check the expected public Pixel ID on every deployed language variant and verify consent redirects. Run `npm run test:pixel:live` to check the browser event queue, consent withdrawal and private links. Both commands stop requests before they reach Meta. A build on disk can omit the Pixel even when production has it enabled.
- Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run test:brand` and `npm run test:browser`. The browser checks use the built files with intercepted requests. Exercise the full purchase flow with previews and checkout enabled in the fixture build.
- On physical iPhones and Android phones, open each ad in Facebook and Instagram. Try the camera and gallery, a rotated photo, HEIC, a large upload, a slow connection, retry and Back. Unsupported HEIC should explain how to export a JPEG. Verify the price and preview action remain accessible while the cookie choices are open.
- Try declining and accepting marketing. Verify the selected offer, language and tier through upload, preview, checkout and cancellation. Confirm the actual story, illustrated lettering, dedication, delivery email, PDF, reader and recovery link in every language.
- In the sandbox, complete one authorized purchase, refresh, and resend the signed webhook. Expect one paid order and one server Purchase after webhook processing or cron recovery. Cancel a separate checkout and confirm zero purchases. Confirm admin generation and essential-only visits send no ad events. Test standalone video checkout separately.

The automated tests use local database fixtures, synthetic Stripe events and intercepted provider responses. They cannot establish real ad attribution, native device behavior, legal compliance, or the quality of actual generated artwork and translations.
