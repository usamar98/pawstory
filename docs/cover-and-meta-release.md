# MyPawStory cover speed and Meta conversion audit

Applies to English, German, French, Brazilian Portuguese and Spanish. The store keeps its prices, paid book formats, story prompts and order fulfillment.

## 1. Findings and changes

**Cover wait.** The old workflow waited for a minute-based scheduler to claim work, then separated the draft, image and rendering across worker steps. The browser also waited up to 7.5 seconds between status checks. One matched request took 105.5 seconds, including 35.1 seconds before the worker and 23.0 seconds at fal. In the inspected sample of 14 earlier previews the median was 110.5 seconds. No preview finished within 20 seconds.

The upload now starts the existing queue [after the response](https://nextjs.org/docs/app/api-reference/functions/after). An available worker can take the preview from pet analysis to a finished cover in one lease. The worker saves progress, reuses signed references, polls the saved fal request and reuses the resulting artwork in memory. A [signed fal callback](https://docs.fal.ai/model-apis/model-endpoints/webhooks) can wake a queued request. A matching stored receipt is required and the callback cannot supply the artwork. The scheduled worker remains the fallback. The same database controls enforce spend, concurrency, ownership and pauses. Foreground status checks run about every 1.5 seconds and show localized progress.

Only simple single-pet previews without a custom prompt use the faster [Nano Banana 2.1 edit setting](https://fal.ai/models/google/nano-banana-2.1/edit/api). All selected reference inputs and 1K preview resolution stay in place. Multi-pet and custom prompts retain the model's normal setting. Paid 1K and Premium 2K artwork still use the existing paid path, approved character details, reference photos and artwork anchors.

**Tracking.** Before the change the site had a browser PageView and no corresponding application CAPI PageView. The old browser and server integrations lacked shared action IDs. ViewContent covered too few product pages. PhotoAdded followed local image processing. The old checkout event depended on a client analytics request around the Stripe redirect, omitted an equivalent browser event and lacked verified product totals. A missing browser cookie could suppress server measurement. The Stripe webhook already verified signatures and recorded payments. Purchase reporting depended on the scheduled worker.

The pre-release Paw Story Test Events view showed three browser PageViews labeled custom and no InitiateCheckout in that session. The app called the standard PageView method. The account also showed server PageViews, even though this version of the application did not emit them. This is evidence to inspect other sources, including automatic integrations. It does not prove which integration sent them. The reported gap of 71, the origin of the custom label and the exact cause of any historical delivery failures could not be independently established. The observed low match scores do not identify a single cause.

## 2. Files changed

| Area | Paths relative to the repository |
| --- | --- |
| Cover generation | `lib/generation/runner.ts`, `lib/generation/worker.ts`, `lib/generation/images.ts`, `lib/generation/fal.ts`, `app/api/preview/route.ts`, `app/api/preview/[id]/route.ts`, `app/api/webhooks/fal-preview/route.ts`, `app/api/cron/route.ts`, `next.config.ts` |
| Measurement and payment | `lib/server/meta.ts`, `lib/marketing/meta-events.ts`, `app/api/analytics/route.ts`, `app/api/meta/pageview/route.ts`, `app/api/checkout/route.ts`, `app/api/webhooks/stripe/route.ts` |
| Browser and consent | `app/[locale]/layout.tsx`, `components/meta-pixel.tsx`, `components/preferences.tsx`, `lib/client/analytics.ts`, `lib/client/consent.ts`, `lib/client/meta-pixel.ts`, `lib/marketing/legal.ts`, `lib/messages.ts` |
| Customer flows | `components/studio/wizard.tsx`, `components/studio/bundle-video.tsx` |
| Checks | `scripts/browser-check.mjs`, `scripts/check-brand.mjs`, `scripts/check-bundle.mjs`, `scripts/check-pixel.mjs`, `tests/brand-orders.test.ts`, `tests/generation.test.ts`, `tests/launch.test.ts`, `tests/meta-funnel.test.ts` |
| Configuration and documentation | `.env.example`, `docs/comic-launch.md`, `docs/cover-and-meta-release.md` |

## 3. Event behavior with marketing consent

| Event | Trigger | Delivery in production with both channels configured |
| --- | --- | --- |
| PageView | Eligible navigation. Re-renders and repeated identical paths within the same navigation are suppressed. | Standard browser and server |
| ViewContent | A comic offer or comic/video creator opens. Includes product and catalog price. | Standard browser and server |
| PhotoAdded | A successful upload for a preview, or the successful standalone video checkout that accepts the upload. | Custom browser and server |
| CoverReady | The cover loads and the server confirms that it is complete and belongs to the visitor. A unique record prevents repeat reporting. | Custom browser and server |
| InitiateCheckout | A new, open hosted Stripe payment session matches the saved order, amount and currency. Reopening the same session does not start another conversion. | Standard browser and server |
| Purchase | A signed Stripe payment event results in a committed, paid customer order. Uses the recorded Stripe gross total and currency for comic, video, bundle and Premium. | Standard server only |

The app uses one Pixel. A shared action ID goes to the SDK as `eventID` and to CAPI as `event_id`. On private or sensitive URLs, the browser sends a restricted Pixel request with the same ID in `eid`, an allowlisted path, no referrer, and keepalive through navigation. Checkout waits at most 350 ms for this request. The app never relies on visiting a success page. See [Meta event deduplication](https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events).

The server uses the original request's available browser identifiers, click ID, user agent and event time. CAPI includes a sanitized source URL and website action source. The updated marketing choice permits the trusted Vercel IP when available, a SHA-256 hash of the normalized checkout email and a SHA-256 pseudonym derived from the visitor session. Earlier consent does not silently enable the expanded matching fields. The checkout receipt preserves the permitted data across the Stripe redirect. The webhook IP, payment details, pet photos, stories, private query strings and raw email are excluded. See [Meta matching parameters](https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/customer-information-parameters/).

Essential-only, analytics-only and admin visits do not qualify. Withdrawing marketing consent clears local identifiers and requests deletion of unsent checkout receipts for that session. Already delivered events cannot be recalled through this control. Unsent matching data expires after 30 days, or six days for the earlier notice. Successful or exhausted receipts discard the matching fields.

## 4. Environment configuration

No new variable names are required. Verify existing production values privately in Vercel. The public Pixel ID is a string throughout the application.

| Production variable | Expected configuration |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | `https://www.mypawstory.app` |
| `NEXT_PUBLIC_META_PIXEL_ID` | `29475574262107860` for Paw Story |
| `META_EVENTS_MODE` | `live` for both channels. Blank enables browser only. `off` disables both. |
| `META_ACCESS_TOKEN` | Server-only Conversions API token authorized for this dataset |
| `META_TEST_EVENT_CODE` | Unset in production |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Matching live Stripe server key and signing secret for this exact destination |
| `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, `CRON_SECRET` | Existing hosted database, server credentials, session secret and authenticated scheduler |
| `ENABLE_PREVIEWS`, `ENABLE_CHECKOUT`, `ENABLE_VIDEOS` | Keep current feature settings. Preview and checkout require `true` to accept new orders. |
| `FAL_KEY`, `FAL_PREVIEW_MODEL`, `FAL_IMAGE_MODEL`, `OPENAI_API_KEY`, `OPENAI_MODEL` | Keep approved providers. The faster single-pet setting applies to `google/nano-banana-2.1/edit` only. |
| `RESEND_API_KEY`, `EMAIL_FROM`, `SUPPORT_EMAIL` | Keep existing checkout and email configuration |

Vercel supplies `VERCEL_ENV` and `VERCEL`. Do not override them in a hosted test. The test configuration requires a nonproduction deployment, a different numeric dataset ID, its own token, `META_EVENTS_MODE=test`, a Test Events code from that dataset and a Stripe test server key. The browser Pixel stays off in this mode. Use a separate database, test email sink and Stripe sandbox webhook. Never copy production keys into a test build.

## 5. Stripe destination

Verify the existing live destination in [Stripe Workbench](https://dashboard.stripe.com/webhooks) at `https://www.mypawstory.app/api/webhooks/stripe`. Retain these seven subscriptions.

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`
- `refund.created`
- `refund.updated`
- `charge.updated`

The handler verifies the [raw signed body](https://docs.stripe.com/webhooks) and Stripe mode. It reconciles the order before waking delivery. A completed session must be paid. Delayed methods wait for [successful settlement](https://docs.stripe.com/checkout/fulfillment). Failed, expired, abandoned and unpaid attempts do not produce Purchase. The four supported currencies use two decimal places. A recorded Stripe total of 2999 USD minor units becomes 29.99 USD.

## 6. Database and recovery

**No SQL migration is required** for an up-to-date installation. The existing `record_stripe_event` transaction, `webhook_events`, `orders`, unique `analytics_events.dedupe_key` and generation leases supply the durable state.

An atomic claim moves an eligible checkout receipt from `meta_checkout` to `meta_sending`. The webhook and cron compete for one claim. A crashed or failed send can be reclaimed after ten minutes. Transient delivery failures get up to three short attempts with the same event ID and timestamp. Purchase delivery has up to eight rounds and a six-day limit after payment. Final states are `meta_purchase_sent` and `meta_purchase_failed`. A lost network acknowledgment can cause a retry with the same ID. Meta must deduplicate that event. Tracking failures do not deny payment or fulfillment. If the initial receipt cannot be saved, attribution may be missed.

## 7. Tests and evidence

| Scope | Result |
| --- | --- |
| Local checks | ESLint, TypeScript, 123 automated tests, production build and static brand checks passed. The brand check covers 55 public and 15 private localized pages. |
| Offline browser | Intercepted Chrome tests passed in all five languages. Covered consent and revocation, navigation, ID pairing, private URLs, upload selection, comic-first, video-first and standalone checkout, resume, deferral and admin isolation. Also tested 15 comic offers at four viewport widths. |
| Local payment and delivery | In-memory PostgreSQL fixtures, signed Stripe SDK fixtures and mocked provider requests covered invalid signatures, abandoned, failed, expired, paid and delayed payment, duplicate and concurrent webhooks, success-page refresh, closed browser, Meta errors and recovery. |
| Live fal benchmark | One matched pair with the fictional Milo reference, same scene, portrait 1K JPEG, seed 221038. Minimal took 12.17 s and medium took 18.93 s. Total reported cost was about USD 0.0934. Both retained Milo’s upright ears, white blaze and red bandana. Composition varied. |
| External sandbox | No end-to-end Stripe sandbox payment or isolated Meta dataset delivery was verified. The local signed fixtures do not establish external acceptance. |
| Production | Pre-release events and configuration names were inspected. No real payment, synthetic production conversion, ad change or dashboard change was made. Public asset checks do not establish Meta delivery. |

The fal comparison measures image generation alone. Ten to twenty seconds is a target for fast previews. Upload, queue load, pet analysis, rendering, storage and the final browser fetch can add time. One pair cannot establish resemblance for every pet or style.

## 8. Verify in Events Manager

1. Open [Meta Events Manager](https://business.facebook.com/events_manager2/). Select **Datasets → Paw Story** and confirm ID `29475574262107860`. In **Settings**, review connected integrations, partners, automatic server events and any tag manager for overlapping PageView or Purchase senders. Identify their event IDs before changing anything.
2. In **Test events**, expand the website/browser section. For a genuine public visit use a clean, signed-out browser with no founder cookie or content blocker. Open `https://www.mypawstory.app/de`. Decline marketing first and confirm there are no Meta events. Use the cookie preferences page to allow marketing for a real visit.
3. Open the German dog offer and the creator. Check for one logical PageView per eligible page and ViewContent on product pages. For a genuine preview, verify PhotoAdded after upload and CoverReady after the finished image appears. Inspect the source, exact event name and ID. An automatic partner event with another ID is a separate sender.
4. At the next genuine checkout, confirm InitiateCheckout appears with the correct item, amount and USD currency. Review the event details for Browser and Server IDs where available. Check the dataset Overview and Diagnostics for paired browser/server delivery and deduplication. Production does not include a test code, so the Test Events browser panel alone cannot prove CAPI delivery.
5. For controlled payment tests, switch to the **isolated test dataset** and its Test Events server section. Copy its test code to the nonproduction environment described above and rebuild. Create a new checkout with marketing consent using the Stripe sandbox. Pay with a Stripe test method, then close the tab before the return page. Confirm one server Purchase with the Stripe total and currency. Resend that signed webhook from Stripe and refresh the order. Confirm the same logical Purchase, one paid order and one sent receipt.
6. Repeat in isolation for a delayed success, a failed payment, expiry, abandonment and marketing refusal. The delayed order qualifies only after payment. The other cases must produce no Purchase. Never use a production payment or a fake production event for these checks.
7. Back in the production dataset, reconcile the next genuine consented paid order with the Stripe delivery status, database receipt and Meta Overview. Review Diagnostics, event match quality and deduplication after reporting has updated. Investigate persistent custom PageView labels or unexpected sender IDs before using the counts to scale.

## 9. Deploy and monitor

The connected Vercel project deploys pushes to GitHub `main`. Verify the deployment commit and the `www.mypawstory.app` alias, then open `/de/admin#meta-pixel` while signed in to check the two configuration indicators. Rebuild if environment variables change. Retain the authenticated minute schedule in `vercel.json`. The app sends its production callback URL to fal per preview, so no extra dashboard webhook or secret is needed.

Run `npm run test:brand:live` and `npm run test:pixel:live` against the updated site. These checks intercept advertising requests. Inspect Vercel logs for `Cover completed` and compare elapsed time across simple, group and custom previews. Match those timings to the browser’s upload-to-visible experience. Monitor sanitized `Meta delivery failed` and `Meta purchase delivery exhausted` warnings. Do not paste payloads or credentials into logs. Use the previous known deployment if a release rollback is needed.

## 10. Remaining checks

The presence of a variable name does not establish token permissions, the actual mode, webhook subscriptions or the health of the cron job. Verify those in their own dashboards. Browser blocking, refusal, missing identifiers and expired receipts can reduce coverage. The earlier server PageView source and the custom-event label still require account-side confirmation. The consent implementation is a technical control. Have the final localized wording and retention policy reviewed for your business.

## 11. Purchase campaign decision

**Wait to optimize for Purchase.** The application paths are tested locally. Confirm one genuine consented production Purchase, the correct total, the absence of duplicates, and the source of the extra PageViews before relying on this signal for budget decisions. No campaign settings were changed.
