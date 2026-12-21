# MyPawStory

MyPawStory turns dog and cat photos into personalized digital comics and AI-generated videos up to three minutes long. Customers can choose from six adventures and see a free watermarked comic cover before buying. The storefront, creation studio, checkout handoff, order reader, download interface, policies, and transactional emails support English, German, French, Brazilian Portuguese, and Mexican Spanish.

The [MyPawStory migration guide](docs/domain-migration.md) covers the www domain, provider compatibility, Search Console submission and rollback. The checkout and preview switches default to off. A credential-free build includes the storefront, example video, bundle details and comic creation steps. AI generation and checkout require hosted credentials.

## What is included

- A responsive storefront with original fictional examples, a before-and-after slider, six story themes with localized hardcover previews, three illustration styles, and localized purchase-intent pages.
- A one-photo AI pet video generator using fal, with 11 movement presets, custom movement text, automatic or fixed aspect ratios, six original soundtracks, local music import, and downloadable 720p MP4s.
- For one or two pets, choose up to 10 comic photos total, with at least one per pet. On-device scoring considers focus, lighting, resolution and variety, removes near-duplicates per pet and keeps 3–5 views when available. You can set the main photo for each pet. Only the selected JPEGs are sent for preview. The server validates each and groups extra views of the same pet into up to three private reference files per project.
- A reference-based OpenAI and fal pipeline that creates a cover first, then generates paid stories, illustrations, selectable-text PDFs, web pages, and social images. Stripe Checkout and Supabase-backed job leases connect the stages.
- Guest checkout, localized emails, expiring recovery links, private downloads, and an opt-in public cover link that can be revoked.
- First-party conversion events, consent preferences, referral attribution, optional Meta measurement and a protected founder dashboard for orders, estimated spend, job retries, budgets, theme toggles, and advertising costs. See the [comic launch checklist](docs/comic-launch.md) for setup and QA.
- Localized canonicals, hreflang and x-default, a [multilingual sitemap](https://www.mypawstory.app/sitemap.xml) with images and video, robots rules, a plain-text guide and linked page, publisher, product and video structured data.

## Verify without a server

Use Node.js 22 and install the locked dependencies. The test suite runs request handlers directly, uses in-memory PostgreSQL, and substitutes provider responses in test code.

```sh
npm ci --include=dev
npm run lint
npm run typecheck
npm test
npm run build
```

Use `npm run test:browser` after the build with an installed Playwright Chromium browser. Set `PAWSTORY_BROWSER_PATH` to use an existing Chromium executable. The check intercepts browser requests and reads the production build from disk. It writes screenshots to `test-results/`. Run `npm run test:brand` to check all public pages, internal links, search metadata and crawler files. Run `node scripts/check-brand.mjs --live` for read-only checks against the deployed site.

## Book downloads

Each comic in a completed order offers **Download book PDF** first. This PDF opens with an illustrated cover and shows facing pages in landscape, with a separate spread for a gift dedication. The original text remains selectable. **Download EPUB** saves a fixed-layout ebook with the cover, optional dedication, illustrated pages and localized table of contents. Use **Print PDF · Single pages** for the original print file. The online reader supports arrow keys, buttons and swipes.

The private order handler verifies ownership and completion before building either download from the saved PDF or finished illustrations. This works for earlier orders without a migration, extra credentials or new AI generation. Anyone with the downloaded file can read it offline. The books exclude original uploads, private links and order details.

The handler streams the finished files in chunks to support books larger than [Vercel’s buffered response limit](https://vercel.com/docs/functions/limitations). The browser checks the file type and byte count before saving it. The static cover, paper and shadow artwork lives in `lib/generation/book-frames`. To regenerate these graphics after a design change, run `node scripts/build-book-frames.mjs` with Chrome available. Production uses the checked-in graphics.

## Pet video maker

The optional [browser AAC encoder and FFmpeg notices](public/licenses/video-audio.txt) include source and rebuild links. The editor loads the encoder only if the browser cannot encode AAC natively.

Each paid comic order includes one 720p video. Basic supports 5–30 seconds in five-second increments and 1 minute. Premium and Ultimate also support 2 and 3 minutes. The public `/en/pet-video-maker` and its localized equivalents show the sample, prices and an order recovery link. Customers open the editor from their private order page and choose one JPG, PNG or WebP up to 25 MB. They choose a preset or describe a pet movement in 3–180 characters, select the composition, and confirm permission before submitting. The browser assembles one 720p MP4 with one of six scores, silence, or a local MP3, M4A or WAV (up to 25 MB, 1 second to 10 minutes). Custom movement text goes to fal with each frame. Uploaded audio stays in the browser. The mixer trims, loops and fades the chosen section and stores the encoded soundtrack with the draft. Music changes re-export saved scenes without requesting more renders. The public 30-second Milo example uses six distinct renders from this API. Playback uses no generation credits.

- Set `NEXT_PUBLIC_APP_URL`, `FAL_KEY`, `SESSION_SECRET`, the hosted Supabase URL and the service role as described below. A blank `ENABLE_VIDEOS` follows `ENABLE_PREVIEWS`. Use `true` or `false` for independent control. Video requests reuse the existing Supabase rate limiter and settings. Each customer scene requires a verified paid order and the buyer’s session or private order access. Free previews, admin comic tests, deleted projects and refunded orders cannot start videos.
- Signed-in founders can choose **Test an AI video** on the dashboard or visit `/en/pet-video-maker#admin` in the same browser. Choose Premium for a three-minute test. The default is five seconds. Opening the editor costs nothing. Each plan has a separate local draft. Admin tests have no per-browser, IP or daily count limit and use no customer video slots. An explicit private order link still opens that purchase with the usual customer limits.
- The editor shows how many scenes the video needs and how many fit today. Admins also see an estimated USD cost. The server checks [fal billing](https://fal.ai/docs/platform-apis/v1/account/billing) before an admin video, preview or book test. If `FAL_KEY` lacks billing access, you can set a server-only `FAL_BILLING_KEY` with `billing:usage:read` for the same fal account. When the balance is unavailable, the video editor says so and the app still enforces its own budget. The balance is a snapshot. Other work can spend credits while a movie is rendering.
- At submission the server reserves all remaining test scenes from the shared AI budget after customer video capacity and book reservations. This covers continuations through the UTC day. Stopping or deleting a draft does not release this estimate. On another UTC day, resuming reserves only unfinished scenes. Actual fal charges depend on the work submitted. The dashboard separates customer scenes, admin test scenes and book reservations.
- The existing service-only `rate_limit_windows` table holds one daily reservation per test film. A short-lived unique row in `analytics_events` serializes these admissions with the preview, comic test and worker budget checks. The server removes it after the database call and can recover an abandoned lock after two minutes. This uses the deployed schema.
- The server verifies the founder session before offering test plans, accepting each scene and returning results. A plan identifier alone cannot authorize rendering. Pausing generation and disabling a plan block new admin renders. Existing videos can still be retrieved while generation is paused.
- The existing service-only Supabase `analytics_events` table records fulfillment independently of marketing consent. Its unique `dedupe_key` reserves each `video_scene:<order UUID>:<index>` once. Retain `video_delivered` receipts for the order lifetime. Definite failures release pending claims, and abandoned pending claims can be recovered after 35 minutes. No new environment variables or SQL schema changes are needed.
- The browser compresses the photo. The API re-encodes it without metadata and sends a bounded inline JPEG to [Wan 2.2 Turbo](https://fal.ai/models/fal-ai/wan/v2.2-a14b/image-to-video/turbo/api) with input and output safety checks. It disables request-history payload storage, asks for a private two-hour media lifetime, and streams the result through the originating session. See [fal media retention](https://fal.ai/docs/documentation/model-apis/media-expiration).
- Every scene is a new fal generation. The browser sends the last frame to start the next scene. Every intermediate 30-second segment ends with a reference to the opening frame to help limit identity drift. Longer videos can still change the pet’s appearance. The browser remuxes the H.264 streams with an optional AAC track from `public/music/`. Use `node scripts/build-music.mjs` with a local Chrome supporting AAC encoding to rebuild the supplied original tracks. Set `PAWSTORY_BROWSER_PATH` if needed.
- The browser saves a separate draft per order in IndexedDB, including generated scenes, movement text, the chosen soundtrack, settings and session-bound references. A pending ticket allows retrieval for 30 minutes. A continuation for the last completed scene is valid for seven days. Reloading only retrieves a pending scene or rebuilds an export. Further generation requires resuming. Deleting the saved scenes or returning after seven inactive days clears the local draft without restoring the video allowance. The server stores no video photos or finished clips in the comic bucket.
- The default `DAILY_VIDEO_CENTS=100` reserves up to ten five-second scenes for customers per UTC day at the current estimate of $0.10 per scene, limited to 10% of the effective daily AI budget. Pausing in the founder dashboard blocks submissions but allows retrieval. Failed or uncertain submissions can still consume slots. A customer movie can span days. Return after midnight UTC in the same browser and resume, or download a partial MP4.
- Estimated costs for 30, 60, 120 and 180 seconds are $0.60, $1.20, $2.40 and $3.60 (6, 12, 24 and 36 scenes). A three-minute admin test needs 360 cents available in the shared budget. A three-minute customer movie in one day needs 36 customer slots available.
- The default `VIDEO_SESSION_LIMIT=2` and `VIDEO_IP_LIMIT=3` apply to customer movie starts per UTC day. Lower preview limits also lower these caps. Confirm actual charges in fal and keep the per-scene estimate in `lib/server/config.ts` aligned with the model's 720p price.

## Connect hosted Supabase

For an existing MyPawStory database, the [adventure catalog migration](supabase/migrations/20261220133238_pawstory_more_adventures.sql) inserts only the four additional template IDs. During a Vercel production build with Supabase configured, the prebuild script checks the original catalog, adds any missing adventures and verifies the rows. It preserves owner-disabled entries. Builds outside Vercel production skip this step.

1. Create a hosted Supabase project and open its SQL Editor. Apply the SQL files in [supabase/migrations](supabase/migrations) in timestamp order. A linked Supabase CLI deployment can also apply the migrations with `supabase db push` to a new hosted project.
2. Leave the `pawstory-private` bucket private. The SQL grants application tables and RPCs only to the service role. Leave the public Data API schema exposed to the service role so the application can reach the RPCs.
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` on the hosting project. The storefront uses guest recovery. The publishable key is reserved for a future account flow.
4. Generate separate random values for `SESSION_SECRET`, `CRON_SECRET`, and `ADMIN_SETUP_CODE`. For each one, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` and save the result in the host’s environment settings. Add the founder email to the comma-separated `ADMIN_EMAILS` allowlist.

The migrations were verified against PostgreSQL in process. Verify deployed Data API access and short-lived Storage URLs against the actual hosted project. [Supabase Data API security](https://supabase.com/docs/guides/api/securing-your-api)

## Set up a founder password

On an existing database, apply only the `pawstory_founder_passwords` migration in the Supabase SQL Editor before deploying the password sign-in update.

Open `/en/admin` and enter the email from `ADMIN_EMAILS`, your setup code, and a new password of at least 15 characters. If `ADMIN_SETUP_CODE` is empty, you can enter the existing `ADMIN_TOKEN` during this setup. Each allowlisted email can create its password once. Later sign-ins use your chosen password. The app stores a salted password hash in Supabase.

## Recover a founder password

Apply the [founder recovery migration](supabase/migrations/20261221114712_pawstory_founder_password_reset.sql) after the founder password migration. In Supabase SQL Editor, run the entire file. The confirmation row should read `MyPawStory password reset ready`. Keep the `pawstory_founder` schema private. The app reuses `ADMIN_EMAILS`, `SESSION_SECRET`, the server Supabase credentials, `RESEND_API_KEY` and `EMAIL_FROM`. Disable click tracking for the sender so the private fragment in the link stays intact.

Use **Forgot password?** on `/en/admin` or open `/en/admin/reset`. Only previously registered addresses still in the founder allowlist receive mail. The newest link works once for 30 minutes. Opening it alone makes no changes. Saving a new password expires previous founder sessions and requires signing in again. Customer order links use a separate flow.

## Generate an admin test comic

Apply the [admin test migration](supabase/migrations/20261212202950_pawstory_admin_test_comics.sql) after the founder password migration and before deploying the updated app. Sign in at `/en/admin`, then open or refresh a completed preview in the same browser. Choose a format and select **Generate test comic**. Reopening the preview lets you return to the same test.

Tests use the normal generation worker, `FAL_IMAGE_MODEL`, OpenAI and the configured AI budgets. They skip Stripe and customer emails, and appear as admin tests in the dashboard. Each preview supports one active order. Use another preview to test a different format or customer checkout.

Sign in before creating the preview. Admin previews use a private project-specific owner tied to your browser and founder identity. They do not count against a customer's session or network. Existing previews still open in their original browser. Daily AI, preview and package spending protections, the generation pause and disabled plans still apply.

## Connect OpenAI, fal, and Resend

1. Set `OPENAI_API_KEY` and `FAL_KEY`. The default text and vision model is `gpt-5.4-mini`. The documented reference adapter uses `google/nano-banana-2.1/edit` for preview and paid images. A replacement must support the adapter’s `image_urls`, `aspect_ratio`, `resolution`, JPEG output, queue receipts, and private fal CDN flow. [OpenAI model documentation](https://developers.openai.com/api/docs/models/gpt-5.4-mini) · [fal model API](https://fal.ai/models/google/nano-banana-2.1/edit/api)
2. Verify a sending domain in Resend and set `RESEND_API_KEY` and `EMAIL_FROM`. Use a monitored reply address in `SUPPORT_EMAIL`. Disable click tracking for these messages to preserve private recovery links. Confirm both acceptance and delivery emails in a hosted test. [Resend send email API](https://resend.com/docs/api-reference/emails/send-email)
3. Review provider terms, actual input and output privacy, and the required commercial-use permissions for your account and models. A single hosted test order should verify that an authorized worker can read a hidden fal asset and that an anonymous request to it fails. Test pet likeness with several photos and each offered style.

## Configure Stripe Checkout

Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` for the same Stripe environment. Keep `STRIPE_AUTOMATIC_TAX=false` unless Stripe Tax is configured. Checkout creates a single [inline price](https://docs.stripe.com/products-prices/manage-prices#inline-pricing) using the saved preview’s locale and selected package. No catalog setup is required. The amounts in `marketPricing` in [lib/core.ts](lib/core.ts) drive the storefront, order and Checkout Session. Germany and France share the EUR prices.

| Plan | USD | EUR | BRL | MXN |
| --- | ---: | ---: | ---: | ---: |
| Basic | 19.99 | 19.99 | 59.00 | 249.00 |
| Premium | 39.99 | 39.99 | 119.00 | 499.00 |
| Ultimate Gift Bundle | 59.99 | 59.99 | 179.00 | 749.00 |

### Payment options

The production Vercel prebuild checks for a [Stripe payment method configuration](https://docs.stripe.com/payments/payment-method-configurations) named **MyPawStory comics**. If the account default already requests all supported methods, Checkout can use that default. Otherwise the script requests an app-specific configuration once using the existing Stripe key. It never edits the account default or an existing configuration. If the key cannot manage configurations, the app can still use the existing Stripe settings.

| Customer currency | Options in addition to cards, Apple Pay, Google Pay and Link |
| --- | --- |
| USD | Amazon Pay, Klarna and Cash App Pay |
| EUR | Klarna and Amazon Pay for eligible European businesses |
| BRL | Pix |
| MXN | Eligible card wallets |

Stripe decides which methods can appear for each purchase. Check **MyPawStory comics** or the default under [Payment methods](https://dashboard.stripe.com/settings/payment_methods) if a method needs merchant review. Redeploy after Dashboard changes to refresh the informational lists on the static pages. Only method names are passed to the browser. A missing method list does not block checkout. OXXO is excluded because Stripe [cannot return those cash payments to the original payment method](https://docs.stripe.com/payments/oxxo). PayPal requires a separate account.

Pricing and the order form display locally hosted SVGs from [Stripe’s payment method directory](https://stripe.com/payments/payment-methods) for eligible methods. Each logo in `public/art/payments` uses its brand name as alternative text. Stripe controls the final list and payment buttons on hosted Checkout.

### Webhooks

Register the HTTPS webhook destination `/api/webhooks/stripe`. Set `STRIPE_SECRET_KEY` and the destination’s `STRIPE_WEBHOOK_SECRET` from the same Stripe mode. Select these events.

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`
- `refund.created`
- `refund.updated`
- `charge.updated` for payment fees when the settlement currency matches the order currency

Checkout rejects client-supplied pricing. The signed webhook checks the payment against the saved order before fulfillment. Keep separate test and live credentials. Existing Checkout Sessions can still be resumed. After deploying this version, remove any legacy per-currency Price ID settings. Keep the Stripe products and prices for historical payments. [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page) · [Stripe webhook signatures](https://docs.stripe.com/webhooks/signature)

Checkout requires a monitored `SUPPORT_EMAIL`. The public policy pages can also display `MERCHANT_NAME` and `MERCHANT_ADDRESS` when configured. These two settings are optional for the app. Stripe account verification and applicable seller disclosure obligations still apply. Confirm what you need to publish in each market before taking orders. See [Stripe’s account setup guide](https://docs.stripe.com/get-started/account/set-up).

Set tax treatment and checkout disclosures with your merchant adviser before enabling live sales. Configure Stripe Tax registrations and the digital product tax category if you enable `STRIPE_AUTOMATIC_TAX`. Run a test checkout in every market offered and confirm the displayed and charged total. Review the localized policy templates and immediate-delivery consent with qualified counsel. [Stripe Tax on products and prices](https://docs.stripe.com/tax/products-prices-tax-codes-tax-behavior) · [EU Consumer Rights Directive](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A02011L0083-20260927)

## Deploy and verify

1. Import the source into Vercel, select Node.js 22, and configure the environment from [.env.example](.env.example). Use `NEXT_PUBLIC_APP_URL=https://www.mypawstory.app`. The display name and verified public origin are fixed in `lib/brand.ts`. The build uses Webpack for Windows sandbox compatibility.
2. Deploy on Vercel Pro or Enterprise for the included minute cron in [vercel.json](vercel.json). Vercel sends the `CRON_SECRET` bearer value to `/api/cron`. A different hosted scheduler can call the same endpoint every minute if you remove the Vercel schedule and confirm the host’s function time limit. Check an authenticated cron run and monitor its failures. [Vercel cron limits](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing)
3. On a hosted test deployment, enable previews and use Stripe test-mode credentials with `ENABLE_CHECKOUT=true`. Create a cover from your own photos and complete a Basic and a Premium test order. Verify email recovery from a fresh browser, paid job progress after closing the tab, the PDF and reader, a revoked public link, upload erasure, behavior under duplicate webhook delivery, and a partial and full test refund. Run a delayed test payment if you intend to offer delayed methods.
4. Review provider invoices, rendering quality, locale copy, and end-to-end latency. Confirm compliance and the live checkout totals and webhook settings before enabling live checkout. The Ultimate bundle remains opt-in and includes the selected adventure plus two other distinct adventures in catalog order. Validate its margin and delivery time before enabling it.

## Estimated generation costs

These are starting USD estimates from the configured allowances. The table covers AI text and image generation. Taxes, Stripe fees, hosting, email, failed attempts beyond the allowed headroom, advertising, and the free-preview conversion rate affect order economics.

| Product | Expected AI | Reserved budget | Illustration inputs |
| --- | ---: | ---: | --- |
| Free preview | $0.10 | $0.20 | 1 cover at 1K |
| Basic | $0.53 | $0.71 | 6 pages and 1 cover at 1K |
| Premium | $1.34 | $1.58 | 12 pages and 1 cover at 2K |
| Ultimate Gift Bundle | $4.02 | $4.74 | 3 stories at Premium quality |

The reservations leave room for two extra paid illustrations per story or one extra preview and a second LLM attempt. The worker records usage and estimates, prevents over-reservation, and refuses to replay submissions with an unconfirmed provider receipt. Measure actual costs with your billing accounts before launch. At a 5% preview-to-purchase rate, $0.10 per preview would add about $2.00 in expected preview costs per paid order. [fal model pricing](https://fal.ai/nano-banana-2.1#pricing) · [OpenAI model pricing](https://developers.openai.com/api/docs/models/gpt-5.4-mini)

## Operations and privacy

- Use `/en/admin` to check failed jobs, lower budgets, pause generation, manage themes and plans, and record ad spend. For a failed comic, retry a recoverable job or arrange a refund in Stripe and verify the refund webhook. Review unconfirmed provider submissions before issuing any replacement work.
- The web app keeps original photos and exports private. Original photos are scheduled for deletion after 30 days or after a customer request once active work finishes. For broader erasure or account support, use the published support address. Payment records are retained separately. A revoked share link stops issuing new image access URLs, and previously downloaded copies remain with their recipients.
- Guest recovery uses hashed, expiring tokens. The original email link includes its token in the URL fragment. Avoid logging recovery bodies. Serve the storefront only over HTTPS. Keep server keys out of source control and expose only the explicitly public environment settings.
- The purchase and delivery ledger is recorded on the server. Optional landing and social tracking respects the visitor’s consent. Agree on a retention policy for records and complete a hosted security check before opening paid orders.

## Scope still open

Live authorization, Checkout, webhook delivery, provider privacy and likeness, consumer disclosures, and actual unit costs need verification with the merchant’s accounts. Additional paid themes and four additional art styles, upsells, referral rewards and an account library remain outside the included launch scope. The memorial landing pages describe an upcoming product. The Ship or Die traffic tracker needs the organizer’s real snippet before inclusion.

The original example asset paths and ImageGen prompts are in [docs/artwork.md](docs/artwork.md).
